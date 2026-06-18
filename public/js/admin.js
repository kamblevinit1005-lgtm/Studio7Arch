/**
 * admin.js — Admin Dashboard UI Logic for Studio7architects
 * Manages: Products CRUD, Quotations viewer, Rooms management, Firm Settings
 * STRICTLY ZERO EMOJIS — all icons rendered via svgId string keys + Lucide SVG
 */

let products    = [];
let rooms       = [];
let quotations  = [];
let firmSettings = {};
let currentTab  = 'products';

/**
 * Maps svgId string keys (stored in Firestore) to Lucide icon names.
 * Mirror of client.js getLucideIcon — same source of truth.
 */
function getLucideIcon(svgId) {
  const map = {
    'sofa': 'sofa', 'bed': 'bed', 'game': 'gamepad-2',
    'kitchen': 'chef-hat', 'bath': 'shower-head', 'dining': 'utensils',
    'briefcase': 'briefcase', 'leaf': 'leaf', 'ceiling': 'layout',
    'tv': 'tv', 'image': 'image', 'panel': 'layout-panel-left',
    'curtain': 'columns', 'wardrobe': 'door-closed', 'lightbulb': 'lightbulb',
    'zap': 'zap', 'grid': 'grid-3x3', 'plug': 'plug',
    'wood': 'tree-pine', 'board': 'square', 'layer': 'layers',
    'layers': 'layers', 'sparkle': 'sparkles', 'tool': 'wrench',
    'award': 'award', 'square': 'square', 'circle': 'circle',
    'palette': 'palette', 'wind': 'wind', 'moon': 'moon',
    'scroll': 'scroll', 'cpu': 'cpu', 'sun': 'sun', 'mirror': 'scan',
    'box': 'box',
  };
  return map[svgId] || 'box';
}

// ─── Initialise ───────────────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  initDashboard();
});

async function initDashboard() {
  // Ensure Firebase auth token is available before any API call
  await ensureAdminToken();
  await Promise.all([fetchRooms(), fetchProducts(), fetchQuotations(), fetchSettings()]);
  updateStats();
  lucide.createIcons();
}

/**
 * Dynamically updates the dashboard statistics summary cards based on current memory collections.
 */
function updateStats() {
  const totalProducts = products.length;
  const activeProducts = products.filter(p => p.isActive !== false).length;
  const totalRooms = rooms.length;
  const totalQuotes = quotations.length;

  const elTotalProducts = document.getElementById('statTotalProducts');
  const elActiveProducts = document.getElementById('statActiveProducts');
  const elTotalRooms = document.getElementById('statTotalRooms');
  const elTotalQuotes = document.getElementById('statTotalQuotes');

  if (elTotalProducts) elTotalProducts.textContent = totalProducts;
  if (elActiveProducts) elActiveProducts.textContent = activeProducts;
  if (elTotalRooms) elTotalRooms.textContent = totalRooms;
  if (elTotalQuotes) elTotalQuotes.textContent = totalQuotes;
}

// ─── Admin Token Management ───────────────────────────────────────────────────
/**
 * Retrieves (or refreshes) the Firebase ID token for the current admin user.
 * Token is stored in sessionStorage under 'adminToken'.
 * All API calls go through adminFetch() which injects this token.
 */
let _adminTokenPromise = null;

async function ensureAdminToken() {
  // Try sessionStorage first (set by admin-login.html on successful login)
  if (sessionStorage.getItem('adminToken')) return;

  // Attempt to get current Firebase user token
  try {
    await loadScript('https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js');
    await loadScript('https://www.gstatic.com/firebasejs/10.12.2/firebase-auth-compat.js');

    // Initialise Firebase with config from /api/config
    if (!firebase.apps.length) {
      const cfgRes = await fetch('/api/config');
      const cfg    = await cfgRes.json();
      firebase.initializeApp(cfg);
    }

    await new Promise((resolve) => {
      const unsubscribe = firebase.auth().onAuthStateChanged(async (user) => {
        unsubscribe();
        if (user) {
          const token = await user.getIdToken(true);
          sessionStorage.setItem('adminToken', token);
        } else {
          // No logged-in user — redirect to admin login
          window.location.href = '/login';
        }
        resolve();
      });
    });
  } catch (err) {
    console.warn('[admin.js] Could not initialise Firebase auth:', err.message);
    // In mock/dev mode without Firebase, proceed without token
  }
}

/**
 * Wrapper around fetch() that automatically injects the admin ID token
 * as an Authorization: Bearer header on every request.
 */
async function adminFetch(url, options = {}) {
  const token = sessionStorage.getItem('adminToken');
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
    ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
  };
  return fetch(url, { ...options, headers });
}

function redirectToAdminLogin() {
  sessionStorage.removeItem('adminToken');
  window.location.href = '/login';
}

// ─── API Fetch Helpers ────────────────────────────────────────────────────────
async function fetchProducts() {
  showProductsSkeleton();
  try {
    const res  = await adminFetch('/api/admin/products');
    const data = await res.json();
    if (data.success) {
      products = data.products;
      renderProductsTable();
      updateStats();
    }
    else if (res.status === 401 || res.status === 403) { redirectToAdminLogin(); }
  } catch (err) {
    console.error('fetchProducts:', err);
    showTableError('productTableBody', 'Failed to load products. Please check your network connection.');
  }
}

