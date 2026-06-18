/**
 * auth.js — Firebase Client-Side Authentication Engine
 * Studio7architects Quotation Platform
 *
 * Handles:
 *   - Firebase SDK initialisation (config fetched from server /api/config)
 *   - Email/Password Sign-In & Registration
 *   - Google OAuth Popup Sign-In
 *   - Admin vs Client redirect logic (via /api/auth/verify)
 *   - Password Reset
 *   - Shared UI helpers (loading overlay, error banner)
 */

// ─── Firebase SDK (CDN compat) loaded lazily ─────────────────────────────────
// We dynamically inject Firebase SDKs to avoid hardcoding version numbers.

let _firebaseApp    = null;
let _auth           = null;
let _firebaseConfig = null;

/** Bootstrap: fetch config from Express server then initialise Firebase. */
async function initFirebase() {
  if (_auth) return _auth; // already initialised

  // 1. Fetch safe web config from Express backend
  const res = await fetch('/api/config');
  _firebaseConfig = await res.json();

  // Validate that we got a valid config
  if (!_firebaseConfig || !_firebaseConfig.apiKey) {
    console.error('Firebase configuration fetched from server is empty:', _firebaseConfig);
    throw new Error('Firebase configuration is missing. Please ensure you have configured the Firebase environment variables in your Render Service Dashboard (under the Environment tab).');
  }

  // 2. Dynamically load Firebase compat SDKs
  await loadScript('https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js');
  await loadScript('https://www.gstatic.com/firebasejs/10.12.2/firebase-auth-compat.js');

  // 3. Initialise app
  if (!firebase.apps.length) {
    _firebaseApp = firebase.initializeApp(_firebaseConfig);
  } else {
    _firebaseApp = firebase.app();
  }

  _auth = firebase.auth();

  // Persist session based on "Remember Me" checkbox (login page only)
  const rememberMe = document.getElementById('rememberMe');
  if (rememberMe && rememberMe.checked) {
    await _auth.setPersistence(firebase.auth.Auth.Persistence.LOCAL);
  } else if (rememberMe && !rememberMe.checked) {
    await _auth.setPersistence(firebase.auth.Auth.Persistence.SESSION);
  }

  return _auth;
}

/** Helper: load external script tags dynamically and wait for load. */
function loadScript(src) {
  return new Promise((resolve, reject) => {
    if (document.querySelector(`script[src="${src}"]`)) { resolve(); return; }
    const s = document.createElement('script');
    s.src = src; s.onload = resolve; s.onerror = reject;
    document.head.appendChild(s);
  });
}

// ─── Core Auth Flows ─────────────────────────────────────────────────────────

/**
 * Email + Password Sign-In (called by login form onsubmit)
 */
async function signInWithEmail(event) {
  event.preventDefault();
  clearError();

  const email    = document.getElementById('loginEmail').value.trim();
  const password = document.getElementById('loginPassword').value;

  if (!email || !password) {
    showError('Please enter both your email and password.');
    return;
  }

  showLoading('Signing in...');
  setButtonLoading('loginBtn', true);

  try {
    const auth = await initFirebase();
    const credential = await auth.signInWithEmailAndPassword(email, password);
    await handlePostAuth(credential.user);
  } catch (err) {
    console.error('Sign-in error:', err);
    hideLoading();
    setButtonLoading('loginBtn', false);
    showError(err.code ? mapFirebaseError(err.code) : (err.message || 'An unexpected error occurred. Please try again.'));
  }
}

/**
 * Email + Password Registration (called by register form onsubmit)
 */
async function registerWithEmail(event) {
  event.preventDefault();
  clearError();

  const fullName        = document.getElementById('regFullName').value.trim();
  const email           = document.getElementById('regEmail').value.trim();
  const password        = document.getElementById('regPassword').value;
  const confirmPassword = document.getElementById('regConfirmPassword').value;

  // Client-side validation
  if (!fullName) { showError('Please enter your full name.'); return; }
  if (!email)    { showError('Please enter a valid email address.'); return; }
  if (password.length < 8) { showError('Password must be at least 8 characters long.'); return; }
  if (password !== confirmPassword) { showError('Passwords do not match. Please re-enter.'); return; }

  showLoading('Creating your account...');
  setButtonLoading('registerBtn', true);

  try {
    const auth = await initFirebase();
    const credential = await auth.createUserWithEmailAndPassword(email, password);

    // Set the user's display name immediately
    await credential.user.updateProfile({ displayName: fullName });

    await handlePostAuth(credential.user);
  } catch (err) {
    console.error('Registration error:', err);
    hideLoading();
    setButtonLoading('registerBtn', false);
    showError(err.code ? mapFirebaseError(err.code) : (err.message || 'An unexpected error occurred. Please try again.'));
  }
}

/**
 * Google OAuth Sign-In via Popup (used on both login & register pages)
 */
async function signInWithGoogle() {
  clearError();
  showLoading('Connecting with Google...');

  try {
    const auth     = await initFirebase();
    const provider = new firebase.auth.GoogleAuthProvider();
    provider.addScope('email');
    provider.addScope('profile');

    const credential = await auth.signInWithPopup(provider);
    await handlePostAuth(credential.user);
  } catch (err) {
    console.error('Google Sign-in error:', err);
    hideLoading();
    if (err.code === 'auth/popup-closed-by-user') {
      showError('Google sign-in was cancelled. Please try again.');
    } else {
      showError(err.code ? mapFirebaseError(err.code) : (err.message || 'An unexpected error occurred. Please try again.'));
    }
  }
}

/**
 * Send password reset email
 */
async function sendPasswordReset(email) {
  const auth = await initFirebase();
  await auth.sendPasswordResetEmail(email);
}

