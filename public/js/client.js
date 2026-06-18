// Frontend Logic Engine for Studio7architects
// STRICTLY ZERO EMOJIS — all icons are Lucide SVG icon name strings via svgId

let catalog = { rooms: [], products: [], settings: {} };
let cart = [];
let activeProduct = null;
let currentRoomId = null;
let isQuoteSaved = false;
let savedQuotationId = null;
let savedClientName = '';
let savedClientPhone = '';
let savedProjectName = '';

/**
 * Maps svgId string keys (stored in Firestore) to Lucide icon names.
 * This function is the SOLE icon mapping source — no emojis anywhere.
 */
function getLucideIcon(svgId) {
  const map = {
    // Rooms
    'sofa':       'sofa',
    'bed':        'bed',
    'game':       'gamepad-2',
    'kitchen':    'chef-hat',
    'bath':       'shower-head',
    'dining':     'utensils',
    'briefcase':  'briefcase',
    'leaf':       'leaf',
    // Products
    'ceiling':    'layout',
    'tv':         'tv',
    'image':      'image',
    'panel':      'layout-panel-left',
    'curtain':    'columns',
    'wardrobe':   'door-closed',
    'lightbulb':  'lightbulb',
    'zap':        'zap',
    'grid':       'grid-3x3',
    'plug':       'plug',
    // Materials / features
    'wood':       'tree-pine',
    'board':      'square',
    'layer':      'layers',
    'layers':     'layers',
    'sparkle':    'sparkles',
    'tool':       'wrench',
    'award':      'award',
    'square':     'square',
    'circle':     'circle',
    'palette':    'palette',
    'wind':       'wind',
    'moon':       'moon',
    'scroll':     'scroll',
    'cpu':        'cpu',
    'sun':        'sun',
    'mirror':     'scan',
    // Generic fallbacks
    'box':        'box',
  };
  return map[svgId] || 'box';
}

// Initialise
document.addEventListener('DOMContentLoaded', () => {
  fetchCatalogData();
});

async function fetchCatalogData() {
  try {
    const response = await fetch('/api/client/data');
    const result = await response.json();
    if (result.success) {
      catalog.rooms = result.rooms;
      catalog.products = result.products;
      catalog.settings = result.settings || {};

      // Populate Firm Settings Metadata
      applyFirmSettings();
      
      if (catalog.rooms.length > 0) {
        renderRoomTabs();
        selectRoom('all', 'All Rooms');
      }
    }
  } catch (err) {
    console.error('Error loading configurator:', err);
  }
}

function applyFirmSettings() {
  const s = catalog.settings;
  if (!s.firmName) return;

  // Header branding
  document.getElementById('topFirmName').textContent = s.firmName;
  document.getElementById('topTagline').textContent = s.tagline || 'Architects';

  // Cart GST label
  document.getElementById('gstRateLabel').textContent = `GST (${s.gstRate || 18}%)`;
  document.getElementById('printGstLabel').textContent = `${s.gstRate || 18}% GST:`;

  // Print Header
  document.getElementById('printFirmName').textContent = s.firmName;
  document.getElementById('printFirmTagline').textContent = s.tagline || '';
  document.getElementById('printAddressName').textContent = s.address || '';
  document.getElementById('printFirmPhone').textContent = `Phone: ${s.phone || ''}`;
  document.getElementById('printFirmEmail').textContent = s.email || '';
  document.getElementById('printFirmGst').textContent = `GST: ${s.gstNumber || ''}`;
  document.getElementById('printValidityDays').textContent = s.validityDays || 30;

  // Print Terms and Conditions
  const tcContainer = document.getElementById('printTermsAndConditionsContainer');
  tcContainer.innerHTML = '';
  if (s.termsAndConditions) {
    s.termsAndConditions.forEach((term, idx) => {
      tcContainer.innerHTML += `<p>${idx + 1}. ${term}</p>`;
    });
  }
}

// Render Rooms Selection
function renderRoomTabs() {
  const container = document.getElementById('roomTabs');
  const skeleton = document.getElementById('roomTabsSkeleton');
  if (skeleton) skeleton.remove();
  container.innerHTML = '';

  const allButton = document.createElement('button');
  allButton.id = 'tab-all';
  allButton.className = 'room-tab flex items-center gap-2 px-5 py-2.5 text-sm font-semibold transition-smooth whitespace-nowrap ' +
    (currentRoomId === 'all' ? 'room-tab-active' : 'room-tab-inactive');
  allButton.onclick = () => selectRoom('all', 'All Rooms');
  allButton.innerHTML = '<i data-lucide="grid-3x3" class="w-4 h-4"></i> All Rooms';
  container.appendChild(allButton);

  catalog.rooms.forEach(room => {
    const roomId = room.id || room.name.toLowerCase().replace(/\s+/g, '-');
    const button = document.createElement('button');
    button.id = 'tab-' + roomId;
    button.className = 'room-tab flex items-center gap-2 px-5 py-2.5 text-sm font-semibold transition-smooth whitespace-nowrap ' +
      (currentRoomId === roomId ? 'room-tab-active' : 'room-tab-inactive');
    button.onclick = () => selectRoom(roomId, room.name);
    const iconName = getLucideIcon(room.svgId || room.icon);
    button.innerHTML = '<i data-lucide="' + iconName + '" class="w-4 h-4"></i> ' + room.name;
    container.appendChild(button);
  });

  lucide.createIcons();
}