async function fetchRooms() {
  showRoomsSkeleton();
  try {
    const res  = await adminFetch('/api/admin/rooms');
    const data = await res.json();
    if (data.success) {
      rooms = data.rooms;
      renderRoomsTable();
      populateRoomSelect();
      updateStats();
    }
    else if (res.status === 401 || res.status === 403) { redirectToAdminLogin(); }
  } catch (err) {
    console.error('fetchRooms:', err);
    showTableError('roomsTableBody', 'Failed to load rooms. Please check your network connection.');
  }
}

async function fetchQuotations() {
  showQuotationsSkeleton();
  try {
    const res  = await adminFetch('/api/admin/quotations');
    const data = await res.json();
    if (data.success) {
      quotations = data.quotations;
      renderQuotationsTable();
      updateStats();
    }
  } catch (err) {
    console.error('fetchQuotations:', err);
    showTableError('quotationTableBody', 'Failed to load quotations. Please check your network connection.');
  }
}

async function fetchSettings() {
  try {
    const res  = await adminFetch('/api/admin/settings');
    const data = await res.json();
    if (data.success) { firmSettings = data.settings; renderSettingsForm(); }
  } catch (err) { console.error('fetchSettings:', err); }
}

// ─── Tab Navigation ───────────────────────────────────────────────────────────
function switchTab(tabId) {
  currentTab = tabId;
  const tabs = ['products', 'quotations', 'rooms', 'settings'];

  tabs.forEach(t => {
    const section = document.getElementById('tabContent-' + t);
    if (!section) return;
    if (t === tabId) {
      section.classList.remove('hidden');
    } else {
      section.classList.add('hidden');
    }
  });

  // Update header
  const actions = document.getElementById('headerActions');
  if (actions) {
    if (tabId === 'products') {
      actions.innerHTML = '<button onclick="openProductDrawer()" id="desktopAddProductBtn" class="px-5 py-2.5 bg-gold hover:bg-gold-hover text-white rounded-xl text-sm font-bold transition-smooth flex items-center gap-2 shadow-sm"><i data-lucide="plus" class="w-4 h-4"></i> Add Product</button>';
    } else if (tabId === 'quotations') {
      actions.innerHTML = '<button onclick="fetchQuotations()" class="px-4 py-2.5 bg-gray-100 hover:bg-gray-200 text-charcoal border border-gray-200 rounded-xl text-xs font-bold transition-smooth flex items-center gap-1.5"><i data-lucide="refresh-cw" class="w-3.5 h-3.5"></i> Refresh</button>';
    } else {
      actions.innerHTML = '';
    }
  }

  lucide.createIcons();
}

// ─── Products Table ───────────────────────────────────────────────────────────
function renderProductsTable() {
  const tbody = document.getElementById('productTableBody');
  if (!tbody) return;

  const badge = document.getElementById('productCountBadge');
  if (badge) {
    badge.textContent = `${products.length} item${products.length === 1 ? '' : 's'}`;
  }

  tbody.innerHTML = '';

  if (products.length === 0) {
    tbody.innerHTML = `<tr><td colspan="8" class="py-16 text-center">
      <div class="flex flex-col items-center gap-2 text-gray-400">
        <i data-lucide="package" class="w-10 h-10 opacity-40"></i>
        <p class="text-sm font-medium">No catalog products yet</p>
        <p class="text-xs">Click "Add Product" to get started</p>
      </div></td></tr>`;
    lucide.createIcons(); return;
  }

  products.forEach(p => {
    const coverImg = p.imageUrl
      ? `<img src="${p.imageUrl}" class="w-12 h-12 object-cover rounded-lg border border-gray-200" alt="${p.name}">`
      : `<div class="w-12 h-12 rounded-lg border border-gray-100 bg-gray-50 flex items-center justify-center text-gold">
           <i data-lucide="${getLucideIcon(p.svgId)}" class="w-6 h-6 text-gold"></i>
         </div>`;

    const activeLabel = p.isActive
      ? `<span class="px-2 py-0.5 bg-emerald-50 text-emerald-700 text-xs font-semibold rounded-full">Active</span>`
      : `<span class="px-2 py-0.5 bg-gray-100 text-gray-500 text-xs font-semibold rounded-full">Inactive</span>`;

    const room = rooms.find(r => (r.id || r.name.toLowerCase().replace(/\s+/g, '-')) === p.roomId);
    const roomName = room ? room.name : (p.roomId || '—');

    const tr = document.createElement('tr');
    tr.className = 'hover:bg-gray-50/50 transition-colors';
    tr.innerHTML = `
      <td class="py-4 px-6">${coverImg}</td>
      <td class="py-4 px-6">
        <div class="font-bold text-gray-900">${p.name}</div>
        <div class="text-xs text-gray-400 mt-0.5 truncate max-w-xs">${p.note || 'No description provided.'}</div>
      </td>
      <td class="py-4 px-6 font-semibold text-gray-700">${roomName}</td>
      <td class="py-4 px-6">
        <span class="px-2.5 py-0.5 bg-blue-50 text-blue-700 text-xs font-semibold rounded-full capitalize">${p.category || '—'}</span>
      </td>
      <td class="py-4 px-6 text-sm font-medium text-gray-600">${p.unit || '—'}</td>
      <td class="py-4 px-6 text-center">${activeLabel}</td>
      <td class="py-4 px-6 text-center font-bold text-gray-700">${p.order || 0}</td>
      <td class="py-4 px-6 text-center">
        <div class="flex items-center justify-center gap-1.5">
          <button onclick="openProductDrawer('${p.id}')" title="Edit" class="p-2 hover:bg-gold/10 rounded-lg text-gray-400 hover:text-gold transition-colors">
            <i data-lucide="pencil" class="w-4 h-4"></i>
          </button>
          <button onclick="deleteProduct('${p.id}')" title="Delete" class="p-2 hover:bg-red-50 rounded-lg text-gray-400 hover:text-red-600 transition-colors">
            <i data-lucide="trash-2" class="w-4 h-4"></i>
          </button>
        </div>
      </td>`;
    tbody.appendChild(tr);
  });

  lucide.createIcons();
}