// ─── Post-Auth Redirect Logic ─────────────────────────────────────────────────

/**
 * After a successful sign-in or registration:
 *  1. Get the Firebase ID token
 *  2. POST it to /api/auth/verify (server validates & checks admin list)
 *  3. Redirect: admins → /admin, clients → /
 */
async function handlePostAuth(user) {
  try {
    const idToken = await user.getIdToken(true); // force refresh
    const activeRole = typeof selectedRole !== 'undefined' ? selectedRole : 'user';
    const isRegisterPage = !!document.getElementById('registerForm');
    const registerAsAdmin = (activeRole === 'admin' && isRegisterPage);

    const res = await fetch('/api/auth/verify', {
      method:  'POST',
      headers: { 'Content-Type': 'application/json' },
      body:    JSON.stringify({ idToken, registerAsAdmin }),
    });

    const data = await res.json();

    if (data.success) {
      const activeRole = typeof selectedRole !== 'undefined' ? selectedRole : 'user';
      if (activeRole === 'admin') {
        if (data.isAdmin) {
          sessionStorage.setItem('adminToken', idToken);
          setTimeout(() => {
            window.location.href = '/admin';
          }, 400);
        } else {
          // Not authorized as admin: sign out and show error
          const auth = await initFirebase();
          await auth.signOut();
          sessionStorage.removeItem('adminToken');
          hideLoading();
          setButtonLoading('loginBtn', false);
          setButtonLoading('registerBtn', false);
          showError('Access denied. Your account does not have administrator privileges.');
        }
      } else {
        // User role
        sessionStorage.removeItem('adminToken');
        setTimeout(() => {
          window.location.href = '/';
        }, 400);
      }
    } else {
      hideLoading();
      setButtonLoading('loginBtn', false);
      setButtonLoading('registerBtn', false);
      showError('Session verification failed. Please try again.');
    }
  } catch (err) {
    console.error('handlePostAuth error:', err);
    hideLoading();
    setButtonLoading('loginBtn', false);
    setButtonLoading('registerBtn', false);
    showError(err.message || 'An unexpected error occurred. Please try again.');
  }
}

// ─── UI Helper Functions ──────────────────────────────────────────────────────

function showLoading(text = 'Please wait...') {
  const overlay = document.getElementById('loadingOverlay');
  const txt     = document.getElementById('loadingText');
  if (overlay) { overlay.classList.remove('hidden'); }
  if (txt)     { txt.textContent = text; }
}

function hideLoading() {
  const overlay = document.getElementById('loadingOverlay');
  if (overlay) overlay.classList.add('hidden');
}

function showError(message) {
  const banner = document.getElementById('errorBanner');
  if (banner) {
    banner.textContent = message;
    banner.classList.add('show');
    // Scroll banner into view
    banner.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }
}

function showSuccess(message) {
  const banner = document.getElementById('errorBanner');
  if (banner) {
    banner.textContent = message;
    banner.style.background = '#F0FDF4';
    banner.style.borderColor = '#86EFAC';
    banner.style.color = '#16A34A';
    banner.classList.add('show');
  }
}

function clearError() {
  const banner = document.getElementById('errorBanner');
  if (banner) {
    banner.classList.remove('show');
    // Reset colors to error state defaults for next time
    banner.style.background = '';
    banner.style.borderColor = '';
    banner.style.color = '';
  }
}

function setButtonLoading(btnId, loading) {
  const btn = document.getElementById(btnId);
  if (!btn) return;
  btn.disabled = loading;
  if (loading) {
    btn._originalText = btn.innerHTML;
    btn.innerHTML = `
      <svg class="animate-spin w-4 h-4 inline-block mr-2" fill="none" viewBox="0 0 24 24">
        <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
        <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"></path>
      </svg>
      Please wait...
    `;
  } else if (btn._originalText) {
    btn.innerHTML = btn._originalText;
  }
}

/**
 * Toggle password field visibility (eye icon)
 */
function togglePasswordVisibility(inputId, btn) {
  const input = document.getElementById(inputId);
  if (!input) return;
  const isHidden = input.type === 'password';
  input.type = isHidden ? 'text' : 'password';
  btn.innerHTML = isHidden
    ? `<svg xmlns="http://www.w3.org/2000/svg" class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
        <path stroke-linecap="round" stroke-linejoin="round" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.542-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.542 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21"/>
      </svg>`
    : `<svg xmlns="http://www.w3.org/2000/svg" class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
        <path stroke-linecap="round" stroke-linejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/>
        <path stroke-linecap="round" stroke-linejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"/>
      </svg>`;
}

/**
 * Map Firebase error codes to user-friendly messages
 */
function mapFirebaseError(code) {
  const messages = {
    'auth/user-not-found':           'No account found with this email address.',
    'auth/wrong-password':           'Incorrect password. Please try again.',
    'auth/invalid-email':            'Please enter a valid email address.',
    'auth/email-already-in-use':     'An account with this email already exists. Try signing in.',
    'auth/weak-password':            'Password is too weak. Please use at least 8 characters.',
    'auth/too-many-requests':        'Too many failed attempts. Please try again later.',
    'auth/network-request-failed':   'Network error. Please check your internet connection.',
    'auth/popup-blocked':            'Popup was blocked by your browser. Please allow popups for this site.',
    'auth/account-exists-with-different-credential':
                                     'An account already exists with a different sign-in method.',
    'auth/invalid-credential':       'Invalid credentials. Please check your email and password.',
    'auth/user-disabled':            'This account has been disabled. Please contact support.',
  };
  return messages[code] || 'An unexpected error occurred. Please try again.';
}