function selectRoom(roomId, roomName) {
  currentRoomId = roomId;

  const baseClass = 'room-tab flex items-center gap-2 px-5 py-2.5 text-sm font-semibold transition-smooth whitespace-nowrap ';
  const allTab = document.getElementById('tab-all');
  if (allTab) allTab.className = baseClass + (roomId === 'all' ? 'room-tab-active' : 'room-tab-inactive');

  catalog.rooms.forEach(room => {
    const rId = room.id || room.name.toLowerCase().replace(/\s+/g, '-');
    const tab = document.getElementById('tab-' + rId);
    if (tab) tab.className = baseClass + (rId === roomId ? 'room-tab-active' : 'room-tab-inactive');
  });

  const activeRoom = catalog.rooms.find(r => (r.id || r.name.toLowerCase().replace(/\s+/g, '-')) === roomId);
  document.getElementById('currentRoomTitle').textContent = activeRoom ? activeRoom.name : roomName;

  renderCatalogGrid();
}

// Render products list
function renderCatalogGrid() {
  const grid = document.getElementById('productsGrid');
  // Remove skeleton placeholders
  ['skeletonCard1','skeletonCard2','skeletonCard3'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.remove();
  });
  grid.innerHTML = '';

  const activeProducts = currentRoomId === 'all'
    ? catalog.products.filter(p => p.isActive)
    : catalog.products.filter(p => p.isActive && p.roomId === currentRoomId);

  const countEl = document.getElementById('roomProductCount');
  if (countEl) countEl.textContent = activeProducts.length === 0
    ? 'No products available for this room'
    : activeProducts.length + ' product' + (activeProducts.length === 1 ? '' : 's') + ' available — click any to configure';

  if (activeProducts.length === 0) {
    grid.innerHTML = '<div class="col-span-full flex flex-col items-center justify-center py-20 text-center"><div class="w-16 h-16 bg-gray-50 rounded-2xl flex items-center justify-center mb-4"><i data-lucide="package-open" class="w-8 h-8 text-gray-200 stroke-[1.5]"></i></div><p class="text-sm font-medium text-gray-400">No products in this room yet</p></div>';
    lucide.createIcons();
    return;
  }

  activeProducts.forEach((product, idx) => {
    const card = document.createElement('div');
    card.className = 'product-card animate-fade-in delay-' + Math.min(idx, 5) + ' flex flex-col';
    card.setAttribute('role', 'button');
    card.setAttribute('tabindex', '0');
    card.setAttribute('aria-label', 'Configure ' + product.name);

    const image = product.imageUrl ||
      'https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?auto=format&fit=crop&w=600&q=80';
    const unitText = product.unit ? 'Per ' + product.unit : 'Configurable';

    const targetRoom = catalog.rooms.find(r => (r.id || r.name.toLowerCase().replace(/\s+/g, '-')) === product.roomId);
    const roomNameLabel = targetRoom ? targetRoom.name : '';
    const roomBadgeHtml = (currentRoomId === 'all' && roomNameLabel)
      ? '<span class="absolute top-3 right-3 bg-charcoal/75 backdrop-blur-sm text-white text-[9px] font-bold tracking-wider uppercase px-2.5 py-1 rounded-full z-10">' + roomNameLabel + '</span>'
      : '';

    const iconName = getLucideIcon(product.svgId);

    card.innerHTML =
      '<div class="product-card-image">' +
        '<img src="' + image + '" alt="' + product.name + '" loading="lazy">' +
        '<div class="overlay"></div>' +
        roomBadgeHtml +
        '<div class="absolute bottom-3 left-3 flex items-center gap-1.5 bg-white/90 backdrop-blur-sm text-charcoal text-[10px] font-bold px-2.5 py-1.5 rounded-lg shadow-sm z-10">' +
          '<i data-lucide="' + iconName + '" class="w-3 h-3 text-gold"></i> ' + unitText +
        '</div>' +
        '<div class="absolute bottom-3 right-3 z-10">' +
          '<div class="bg-gold text-white text-[10px] font-bold px-2.5 py-1.5 rounded-lg shadow-md flex items-center gap-1">' +
            '<i data-lucide="sliders" class="w-3 h-3"></i> Configure' +
          '</div>' +
        '</div>' +
      '</div>' +
      '<div class="p-5 flex-1 flex flex-col justify-between gap-4">' +
        '<div>' +
          '<div class="flex items-start justify-between gap-2 mb-2">' +
            '<h3 class="font-bold text-gray-900 text-base leading-snug">' + product.name + '</h3>' +
            '<div class="w-8 h-8 bg-gold/10 rounded-lg flex items-center justify-center shrink-0 mt-0.5">' +
              '<i data-lucide="' + iconName + '" class="w-4 h-4 text-gold"></i>' +
            '</div>' +
          '</div>' +
          '<p class="text-xs text-gray-400 leading-relaxed line-clamp-2">' + (product.note || 'Premium architectural interior specification. Click to customise and configure your options.') + '</p>' +
        '</div>' +
        '<div class="flex items-center justify-between pt-3 border-t border-gray-50">' +
          '<span class="text-[10px] font-bold uppercase tracking-wider text-gray-200">' + (product.category || 'Interior') + '</span>' +
          '<span class="flex items-center gap-1 text-xs font-semibold text-gold">' +
            'Configure <i data-lucide="arrow-right" class="w-3.5 h-3.5"></i>' +
          '</span>' +
        '</div>' +
      '</div>';

    card.addEventListener('click', () => openDrawer(product.id));
    card.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openDrawer(product.id); }
    });

    grid.appendChild(card);
  });

  lucide.createIcons();
}