// ─── Quotations Table ─────────────────────────────────────────────────────────
function renderQuotationsTable() {
  const tbody = document.getElementById('quotationTableBody');
  if (!tbody) return;

  const badge = document.getElementById('quotationCountBadge');
  if (badge) {
    badge.textContent = `${quotations.length} quote${quotations.length === 1 ? '' : 's'}`;
  }

  tbody.innerHTML = '';

  if (quotations.length === 0) {
    tbody.innerHTML = `<tr><td colspan="8" class="py-16 text-center">
      <div class="flex flex-col items-center gap-2 text-gray-400">
        <i data-lucide="file-text" class="w-10 h-10 opacity-40"></i>
        <p class="text-sm font-medium">No client quotations yet</p>
      </div></td></tr>`;
    lucide.createIcons(); return;
  }

  quotations.forEach(q => {
    const date = q.createdAt
      ? new Date(q.createdAt).toLocaleDateString('en-IN', { year:'numeric', month:'short', day:'numeric' })
      : '—';

    const tr = document.createElement('tr');
    tr.className = 'hover:bg-gray-50/50 transition-colors';
    tr.innerHTML = `
      <td class="py-4 px-6 font-mono text-xs font-bold text-gray-400">${q.id.slice(0,8)}…</td>
      <td class="py-4 px-6 font-semibold text-gray-900">${q.clientName}</td>
      <td class="py-4 px-6 text-gray-500 text-sm">${q.clientPhone}</td>
      <td class="py-4 px-6 text-gray-600 font-medium">${q.projectName || 'Residential Project'}</td>
      <td class="py-4 px-6 text-gray-400 text-xs">${date}</td>
      <td class="py-4 px-6 text-right font-medium text-gray-700">₹${(q.subtotal||0).toLocaleString('en-IN')}</td>
      <td class="py-4 px-6 text-right font-bold text-gold">₹${(q.grandTotal||0).toLocaleString('en-IN')}</td>
      <td class="py-4 px-6 text-center">
        <button onclick="showQuoteDetails('${q.id}')"
          class="px-3 py-1.5 bg-charcoal hover:bg-gray-700 text-white rounded-lg text-xs font-semibold transition-colors">
          View
        </button>
      </td>`;
    tbody.appendChild(tr);
  });

  lucide.createIcons();
}

// ─── Rooms Table ──────────────────────────────────────────────────────────────
function renderRoomsTable() {
  const tbody = document.getElementById('roomsTableBody');
  if (!tbody) return;
  tbody.innerHTML = '';

  rooms.forEach(r => {
    tbody.innerHTML += `
      <tr class="hover:bg-gray-50/50 transition-colors">
        <td class="py-4 px-6 font-mono text-xs font-semibold text-gray-500">${r.id}</td>
        <td class="py-4 px-6 font-bold text-gray-900">${r.name}</td>
        <td class="py-4 px-6">
          <div class="w-8 h-8 rounded-lg bg-gold/10 flex items-center justify-center">
            <i data-lucide="${getLucideIcon(r.svgId || r.icon)}" class="w-4 h-4 text-gold"></i>
          </div>
        </td>
        <td class="py-4 px-6 text-center font-bold text-gray-700">${r.order || 0}</td>
      </tr>`;
  });

  lucide.createIcons();
}

// ─── Firm Settings Form ───────────────────────────────────────────────────────
function renderSettingsForm() {
  const s = firmSettings;
  const set = (id, val) => { const el = document.getElementById(id); if (el) el.value = val || ''; };

  set('sFirmName',   s.firmName);
  set('sTagline',    s.tagline);
  set('sAddress',    s.address);
  set('sPhone',      s.phone);
  set('sEmail',      s.email);
  set('sGstNumber',  s.gstNumber);
  set('sGstRate',    s.gstRate ?? 18);
  set('sValidity',   s.validityDays ?? 30);

  const termsArea = document.getElementById('sTerms');
  if (termsArea && Array.isArray(s.termsAndConditions)) {
    termsArea.value = s.termsAndConditions.join('\n');
  }
}

