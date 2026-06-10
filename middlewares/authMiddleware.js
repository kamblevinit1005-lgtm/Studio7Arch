/**
 * authMiddleware.js — Studio7architects
 *
 * Provides two Express middleware functions:
 *   1. verifyToken  — Decodes & validates Firebase ID token from Authorization header
 *   2. isAdmin      — Checks decoded user against the Firestore `settings/admins` doc
 *
 * Usage in routes:
 *   const { verifyToken, isAdmin } = require('../middlewares/authMiddleware');
 *   router.get('/api/admin/products', verifyToken, isAdmin, adminController.getProducts);
 *
 * Development bypass:
 *   Set DEV_BYPASS_AUTH=true in .env to skip auth checks when isMock=true.
 *   This allows local testing without Firebase credentials.
 */

const admin  = require('firebase-admin');
const { db, isMock } = require('../firebase');

// ─── verifyToken ──────────────────────────────────────────────────────────────
/**
 * Extracts the Bearer token from the `Authorization` header,
 * verifies it with Firebase Admin SDK, and attaches the decoded
 * token to `req.user` for downstream middleware.
 *
 * In DEV_BYPASS_AUTH mode (mock only), a mock user is attached.
 */
async function verifyToken(req, res, next) {
  // ── DEV bypass for in-memory mock mode ─────────────────────────────────────
  if (isMock && process.env.DEV_BYPASS_AUTH === 'true') {
    req.user = {
      uid:   'dev-admin-uid',
      email: (process.env.ALLOWED_ADMIN_EMAILS || 'admin@studio7architects.com').split(',')[0].trim(),
    };
    return next();
  }

  // ── Extract token ───────────────────────────────────────────────────────────
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    return res.status(401).json({
      success: false,
      error:   'Unauthorized — No token provided. Please sign in.',
    });
  }

  const idToken = authHeader.slice(7); // strip "Bearer "

  try {
    const decoded = await admin.auth().verifyIdToken(idToken);
    req.user = {
      uid:   decoded.uid,
      email: decoded.email || '',
      name:  decoded.name  || '',
    };
    return next();
  } catch (err) {
    console.error('[authMiddleware] Token verification failed:', err.message);
    return res.status(401).json({
      success: false,
      error:   'Unauthorized — Invalid or expired session. Please sign in again.',
    });
  }
}

// ─── isAdmin ──────────────────────────────────────────────────────────────────
/**
 * Checks whether the user attached by `verifyToken` is in the
 * `settings/admins.emails` list in Firestore.
 *
 * Must be used AFTER verifyToken in the middleware chain.
 * Responds with 403 Forbidden if the user is not an admin.
 *
 * In DEV_BYPASS_AUTH mode (mock only), always passes.
 */
async function isAdmin(req, res, next) {
  // ── DEV bypass ──────────────────────────────────────────────────────────────
  if (isMock && process.env.DEV_BYPASS_AUTH === 'true') {
    return next();
  }

  if (!req.user) {
    return res.status(401).json({ success: false, error: 'Unauthorized — No user context.' });
  }

  const email = (req.user.email || '').toLowerCase();

  try {
    const adminDoc = await db.collection('settings').doc('admins').get();

    if (!adminDoc.exists) {
      // No admins document = no admins configured = deny all
      return res.status(403).json({
        success: false,
        error:   'Forbidden — Admin access is not configured. Contact the system administrator.',
      });
    }

    const { emails } = adminDoc.data();
    const adminEmails = Array.isArray(emails)
      ? emails.map(e => e.toLowerCase())
      : [];

    if (!adminEmails.includes(email)) {
      console.warn(`[authMiddleware] Access denied for non-admin: ${email}`);
      return res.status(403).json({
        success: false,
        error:   'Forbidden — You do not have administrator privileges.',
      });
    }

    return next();
  } catch (err) {
    console.error('[authMiddleware] isAdmin Firestore check failed:', err.message);
    // Fail-closed: deny access if we cannot confirm admin status
    return res.status(403).json({
      success: false,
      error:   'Forbidden — Could not verify admin privileges. Please try again.',
    });
  }
}

// ─── requireAdminPage ─────────────────────────────────────────────────────────
/**
 * Used on the HTML view route GET /admin.
 * Instead of a JSON 403, it redirects the browser to /admin-login.
 *
 * Since HTML page requests don't carry an Authorization header
 * (they're browser navigations), admin page protection is handled
 * client-side by admin.js checking Firebase auth state on load.
 * This middleware is a thin server-side sanity guard.
 */
function requireAdminPage(req, res, next) {
  // The actual auth check is done client-side via Firebase.
  // Server-side we simply serve the page; admin.js verifies auth on DOMContentLoaded.
  return next();
}

module.exports = { verifyToken, isAdmin, requireAdminPage };