// Open Customize Drawer
function openDrawer(productId) {
  const product = catalog.products.find(p => p.id === productId);
  if (!product) return;

  activeProduct = product;

  // Hero Image
  const heroImg = document.getElementById('drawerHeroImg');
  if (heroImg) {
    heroImg.src = product.imageUrl ||
      'https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?auto=format&fit=crop&w=800&q=80';
    heroImg.alt = product.name;
  }

  // Hero text
  document.getElementById('drawerProductName').textContent = product.name;
  document.getElementById('drawerProductType').textContent =
    'Per ' + (product.unit ? product.unit.toUpperCase() : 'Unit') + ' · Configurable Pricing';
  const catEl = document.getElementById('drawerProductCategory');
  if (catEl) catEl.textContent = product.category || product.roomId || 'Interior Product';

  // Toggle Dimensions Card
  const dimBox = document.getElementById('dimensionInputs');
  const sqftFields = document.getElementById('sqftFields');
  const qtyField = document.getElementById('quantityField');
  const calculatedAreaRow = document.getElementById('calculatedAreaRow');

  if (product.unit === 'sqft') {
    dimBox.classList.remove('hidden');
    sqftFields.classList.remove('hidden');
    qtyField.classList.add('hidden');
    calculatedAreaRow.classList.remove('hidden');
    document.getElementById('dimWidth').value = 5;
    document.getElementById('dimHeight').value = 3;
  } else {
    dimBox.classList.remove('hidden');
    sqftFields.classList.add('hidden');
    qtyField.classList.remove('hidden');
    calculatedAreaRow.classList.add('hidden');
    document.getElementById('qtyInputLabel').textContent = `Quantity (${product.unit})`;
    document.getElementById('dimQty').value = 1;
  }

  // Draw Dynamic Customization Controls
  const form = document.getElementById('dynamicOptionGroups');
  form.innerHTML = '';

  // 1. If Subcomponents exist (Modular setup)
  if (product.subComponents && product.subComponents.length > 0) {
    product.subComponents.forEach(comp => {
      const compBox = document.createElement('div');
      compBox.className = 'space-y-2';
      compBox.innerHTML = `<h4 class="text-xs font-bold uppercase tracking-wider text-gray-500">${comp.label}</h4>`;
      
      const grid = document.createElement('div');
      grid.className = 'grid grid-cols-1 gap-2';

      comp.materials.forEach((mat, idx) => {
        const activeClass = idx === 0 ? 'border-gold bg-gold/5 ring-1 ring-gold shadow-sm' : 'border-gray-100 hover:border-gray-200 hover:bg-gray-50 bg-white';
        const checkedClass = idx === 0 ? 'block' : 'hidden';

        grid.innerHTML += `
          <button type="button" data-component-key="${comp.key}" data-material-id="${mat.id}" onclick="selectComponentMaterial('${comp.key}', '${mat.id}')" class="w-full text-left p-3 border rounded-xl flex items-center justify-between transition-smooth ${activeClass}">
            <div class="flex items-center gap-3">
              <div class="w-8 h-8 rounded-lg bg-gold/10 flex items-center justify-center shrink-0">
                <i data-lucide="${getLucideIcon(mat.svgId)}" class="w-4 h-4 text-gold"></i>
              </div>
              <div>
                <p class="text-sm font-semibold text-gray-900">${mat.label}</p>
                <p class="text-xs text-gray-400">Rate: ₹${mat.price.toLocaleString('en-IN')} / ${mat.unit}</p>
              </div>
            </div>
            <div class="w-4 h-4 rounded-full border border-gray-300 flex items-center justify-center pointer-events-none radio-indicator" data-comp="${comp.key}" data-mat="${mat.id}">
              <div class="w-2 h-2 rounded-full bg-gold ${checkedClass}"></div>
            </div>
          </button>
        `;
      }); lucide.createIcons();

      compBox.appendChild(grid);
      form.appendChild(compBox);
    });
  }

  // 2. If Sofa configurations exist
  if (product.configurations && product.configurations.length > 0) {
    const configBox = document.createElement('div');
    configBox.className = 'space-y-2';
    configBox.innerHTML = `<h4 class="text-xs font-bold uppercase tracking-wider text-gray-500">Select Seating Layout</h4>`;
    
    const select = document.createElement('select');
    select.id = 'sofaConfigSelector';
    select.className = 'w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:border-gold';
    select.onchange = calculateRealtimePrice;

    product.configurations.forEach(c => {
      select.innerHTML += `<option value="${c.id}" data-multiplier="${c.multiplier}">${c.label} (Multiplier: ${c.multiplier}x)</option>`;
    });

    configBox.appendChild(select);
    form.appendChild(configBox);
  }

  // 3. If standard Materials array list exists (and not already shown in subcomponents)
  if (product.materials && product.materials.length > 0) {
    const matBox = document.createElement('div');
    matBox.className = 'space-y-2';
    matBox.innerHTML = `<h4 class="text-xs font-bold uppercase tracking-wider text-gray-500">Choose Base Material</h4>`;
    
    const grid = document.createElement('div');
    grid.className = 'grid grid-cols-1 gap-2';

    product.materials.forEach((mat, idx) => {
      const activeClass = idx === 0 ? 'border-gold bg-gold/5 ring-1 ring-gold shadow-sm' : 'border-gray-100 hover:border-gray-200 hover:bg-gray-50 bg-white';
      const checkedClass = idx === 0 ? 'block' : 'hidden';

      grid.innerHTML += `
        <button type="button" data-material-id="${mat.id}" onclick="selectBaseMaterial('${mat.id}')" class="w-full text-left p-3 border rounded-xl flex items-center justify-between transition-smooth ${activeClass} base-material-btn">
          <div class="flex items-center gap-3">
            <div class="w-8 h-8 rounded-lg bg-gold/10 flex items-center justify-center shrink-0">
              <i data-lucide="${getLucideIcon(mat.svgId)}" class="w-4 h-4 text-gold"></i>
            </div>
            <div>
              <p class="text-sm font-semibold text-gray-900">${mat.label}</p>
              <p class="text-xs text-gray-400">Rate: ₹${mat.price.toLocaleString('en-IN')} / ${mat.unit}</p>
            </div>
          </div>
          <div class="w-4 h-4 rounded-full border border-gray-300 flex items-center justify-center pointer-events-none base-radio-indicator" data-mat="${mat.id}">
            <div class="w-2 h-2 rounded-full bg-gold ${checkedClass}"></div>
          </div>
        </button>
      `;
    }); lucide.createIcons();

    matBox.appendChild(grid);
    form.appendChild(matBox);
  }

  // 4. Features list (optional features array)
  if (product.features && product.features.length > 0) {
    const featBox = document.createElement('div');
    featBox.className = 'space-y-3';
    featBox.innerHTML = `<h4 class="text-xs font-bold uppercase tracking-wider text-gray-500">Optional Add-ons & Fittings</h4>`;

    product.features.forEach(feat => {
      // Determine if unit differs from product (e.g. false ceiling is sqft, channel is rft). If so, render a qty box.
      const showQtyInput = feat.unit !== product.unit;

      const card = document.createElement('div');
      card.className = 'flex items-center justify-between bg-white border border-gray-100 p-3 rounded-lg flex-wrap gap-3';
      card.innerHTML = `
        <label class="flex items-center text-xs font-semibold cursor-pointer select-none">
          <input type="checkbox" data-feature-id="${feat.id}" onchange="toggleFeatureState(this)" class="rounded border-gray-300 text-gold focus:ring-gold feature-checkbox">
          <span class="ml-2 text-gray-800">${feat.label} (+₹${feat.price}/${feat.unit})</span>
        </label>
        ${showQtyInput ? `
          <div class="flex items-center gap-1.5 hidden feature-qty-box" id="featQtyWrapper-${feat.id}">
            <span class="text-[10px] font-bold text-gray-400">Qty (${feat.unit}):</span>
            <input type="number" id="featQty-${feat.id}" value="5" min="1" step="1" oninput="calculateRealtimePrice()" class="w-14 px-2 py-0.5 border border-gray-200 rounded text-xs text-center focus:outline-none focus:border-gold">
          </div>
        ` : ''}
      `;
      featBox.appendChild(card);
    });

    form.appendChild(featBox);
  }

  // Display Drawer
  const overlay = document.getElementById('drawerOverlay');
  const drawer = document.getElementById('drawerContent');
  overlay.classList.remove('pointer-events-none', 'opacity-0');
  overlay.classList.add('opacity-100');
  drawer.classList.remove('translate-x-full');

  document.getElementById('addToCartButton').onclick = addItemToCart;

  calculateRealtimePrice();
}

