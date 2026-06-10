const express = require('express');
const router  = express.Router();
const authController = require('../controllers/authController');

// ── View Routes ──────────────────────────────────────────────────────────────
router.get('/login',       authController.getLogin);
router.get('/register',    authController.getRegister);

// ── API Routes ───────────────────────────────────────────────────────────────
// Public: returns Firebase web-app config (safe — these keys are meant for clients)
router.get('/api/config', authController.getFirebaseConfig);

// Server-side token verification → returns isAdmin + redirectTo
router.post('/api/auth/verify', authController.verifyToken);

module.exports = router;