async function submitSettingsForm(event) {
  event.preventDefault();
  const btn = document.getElementById('saveSettingsBtn');
  btn.disabled = true; btn.textContent = 'Saving…';

  const termsRaw = (document.getElementById('sTerms').value || '')
    .split('\n').map(t => t.trim()).filter(Boolean);

  const payload = {
    firmName:          document.getElementById('sFirmName').value,
    tagline:           document.getElementById('sTagline').value,
    address:           document.getElementById('sAddress').value,
    phone:             document.getElementById('sPhone').value,
    email:             document.getElementById('sEmail').value,
    gstNumber:         document.getElementById('sGstNumber').value,
    gstRate:           Number(document.getElementById('sGstRate').value || 18),
    validityDays:      Number(document.getElementById('sValidity').value || 30),
    termsAndConditions: termsRaw,
  };

  try {
    const res = await adminFetch('/api/admin/settings', {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
    const result = await res.json();
    if (result.success) {
      firmSettings = { ...firmSettings, ...payload };
      showToast('Firm settings saved successfully!', 'success');
    } else {
      showToast('Failed to save settings: ' + result.error, 'error');
    }
  } catch (err) {
    showToast('Network error saving settings.', 'error');
  } finally {
    btn.disabled = false; btn.textContent = 'Save Settings';
  }
}

// ─── Product Drawer (Add / Edit) ─────────────────────────────────────────────
function openProductDrawer(productId = null) {
  clearProductForm();

  if (productId) {
    document.getElementById('drawerActionTitle').textContent = 'Edit Catalog Product';
    const p = products.find(x => x.id === productId);
    if (p) {
      document.getElementById('productFormId').value = p.id;
      document.getElementById('pFormName').value     = p.name    || '';
      const roomSelect = document.getElementById('pFormRoomId');
      if (roomSelect) {
        roomSelect.value = p.roomId || '';
      }
      document.getElementById('pFormCategory').value = p.category || '';
      document.getElementById('pFormUnit').value     = p.unit    || '';
      
      // Populate base price if a standard material exists
      if (p.materials && p.materials.length > 0) {
        document.getElementById('pFormBasePrice').value = p.materials[0].price || '';
      } else {
        document.getElementById('pFormBasePrice').value = '';
      }

      document.getElementById('pFormNote').value     = p.note    || '';
      document.getElementById('pFormIsActive').checked = p.isActive !== false;

      if (p.imageUrl) {
        document.getElementById('pFormImageUrl').value = p.imageUrl;
        document.getElementById('coverImagePreview').src = p.imageUrl;
        document.getElementById('coverImagePreviewContainer').classList.remove('hidden');
      }

      // Rebuild dynamic lists
      (p.materials       || []).forEach(m  => addMaterialRow(m));
      (p.features        || []).forEach(f  => addFeatureRow(f));
      (p.subComponents   || []).forEach(sc => addSubComponentGroup(sc));
      (p.configurations  || []).forEach(c  => addConfigurationRow(c));
    }
  } else {
    document.getElementById('drawerActionTitle').textContent = 'Add New Product';
  }

  slideOpen('productDrawerOverlay', 'productDrawerContent');
  lucide.createIcons();
}

function closeProductDrawer() {
  slideClose('productDrawerOverlay', 'productDrawerContent');
}

function clearProductForm() {
  document.getElementById('productForm').reset();
  document.getElementById('productFormId').value = '';
  document.getElementById('pFormBasePrice').value = '';
  document.getElementById('coverImagePreviewContainer').classList.add('hidden');
  document.getElementById('coverImagePreview').src = '';
  document.getElementById('materialsRowsList').innerHTML    = '';
  document.getElementById('featuresRowsList').innerHTML     = '';
  document.getElementById('subComponentsContainer').innerHTML = '';
  document.getElementById('configurationsRowsList').innerHTML = '';
}

// ─── Dynamic Row Builders ─────────────────────────────────────────────────────

let _matCounter = 0;
function addMaterialRow(data = null) {
  const id = ++_matCounter;
  const container = document.getElementById('materialsRowsList');
  const row = document.createElement('div');
  row.className = 'flex items-center gap-2 bg-white p-2 rounded-lg border border-gray-100 mat-row';
  row.innerHTML = `
    <div class="flex-1 grid grid-cols-2 sm:grid-cols-4 gap-2">
      <input type="text" placeholder="ID (e.g. m1)" value="${data?.id||''}"
        class="mat-id w-full px-2 py-1.5 border border-gray-200 rounded text-xs focus:outline-none focus:border-gold">
      <input type="text" placeholder="Label" value="${data?.label||''}"
        class="mat-label w-full px-2 py-1.5 border border-gray-200 rounded text-xs focus:outline-none focus:border-gold">
      <input type="number" placeholder="Price" value="${data?.price||0}"
        class="mat-price w-full px-2 py-1.5 border border-gray-200 rounded text-xs focus:outline-none focus:border-gold">
      <input type="text" placeholder="Unit (sqft/nos…)" value="${data?.unit||''}"
        class="mat-unit w-full px-2 py-1.5 border border-gray-200 rounded text-xs focus:outline-none focus:border-gold">
    </div>
    <button type="button" onclick="this.closest('.mat-row').remove()"
      class="p-1.5 hover:bg-red-50 text-gray-400 hover:text-red-500 rounded transition-colors">
      <i data-lucide="x" class="w-3.5 h-3.5"></i>
    </button>`;
  container.appendChild(row);
  lucide.createIcons();
}

let _featCounter = 0;
function addFeatureRow(data = null) {
  ++_featCounter;
  const container = document.getElementById('featuresRowsList');
  const row = document.createElement('div');
  row.className = 'flex items-center gap-2 bg-white p-2 rounded-lg border border-gray-100 feat-row';
  row.innerHTML = `
    <div class="flex-1 grid grid-cols-2 sm:grid-cols-4 gap-2">
      <input type="text" placeholder="ID (e.g. f1)" value="${data?.id||''}"
        class="feat-id w-full px-2 py-1.5 border border-gray-200 rounded text-xs focus:outline-none focus:border-gold">
      <input type="text" placeholder="Label" value="${data?.label||''}"
        class="feat-label w-full px-2 py-1.5 border border-gray-200 rounded text-xs focus:outline-none focus:border-gold">
      <input type="number" placeholder="Price" value="${data?.price||0}"
        class="feat-price w-full px-2 py-1.5 border border-gray-200 rounded text-xs focus:outline-none focus:border-gold">
      <input type="text" placeholder="Unit" value="${data?.unit||''}"
        class="feat-unit w-full px-2 py-1.5 border border-gray-200 rounded text-xs focus:outline-none focus:border-gold">
    </div>
    <label class="flex items-center gap-1 text-xs text-gray-500 whitespace-nowrap">
      <input type="checkbox" class="feat-optional rounded" ${data?.optional?'checked':''}>Optional
    </label>
    <button type="button" onclick="this.closest('.feat-row').remove()"
      class="p-1.5 hover:bg-red-50 text-gray-400 hover:text-red-500 rounded transition-colors">
      <i data-lucide="x" class="w-3.5 h-3.5"></i>
    </button>`;
  container.appendChild(row);
  lucide.createIcons();
}

let _scCounter = 0;
function addSubComponentGroup(data = null) {
  const id = ++_scCounter;
  const container = document.getElementById('subComponentsContainer');
  const card = document.createElement('div');
  card.className = 'p-4 border border-gray-200 rounded-xl bg-white space-y-3 sc-group';
  card.innerHTML = `
    <div class="flex items-center justify-between">
      <div class="flex gap-3 flex-1">
        <input type="text" placeholder="Key (e.g. carcass)" value="${data?.key||''}"
          class="sc-key flex-1 px-2.5 py-1.5 border border-gray-200 rounded-lg text-xs focus:outline-none focus:border-gold">
        <input type="text" placeholder="Label (e.g. Carcass Body)" value="${data?.label||''}"
          class="sc-label flex-1 px-2.5 py-1.5 border border-gray-200 rounded-lg text-xs focus:outline-none focus:border-gold">
      </div>
      <button type="button" onclick="this.closest('.sc-group').remove()"
        class="ml-3 p-1.5 hover:bg-red-50 text-gray-400 hover:text-red-500 rounded transition-colors">
        <i data-lucide="trash" class="w-4 h-4"></i>
      </button>
    </div>
    <div class="sc-mats-list space-y-2 pl-2 border-l-2 border-gold/30"></div>
    <button type="button" onclick="addScMaterialRow(this)"
      class="flex items-center gap-1.5 text-[11px] font-semibold text-gold hover:text-gold-hover transition-colors">
      <i data-lucide="plus-circle" class="w-3.5 h-3.5"></i> Add Material
    </button>`;
  container.appendChild(card);

  // Seed existing materials
  if (data?.materials) {
    const list = card.querySelector('.sc-mats-list');
    data.materials.forEach(m => addScMaterialRow(null, list, m));
  }
  lucide.createIcons();
}

function addScMaterialRow(btn, targetList = null, data = null) {
  const list = targetList || btn.closest('.sc-group').querySelector('.sc-mats-list');
  const row  = document.createElement('div');
  row.className = 'flex items-center gap-2 sc-mat-row';
  row.innerHTML = `
    <div class="flex-1 grid grid-cols-3 gap-2">
      <input type="text" placeholder="ID" value="${data?.id||''}"
        class="scm-id w-full px-2 py-1 border border-gray-200 rounded text-xs focus:outline-none focus:border-gold">
      <input type="text" placeholder="Label" value="${data?.label||''}"
        class="scm-label w-full px-2 py-1 border border-gray-200 rounded text-xs focus:outline-none focus:border-gold">
      <div class="flex gap-1">
        <input type="number" placeholder="Price" value="${data?.price||0}"
          class="scm-price w-full px-2 py-1 border border-gray-200 rounded text-xs focus:outline-none focus:border-gold">
        <input type="text" placeholder="Unit" value="${data?.unit||''}"
          class="scm-unit w-14 px-2 py-1 border border-gray-200 rounded text-xs focus:outline-none focus:border-gold">
      </div>
    </div>
    <button type="button" onclick="this.closest('.sc-mat-row').remove()"
      class="p-1 hover:bg-red-50 text-gray-400 hover:text-red-500 rounded">
      <i data-lucide="x" class="w-3.5 h-3.5"></i>
    </button>`;
  list.appendChild(row);
  lucide.createIcons();
}

let _cfgCounter = 0;
function addConfigurationRow(data = null) {
  ++_cfgCounter;
  const container = document.getElementById('configurationsRowsList');
  const row = document.createElement('div');
  row.className = 'flex items-center gap-2 bg-white p-2 rounded-lg border border-gray-100 cfg-row';
  row.innerHTML = `
    <div class="flex-1 grid grid-cols-3 gap-2">
      <input type="text" placeholder="ID (e.g. 2s)" value="${data?.id||''}"
        class="cfg-id w-full px-2 py-1.5 border border-gray-200 rounded text-xs focus:outline-none focus:border-gold">
      <input type="text" placeholder="Label (e.g. 2 Seater)" value="${data?.label||''}"
        class="cfg-label w-full px-2 py-1.5 border border-gray-200 rounded text-xs focus:outline-none focus:border-gold">
      <input type="number" step="0.1" placeholder="Multiplier (e.g. 1.5)" value="${data?.multiplier||1}"
        class="cfg-mult w-full px-2 py-1.5 border border-gray-200 rounded text-xs focus:outline-none focus:border-gold">
    </div>
    <button type="button" onclick="this.closest('.cfg-row').remove()"
      class="p-1.5 hover:bg-red-50 text-gray-400 hover:text-red-500 rounded transition-colors">
      <i data-lucide="x" class="w-3.5 h-3.5"></i>
    </button>`;
  container.appendChild(row);
  lucide.createIcons();
}

// ─── Submit Product Form ──────────────────────────────────────────────────────
async function submitProductForm() {
  const id       = document.getElementById('productFormId').value;
  const name     = document.getElementById('pFormName').value;
  const roomId   = document.getElementById('pFormRoomId').value;
  const category = document.getElementById('pFormCategory').value;
  const unit     = document.getElementById('pFormUnit').value;
  const basePrice = document.getElementById('pFormBasePrice').value.trim();
  const note     = document.getElementById('pFormNote').value.trim();
  const isActive = document.getElementById('pFormIsActive').checked;
  const imageUrl = document.getElementById('pFormImageUrl').value.trim();
  const order    = 1; // Default sort order

  if (!name || !category || !unit) {
    showToast('Please fill out Name, Category, and Unit fields.', 'error');
    return;
  }

  // Collect materials
  const materials = [];
  document.querySelectorAll('.mat-row').forEach(row => {
    const matId  = row.querySelector('.mat-id').value.trim();
    const label  = row.querySelector('.mat-label').value.trim();
    const price  = Number(row.querySelector('.mat-price').value || 0);
    const matUnit= row.querySelector('.mat-unit').value.trim();
    if (matId && label) materials.push({ id: matId, label, price, unit: matUnit });
  });

  // Auto-generate standard base material if basePrice is entered and materials list is empty
  if (materials.length === 0 && basePrice !== '') {
    materials.push({
      id: 'm1',
      label: 'Standard Finish',
      price: Number(basePrice),
      unit: unit
    });
  }

  // Collect features
  const features = [];
  document.querySelectorAll('.feat-row').forEach(row => {
    const featId   = row.querySelector('.feat-id').value.trim();
    const label    = row.querySelector('.feat-label').value.trim();
    const price    = Number(row.querySelector('.feat-price').value || 0);
    const featUnit = row.querySelector('.feat-unit').value.trim();
    const optional = row.querySelector('.feat-optional').checked;
    if (featId && label) features.push({ id: featId, label, price, unit: featUnit, optional });
  });

  // Collect subComponents
  const subComponents = [];
  document.querySelectorAll('.sc-group').forEach(card => {
    const key   = card.querySelector('.sc-key').value.trim();
    const label = card.querySelector('.sc-label').value.trim();
    const mats  = [];
    card.querySelectorAll('.sc-mat-row').forEach(r => {
      const mId  = r.querySelector('.scm-id').value.trim();
      const mLbl = r.querySelector('.scm-label').value.trim();
      const mPrc = Number(r.querySelector('.scm-price').value || 0);
      const mUnt = r.querySelector('.scm-unit').value.trim();
      if (mId && mLbl) mats.push({ id: mId, label: mLbl, price: mPrc, unit: mUnt });
    });
    if (key && label) subComponents.push({ key, label, materials: mats });
  });

  // Collect configurations
  const configurations = [];
  document.querySelectorAll('.cfg-row').forEach(row => {
    const cfgId  = row.querySelector('.cfg-id').value.trim();
    const label  = row.querySelector('.cfg-label').value.trim();
    const mult   = Number(row.querySelector('.cfg-mult').value || 1);
    if (cfgId && label) configurations.push({ id: cfgId, label, multiplier: mult });
  });

  // Auto-resolve product svgId based on category / existing value
  const existingProduct = products.find(x => x.id === id);
  const existingSvgId = existingProduct ? existingProduct.svgId : null;
  const categoryIcons = {
    ceiling: 'ceiling',
    furniture: 'sofa',
    kitchen: 'kitchen',
    bathroom: 'bath',
    electrical: 'zap',
    flooring: 'grid',
    wall: 'image'
  };
  const svgId = existingSvgId || categoryIcons[category.toLowerCase()] || 'box';

  const payload = {
    name, roomId, svgId, category, unit, order, note, isActive, imageUrl,
    materials, features, subComponents, configurations,
  };

  const isEdit = !!id;
  const url    = isEdit ? `/api/admin/products/${id}` : '/api/admin/products';
  const method = isEdit ? 'PUT' : 'POST';

  try {
    const response = await adminFetch(url, {
      method,
      body: JSON.stringify(payload),
    });
    const result = await response.json();
    if (result.success) {
      showToast(isEdit ? 'Product updated!' : 'Product created!', 'success');
      closeProductDrawer();
      fetchProducts();
    } else if (response.status === 401 || response.status === 403) {
      redirectToAdminLogin();
    } else {
      showToast('Save failed: ' + (result.details ? result.details.join(', ') : result.error), 'error');
    }
  } catch (err) {
    console.error(err);
    showToast('Network error saving product.', 'error');
  }
}

// ─── Delete Product ───────────────────────────────────────────────────────────
async function deleteProduct(productId) {
  if (!confirm('Permanently delete this product? This cannot be undone.')) return;
  try {
    const res    = await adminFetch(`/api/admin/products/${productId}`, { method: 'DELETE' });
    const result = await res.json();
    if (result.success) { showToast('Product deleted.', 'success'); fetchProducts(); }
    else if (res.status === 401 || res.status === 403) { redirectToAdminLogin(); }
    else showToast('Delete failed: ' + result.error, 'error');
  } catch (err) { console.error(err); }
}

// ─── Image Upload ─────────────────────────────────────────────────────────────
async function handleImageUpload(event) {
  const file = event.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.readAsDataURL(file);
  reader.onload = async () => {
    try {
      const response = await adminFetch('/api/admin/upload', {
        method: 'POST',
        body: JSON.stringify({ filename: file.name, data: reader.result }),
      });
      const result = await response.json();
      if (result.success) {
        document.getElementById('pFormImageUrl').value = result.imageUrl;
        document.getElementById('coverImagePreview').src = result.imageUrl;
        document.getElementById('coverImagePreviewContainer').classList.remove('hidden');
      } else {
        showToast('Upload failed: ' + result.error, 'error');
      }
    } catch (err) { showToast('Image upload failed.', 'error'); }
  };
}

// ─── Room Creation ────────────────────────────────────────────────────────────
async function submitRoomForm(event) {
  event.preventDefault();
  const id    = document.getElementById('roomFormId').value.trim();
  const name  = document.getElementById('roomFormName').value.trim();
  const icon  = document.getElementById('roomFormIcon').value.trim();
  const order = Number(document.getElementById('roomFormOrder').value || 0);

  try {
    const res    = await adminFetch('/api/admin/rooms', {
      method: 'POST',
      body: JSON.stringify({ id, name, svgId: icon, order }),
    });
    const result = await res.json();
    if (result.success) {
      document.getElementById('addRoomForm').reset();
      showToast('Room created!', 'success');
      fetchRooms();
    } else {
      showToast('Room creation failed: ' + result.error, 'error');
    }
  } catch (err) { console.error(err); }
}

// ─── Quote Detail Modal ───────────────────────────────────────────────────────
function showQuoteDetails(quoteId) {
  const quote = quotations.find(q => q.id === quoteId);
  if (!quote) return;

  document.getElementById('modalQuoteId').textContent   = `Ref: ${quote.id}`;
  document.getElementById('modalClientName').textContent = quote.clientName;
  document.getElementById('modalClientPhone').textContent= quote.clientPhone;
  document.getElementById('modalProjectName').textContent= quote.projectName || 'Residential Design';
  document.getElementById('modalQuoteDate').textContent  = new Date(quote.createdAt).toLocaleString('en-IN');

  const container = document.getElementById('modalItemsContainer');
  container.innerHTML = '';

  (quote.items || []).forEach(item => {
    const configLines = (item.configurations || [])
      .map(c => `<span class="block"><strong>${c.label}:</strong> ${c.val}</span>`).join('');

    const card = document.createElement('div');
    card.className = 'p-3 bg-gray-50 border border-gray-100 rounded-xl text-xs space-y-1';
    card.innerHTML = `
      <div class="flex justify-between font-bold text-gray-900 text-sm">
        <span>${item.name} <span class="text-gold font-normal text-xs">(${item.roomName})</span></span>
        <span>₹${(item.totalPrice||0).toLocaleString('en-IN')}</span>
      </div>
      <p class="text-gray-500">${item.dimDesc || ''}</p>
      <div class="text-gray-600 space-y-0.5">${configLines || 'Standard configuration'}</div>`;
    container.appendChild(card);
  });

  slideOpen('quoteDetailModal', null, true);
}

function closeQuoteModal() {
  slideClose('quoteDetailModal', null, true);
}

// ─── Slide Helpers ────────────────────────────────────────────────────────────
function slideOpen(overlayId, contentId, isModal = false) {
  const overlay = document.getElementById(overlayId);
  if (!overlay) return;
  overlay.classList.remove('pointer-events-none', 'opacity-0');
  overlay.classList.add('opacity-100');
  if (!isModal && contentId) {
    const content = document.getElementById(contentId);
    if (content) content.classList.remove('translate-x-full');
  }
  if (isModal) {
    const inner = overlay.querySelector('div');
    if (inner) inner.classList.remove('scale-95');
  }
}

function slideClose(overlayId, contentId, isModal = false) {
  const overlay = document.getElementById(overlayId);
  if (!overlay) return;
  overlay.classList.add('pointer-events-none', 'opacity-0');
  overlay.classList.remove('opacity-100');
  if (!isModal && contentId) {
    const content = document.getElementById(contentId);
    if (content) content.classList.add('translate-x-full');
  }
  if (isModal) {
    const inner = overlay.querySelector('div');
    if (inner) inner.classList.add('scale-95');
  }
}

// ─── Toast Notification ───────────────────────────────────────────────────────
function showToast(message, type = 'success') {
  // Remove any existing toast
  const existing = document.getElementById('adminToast');
  if (existing) existing.remove();

  const toast = document.createElement('div');
  toast.id = 'adminToast';
  const colors = type === 'success'
    ? 'bg-emerald-600 text-white'
    : 'bg-red-600 text-white';
  toast.className = `fixed bottom-6 right-6 z-[999] px-5 py-3 rounded-xl shadow-2xl font-medium text-sm
    flex items-center gap-2 transition-all duration-300 ${colors}`;
  toast.innerHTML = `
    <i data-lucide="${type === 'success' ? 'check-circle' : 'alert-circle'}" class="w-4 h-4 shrink-0"></i>
    ${message}`;
  document.body.appendChild(toast);
  lucide.createIcons();

  setTimeout(() => { toast.style.opacity = '0'; setTimeout(() => toast.remove(), 300); }, 3500);
}

// ─── Sign Out ─────────────────────────────────────────────────────────────────
async function signOut() {
  try {
    // Load Firebase if not yet loaded, then sign out
    await loadScript('https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js');
    await loadScript('https://www.gstatic.com/firebasejs/10.12.2/firebase-auth-compat.js');
    if (firebase.apps.length) await firebase.auth().signOut();
  } catch (_) {}
  window.location.href = '/login';
}

function loadScript(src) {
  return new Promise((resolve, reject) => {
    if (document.querySelector(`script[src="${src}"]`)) { resolve(); return; }
    const s = document.createElement('script');
    s.src = src; s.onload = resolve; s.onerror = reject;
    document.head.appendChild(s);
  });
}

function populateRoomSelect() {
  const select = document.getElementById('pFormRoomId');
  if (!select) return;
  
  const currentVal = select.value;
  
  select.innerHTML = '<option value="" disabled selected>-- Select Room --</option>';
  rooms.forEach(r => {
    const opt = document.createElement('option');
    opt.value = r.id || r.name.toLowerCase().replace(/\s+/g, '-');
    opt.textContent = r.name;
    select.appendChild(opt);
  });
  
  if (currentVal) {
    select.value = currentVal;
  }
}

function showProductsSkeleton() {
  const tbody = document.getElementById('productTableBody');
  if (!tbody) return;
  tbody.innerHTML = Array(4).fill(0).map(() => `
    <tr class="animate-pulse">
      <td class="py-4 px-6"><div class="w-12 h-12 bg-gray-200 rounded-lg"></div></td>
      <td class="py-4 px-6">
        <div class="h-4 bg-gray-200 rounded w-2/3 mb-2"></div>
        <div class="h-3 bg-gray-200 rounded w-1/2"></div>
      </td>
      <td class="py-4 px-6"><div class="h-4 bg-gray-200 rounded w-24"></div></td>
      <td class="py-4 px-6"><div class="h-5 bg-gray-200 rounded-full w-16"></div></td>
      <td class="py-4 px-6"><div class="h-4 bg-gray-200 rounded w-10"></div></td>
      <td class="py-4 px-6 text-center"><div class="h-5 bg-gray-200 rounded-full w-12 mx-auto"></div></td>
      <td class="py-4 px-6 text-center"><div class="h-4 bg-gray-200 rounded w-6 mx-auto"></div></td>
      <td class="py-4 px-6 text-center"><div class="h-8 bg-gray-200 rounded-lg w-16 mx-auto"></div></td>
    </tr>
  `).join('');
}

function showRoomsSkeleton() {
  const tbody = document.getElementById('roomsTableBody');
  if (!tbody) return;
  tbody.innerHTML = Array(3).fill(0).map(() => `
    <tr class="animate-pulse">
      <td class="py-4 px-6"><div class="h-4 bg-gray-200 rounded w-24 font-mono"></div></td>
      <td class="py-4 px-6"><div class="h-4 bg-gray-200 rounded w-28"></div></td>
      <td class="py-4 px-6"><div class="h-8 bg-gray-200 rounded-lg w-8"></div></td>
      <td class="py-4 px-6 text-center"><div class="h-4 bg-gray-200 rounded w-6 mx-auto"></div></td>
    </tr>
  `).join('');
}

function showQuotationsSkeleton() {
  const tbody = document.getElementById('quotationTableBody');
  if (!tbody) return;
  tbody.innerHTML = Array(4).fill(0).map(() => `
    <tr class="animate-pulse">
      <td class="py-4 px-6"><div class="h-4 bg-gray-200 rounded w-16 font-mono"></div></td>
      <td class="py-4 px-6"><div class="h-4 bg-gray-200 rounded w-28"></div></td>
      <td class="py-4 px-6"><div class="h-4 bg-gray-200 rounded w-36"></div></td>
      <td class="py-4 px-6 text-gray-600 font-medium"><div class="h-4 bg-gray-200 rounded w-32"></div></td>
      <td class="py-4 px-6 text-gray-400 text-xs"><div class="h-4 bg-gray-200 rounded w-20"></div></td>
      <td class="py-4 px-6 text-right font-medium"><div class="h-4 bg-gray-200 rounded w-16 ml-auto"></div></td>
      <td class="py-4 px-6 text-right font-bold"><div class="h-4 bg-gray-200 rounded w-20 ml-auto"></div></td>
      <td class="py-4 px-6 text-center"><div class="h-8 bg-gray-200 rounded-lg w-12 mx-auto"></div></td>
    </tr>
  `).join('');
}

function showTableError(tbodyId, message) {
  const tbody = document.getElementById(tbodyId);
  if (!tbody) return;
  const table = tbody.closest('table');
  const cols = table ? table.querySelectorAll('thead th').length : 5;
  tbody.innerHTML = `<tr><td colspan="${cols}" class="py-12 text-center text-red-500 font-semibold text-sm">
    <div class="flex flex-col items-center gap-2">
      <i data-lucide="wifi-off" class="w-8 h-8 opacity-60 mx-auto"></i>
      <p>${message}</p>
    </div>
  </td></tr>`;
  lucide.createIcons();
}