function closeDrawer() {
  const overlay = document.getElementById('drawerOverlay');
  const drawer = document.getElementById('drawerContent');
  overlay.classList.add('pointer-events-none', 'opacity-0');
  overlay.classList.remove('opacity-100');
  drawer.classList.add('translate-x-full');
  activeProduct = null;
}

// Select Material inside Subcomponents
function selectComponentMaterial(compKey, matId) {
  const buttons = document.querySelectorAll(`button[data-component-key="${compKey}"]`);
  buttons.forEach(btn => {
    const indicator = btn.querySelector('.radio-indicator div');
    if (btn.dataset.materialId === matId) {
      btn.className = 'w-full text-left p-3 border rounded-xl flex items-center justify-between transition-smooth border-gold bg-gold/5 ring-1 ring-gold shadow-sm';
      indicator.classList.remove('hidden');
    } else {
      btn.className = 'w-full text-left p-3 border rounded-xl flex items-center justify-between transition-smooth border-gray-100 hover:border-gray-200 hover:bg-gray-50 bg-white';
      indicator.classList.add('hidden');
    }
  });
  calculateRealtimePrice();
}

// Select regular Base Material
function selectBaseMaterial(matId) {
  const buttons = document.querySelectorAll('.base-material-btn');
  buttons.forEach(btn => {
    const indicator = btn.querySelector('.base-radio-indicator div');
    if (btn.dataset.materialId === matId) {
      btn.className = 'w-full text-left p-3 border rounded-xl flex items-center justify-between transition-smooth border-gold bg-gold/5 ring-1 ring-gold shadow-sm base-material-btn';
      indicator.classList.remove('hidden');
    } else {
      btn.className = 'w-full text-left p-3 border rounded-xl flex items-center justify-between transition-smooth border-gray-100 hover:border-gray-200 hover:bg-gray-50 bg-white base-material-btn';
      indicator.classList.add('hidden');
    }
  });
  calculateRealtimePrice();
}

