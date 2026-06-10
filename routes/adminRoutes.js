const express = require('express');
const router  = express.Router();
const adminController   = require('../controllers/adminController');
const { verifyToken, isAdmin, requireAdminPage } = require('../middlewares/authMiddleware');

// ── View Route ───────────────────────────────────────────────────────────────
// Admin dashboard HTML page — served to browser navigations.
// Auth is validated client-side by admin.js on DOMContentLoaded.
router.get('/admin', requireAdminPage, adminController.getDashboard);

// ── API Routes — ALL protected by verifyToken + isAdmin ─────────────────────
// If token is missing/invalid → 401. If not admin → 403.

// Products catalog
router.get(   '/api/admin/products',     verifyToken, isAdmin, adminController.getProducts);
router.post(  '/api/admin/products',     verifyToken, isAdmin, adminController.createProduct);
router.put(   '/api/admin/products/:id', verifyToken, isAdmin, adminController.updateProduct);
router.delete('/api/admin/products/:id', verifyToken, isAdmin, adminController.deleteProduct);

// Rooms management
router.get( '/api/admin/rooms', verifyToken, isAdmin, adminController.getRooms);
router.post('/api/admin/rooms', verifyToken, isAdmin, adminController.createRoom);

// Client quotations viewer
router.get('/api/admin/quotations', verifyToken, isAdmin, adminController.getQuotations);

// Image uploads
router.post('/api/admin/upload', verifyToken, isAdmin, adminController.uploadImage);

// Firm settings
router.get('/api/admin/settings', verifyToken, isAdmin, adminController.getSettings);
router.put('/api/admin/settings', verifyToken, isAdmin, adminController.updateSettings);

module.exports = router;