// Toggle feature sub-quantity visibility
function toggleFeatureState(checkbox) {
  const featId = checkbox.dataset.featureId;
  const qtyBox = document.getElementById(`featQtyWrapper-${featId}`);
  if (qtyBox) {
    if (checkbox.checked) {
      qtyBox.classList.remove('hidden');
    } else {
      qtyBox.classList.add('hidden');
    }
  }
  calculateRealtimePrice();
}

// Complex Real-Time Estimation Calculations
function calculateRealtimePrice() {
  if (!activeProduct) return;

  let totalPrice = 0;
  let unitRateSummary = '';

  // Get primary dimensions
  let primaryQty = 1;
  if (activeProduct.unit === 'sqft') {
    const w = parseFloat(document.getElementById('dimWidth').value) || 0;
    const h = parseFloat(document.getElementById('dimHeight').value) || 0;
    primaryQty = w * h;
    document.getElementById('calculatedAreaText').textContent = `${primaryQty.toFixed(2)} sqft`;
  } else {
    primaryQty = parseFloat(document.getElementById('dimQty').value) || 0;
  }

  // 1. If modular setup (subComponents exist)
  if (activeProduct.subComponents && activeProduct.subComponents.length > 0) {
    let sqftSum = 0;
    let flatSum = 0;
    const selectionNames = [];

    activeProduct.subComponents.forEach(comp => {
      const selectedBtn = document.querySelector(`button[data-component-key="${comp.key}"].border-gold`);
      if (selectedBtn) {
        const matId = selectedBtn.dataset.materialId;
        const mat = comp.materials.find(m => m.id === matId);
        if (mat) {
          selectionNames.push(`${comp.label}: ${mat.label}`);
          if (mat.unit === 'sqft') {
            sqftSum += mat.price;
          } else {
            flatSum += mat.price;
          }
        }
      }
    });

    // Total = (Sum of sqft materials * area) + flat materials
    totalPrice = (sqftSum * primaryQty) + flatSum;
    unitRateSummary = `₹${sqftSum.toLocaleString('en-IN')}/sqft + ₹${flatSum.toLocaleString('en-IN')} flat`;
    document.getElementById('realtimeSqftPrice').textContent = unitRateSummary;
    document.getElementById('realtimeUnitPrice').textContent = `₹${totalPrice.toLocaleString('en-IN')}`;
  } 
  
  // 2. If Sofa layouts (configurations exist)
  else if (activeProduct.configurations && activeProduct.configurations.length > 0) {
    const configSelector = document.getElementById('sofaConfigSelector');
    const multiplier = parseFloat(configSelector.options[configSelector.selectedIndex].dataset.multiplier) || 1;

    let baseRate = 0;
    const selectedBtn = document.querySelector('.base-material-btn.border-gold');
    if (selectedBtn) {
      const matId = selectedBtn.dataset.materialId;
      const mat = activeProduct.materials.find(m => m.id === matId);
      if (mat) baseRate = mat.price;
    }

    totalPrice = baseRate * multiplier * primaryQty;
    unitRateSummary = `₹${baseRate.toLocaleString('en-IN')} × ${multiplier}x multiplier`;
    document.getElementById('realtimeSqftPrice').textContent = unitRateSummary;
    document.getElementById('realtimeUnitPrice').textContent = `₹${totalPrice.toLocaleString('en-IN')}`;
  }

  // 3. Regular materials + features
  else {
    let baseRate = 0;
    const selectedBtn = document.querySelector('.base-material-btn.border-gold');
    if (selectedBtn) {
      const matId = selectedBtn.dataset.materialId;
      const mat = activeProduct.materials.find(m => m.id === matId);
      if (mat) baseRate = mat.price;
    }

    let materialCost = baseRate * primaryQty;
    let featuresCost = 0;

    const checkboxes = document.querySelectorAll('.feature-checkbox');
    checkboxes.forEach(cb => {
      if (cb.checked) {
        const featId = cb.dataset.featureId;
        const feat = activeProduct.features.find(f => f.id === featId);
        if (feat) {
          // If unit matches main, scale it by primary quantity.
          if (feat.unit === activeProduct.unit) {
            featuresCost += feat.price * primaryQty;
          } else {
            // Otherwise use specific sub-quantity input
            const subQty = parseFloat(document.getElementById(`featQty-${featId}`).value) || 0;
            featuresCost += feat.price * subQty;
          }
        }
      }
    });

    totalPrice = materialCost + featuresCost;
    unitRateSummary = `Base Rate: ₹${baseRate.toLocaleString('en-IN')}/${activeProduct.unit}`;
    document.getElementById('realtimeSqftPrice').textContent = unitRateSummary;
    document.getElementById('realtimeUnitPrice').textContent = `₹${totalPrice.toLocaleString('en-IN')}`;
  }

  return { totalPrice, unitRateSummary };
}

// Add Item to Estimate
function addItemToCart() {
  if (!activeProduct) return;

  const { totalPrice } = calculateRealtimePrice();
  
  // Package specifications details
  const configurations = [];
  
  // Get product's target room details (rather than selected tab Room ID which might be 'all')
  const itemRoomId = activeProduct.roomId;
  const activeRoom = catalog.rooms.find(r => (r.id || r.name.toLowerCase().replace(/\s+/g, '-')) === itemRoomId);
  const roomName = activeRoom ? activeRoom.name : 'Selected Space';

  // Subcomponents selected
  if (activeProduct.subComponents && activeProduct.subComponents.length > 0) {
    activeProduct.subComponents.forEach(comp => {
      const selectedBtn = document.querySelector(`button[data-component-key="${comp.key}"].border-gold`);
      if (selectedBtn) {
        const mat = comp.materials.find(m => m.id === selectedBtn.dataset.materialId);
        if (mat) {
          configurations.push({
            type: 'component',
            label: comp.label,
            val: mat.label,
            price: mat.price,
            unit: mat.unit
          });
        }
      }
    });
  }

  // Sofa layout config
  if (activeProduct.configurations && activeProduct.configurations.length > 0) {
    const configSelector = document.getElementById('sofaConfigSelector');
    const label = configSelector.options[configSelector.selectedIndex].text;
    configurations.push({
      type: 'config',
      label: 'Size layout',
      val: label
    });
  }

  // Base materials selected
  if (activeProduct.materials && activeProduct.materials.length > 0) {
    const selectedBtn = document.querySelector('.base-material-btn.border-gold');
    if (selectedBtn) {
      const mat = activeProduct.materials.find(m => m.id === selectedBtn.dataset.materialId);
      if (mat) {
        configurations.push({
          type: 'material',
          label: 'Material',
          val: mat.label,
          price: mat.price,
          unit: mat.unit
        });
      }
    }
  }

  // Features checked
  const checkboxes = document.querySelectorAll('.feature-checkbox');
  checkboxes.forEach(cb => {
    if (cb.checked) {
      const feat = activeProduct.features.find(f => f.id === cb.dataset.featureId);
      if (feat) {
        const hasSubQty = feat.unit !== activeProduct.unit;
        const qtyVal = hasSubQty ? parseFloat(document.getElementById(`featQty-${feat.id}`).value) || 0 : null;
        
        configurations.push({
          type: 'feature',
          label: 'Add-on',
          val: `${feat.label} ${qtyVal ? `(${qtyVal} ${feat.unit})` : ''}`,
          price: feat.price,
          unit: feat.unit
        });
      }
    }
  });

  // Collect dimensions description
  let dimDesc = '';
  let qtyVal = 1;
  if (activeProduct.unit === 'sqft') {
    const w = parseFloat(document.getElementById('dimWidth').value) || 0;
    const h = parseFloat(document.getElementById('dimHeight').value) || 0;
    qtyVal = w * h;
    dimDesc = `${w}ft × ${h}ft (${qtyVal.toFixed(1)} sqft)`;
  } else {
    qtyVal = parseFloat(document.getElementById('dimQty').value) || 1;
    dimDesc = `${qtyVal} ${activeProduct.unit}`;
  }

  const cartItem = {
    cartId: `${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
    productId: activeProduct.id,
    name: activeProduct.name,
    svgId: activeProduct.svgId || activeProduct.icon,
    roomName,
    unit: activeProduct.unit,
    qty: qtyVal,
    dimDesc,
    configurations,
    totalPrice
  };

  cart.push(cartItem);
  renderCart();
  closeDrawer();
  if (savedQuotationId) {
    autoUpdateQuotation();
  } else {
    isQuoteSaved = false;
  }
}

function removeCartItem(cartId) {
  cart = cart.filter(item => item.cartId !== cartId);
  renderCart();
  if (savedQuotationId) {
    autoUpdateQuotation();
  } else {
    isQuoteSaved = false;
  }
}

// Compute & display running cart estimate
function renderCart() {
  const container = document.getElementById('cartItemsList');
  const emptyState = document.getElementById('emptyCartState');
  const badgeEl = document.getElementById('cartCountBadge');
  if (badgeEl) badgeEl.textContent = cart.length;
  const mobileBadge = document.getElementById('mobileCartCount');
  if (mobileBadge) mobileBadge.textContent = cart.length;

  if (cart.length === 0) {
    if (emptyState) emptyState.style.display = '';
    Array.from(container.children).forEach(child => {
      if (child.id !== 'emptyCartState') child.remove();
    });
    document.getElementById('quoteSubtotal').textContent = '\u20b90.00';
    document.getElementById('quoteGst').textContent = '\u20b90.00';
    document.getElementById('quoteGrandTotal').textContent = '\u20b90.00';
    const mobileBar = document.getElementById('mobileCartBar');
    if (mobileBar) mobileBar.style.display = 'none';
    lucide.createIcons();
    return;
  }

  if (emptyState) emptyState.style.display = 'none';
  Array.from(container.children).forEach(child => {
    if (child.id !== 'emptyCartState') child.remove();
  });

  let subtotal = 0;

  cart.forEach(item => {
    subtotal += item.totalPrice;
    const div = document.createElement('div');
    div.className = 'cart-item p-3.5 bg-gray-50 border border-gray-100 rounded-xl relative flex gap-3 items-start hover:border-gold/20 hover:bg-gold/5 transition-colors';
    const configsSummary = item.configurations.map(c => c.val).join(' \u00b7 ');
    div.innerHTML =
      '<div class="w-10 h-10 rounded-xl bg-gold/10 flex items-center justify-center shrink-0">' +
        '<i data-lucide="' + getLucideIcon(item.svgId || item.icon) + '" class="w-5 h-5 text-gold"></i>' +
      '</div>' +
      '<div class="flex-1 min-w-0 pr-7">' +
        '<p class="text-[9px] font-bold text-gold tracking-widest uppercase mb-0.5">' + item.roomName + '</p>' +
        '<h4 class="text-sm font-bold text-gray-900 leading-tight truncate">' + item.name + '</h4>' +
        '<p class="text-[11px] text-gray-400 mt-0.5">' + item.dimDesc + '</p>' +
        (configsSummary ? '<p class="text-[10px] text-gray-300 mt-1 truncate">' + configsSummary + '</p>' : '') +
        '<p class="text-sm font-bold text-gray-900 mt-2">\u20b9' + item.totalPrice.toLocaleString('en-IN') + '</p>' +
      '</div>' +
      '<button onclick="removeCartItem(\'' + item.cartId + '\')" class="absolute top-2.5 right-2.5 w-6 h-6 flex items-center justify-center hover:bg-red-50 hover:text-red-500 rounded-lg transition-colors text-gray-300">' +
        '<i data-lucide="trash-2" class="w-3.5 h-3.5"></i>' +
      '</button>';
    container.appendChild(div);
  });

  const gstRate = catalog.settings.gstRate || 18;
  const gst = subtotal * (gstRate / 100);
  const grandTotal = subtotal + gst;

  document.getElementById('quoteSubtotal').textContent = '\u20b9' + subtotal.toLocaleString('en-IN', { minimumFractionDigits: 2 });
  document.getElementById('quoteGst').textContent = '\u20b9' + gst.toLocaleString('en-IN', { minimumFractionDigits: 2 });
  document.getElementById('quoteGrandTotal').textContent = '\u20b9' + grandTotal.toLocaleString('en-IN', { minimumFractionDigits: 2 });

  const mobileBar = document.getElementById('mobileCartBar');
  const mobileTotal = document.getElementById('mobileGrandTotal');
  if (mobileBar) mobileBar.style.display = cart.length > 0 ? 'block' : 'none';
  if (mobileTotal) mobileTotal.textContent = '\u20b9' + grandTotal.toLocaleString('en-IN', { minimumFractionDigits: 2 });

  lucide.createIcons();
}

// Save Quote Modal Toggles
function openSaveModal() {
  if (cart.length === 0) {
    alert('Please configure at least one product before saving.');
    return;
  }
  const modal = document.getElementById('saveModal');
  modal.classList.remove('pointer-events-none', 'opacity-0');
  const box = modal.querySelector('.modal-box');
  if (box) { box.style.transform = 'scale(1)'; }
}

function closeSaveModal() {
  const modal = document.getElementById('saveModal');
  modal.classList.add('pointer-events-none', 'opacity-0');
  const box = modal.querySelector('.modal-box');
  if (box) { box.style.transform = 'scale(0.95)'; }
}

// POST Quotation to API
async function submitQuotation(event) {
  event.preventDefault();

  const clientName = document.getElementById('formClientName').value;
  const clientPhone = document.getElementById('formClientPhone').value;
  const projectName = document.getElementById('formProjectName').value || 'Interior Estimations';

  const subtotal = cart.reduce((sum, item) => sum + item.totalPrice, 0);
  const gstRate = catalog.settings.gstRate || 18;
  const gst = subtotal * (gstRate / 100);
  const grandTotal = subtotal + gst;

  const payload = {
    quotationId: savedQuotationId,
    clientName,
    clientPhone,
    projectName,
    items: cart,
    subtotal,
    gst,
    grandTotal
  };

  try {
    const response = await fetch('/api/client/quotations', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const result = await response.json();
    if (result.success) {
      isQuoteSaved = true;
      savedQuotationId = result.quotationId;
      savedClientName = clientName;
      savedClientPhone = clientPhone;
      savedProjectName = projectName;
      alert(`Quote saved successfully! Invoice reference: ${result.quotationId}`);
      
      // Update print meta fields
      document.getElementById('printQuoteId').textContent = result.quotationId;
      document.getElementById('printClientName').textContent = clientName;
      document.getElementById('printClientPhone').textContent = clientPhone;
      document.getElementById('printProjectName').textContent = projectName;
      document.getElementById('printQuoteDate').textContent = new Date().toLocaleDateString('en-IN', { year: 'numeric', month: 'long', day: 'numeric' });

      closeSaveModal();
    } else {
      alert(`Error saving quote: ${result.error}`);
    }
  } catch (err) {
    console.error(err);
    alert('Failed to transmit quote to server.');
  }
}

// Sync cart list and trigger browser print dialog
function handlePrintQuote() {
  if (cart.length === 0) {
    alert('Configure custom interior items first before printing quotes.');
    return;
  }

  if (!isQuoteSaved) {
    alert('Please save the quotation first before printing or generating the PDF.');
    openSaveModal();
    return;
  }

  const printBody = document.getElementById('printItemsTableBody');
  printBody.innerHTML = '';

  let subtotal = 0;

  cart.forEach((item, idx) => {
    subtotal += item.totalPrice;
    const row = document.createElement('tr');
    row.className = 'border-b border-gray-100 text-gray-700';

    const configsHtml = item.configurations.map(c => `<strong>${c.label}:</strong> ${c.val}`).join('<br>');

    // Calculate dynamic unit rate to display
    const unitRate = item.totalPrice / (item.qty || 1);

    row.innerHTML = `
      <td class="py-3 px-2 align-top text-gray-400">${idx + 1}</td>
      <td class="py-3 px-2 align-top">
        <span class="text-xs uppercase text-gold font-bold block">${item.roomName}</span>
        <strong class="text-gray-900">${item.name}</strong>
      </td>
      <td class="py-3 px-2 align-top text-xs leading-relaxed">${configsHtml || 'Standard Specifications'}</td>
      <td class="py-3 px-2 align-top text-right">${item.dimDesc}</td>
      <td class="py-3 px-2 align-top text-right">₹${unitRate.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
      <td class="py-3 px-2 align-top text-right font-bold text-gray-900">₹${item.totalPrice.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
    `;
    printBody.appendChild(row);
  });

  const gstRate = catalog.settings.gstRate || 18;
  const gst = subtotal * (gstRate / 100);
  const grandTotal = subtotal + gst;

  document.getElementById('printSubtotal').textContent = `₹${subtotal.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`;
  document.getElementById('printGst').textContent = `₹${gst.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`;
  document.getElementById('printGrandTotal').textContent = `₹${grandTotal.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`;

  window.print();
}

async function autoUpdateQuotation() {
  if (!savedQuotationId) return;

  const subtotal = cart.reduce((sum, item) => sum + item.totalPrice, 0);
  const gstRate = catalog.settings.gstRate || 18;
  const gst = subtotal * (gstRate / 100);
  const grandTotal = subtotal + gst;

  const payload = {
    quotationId: savedQuotationId,
    clientName: savedClientName,
    clientPhone: savedClientPhone,
    projectName: savedProjectName,
    items: cart,
    subtotal,
    gst,
    grandTotal
  };

  try {
    const response = await fetch('/api/client/quotations', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const result = await response.json();
    if (result.success) {
      console.log('Quotation auto-updated in background:', savedQuotationId);
      document.getElementById('printQuoteId').textContent = savedQuotationId;
      document.getElementById('printClientName').textContent = savedClientName;
      document.getElementById('printClientPhone').textContent = savedClientPhone;
      document.getElementById('printProjectName').textContent = savedProjectName;
      isQuoteSaved = true;
    } else {
      console.error('Failed to auto-update quotation:', result.error);
    }
  } catch (err) {
    console.error('Error auto-updating quotation:', err);
  }
}
