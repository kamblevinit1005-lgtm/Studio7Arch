
const path = require('path');
const admin = require('firebase-admin');
const { db } = require('../firebase');

// Serve Login Page (Client)
exports.getLogin = (req, res) => {
  res.sendFile(path.join(__dirname, '../views/auth/login.html'));
};

// Serve Register Page (Client)
exports.getRegister = (req, res) => {
  res.sendFile(path.join(__dirname, '../views/auth/register.html'));
};


/**
 * GET /api/config
 * Returns the Firebase web-app configuration (public/safe to expose).
 * The client-side auth.js uses this to initialise the Firebase client SDK.
 */
exports.getFirebaseConfig = (req, res) => {
  res.json({
    apiKey:            process.env.FIREBASE_API_KEY,
    authDomain:        process.env.FIREBASE_AUTH_DOMAIN,
    databaseURL:       process.env.FIREBASE_DATABASE_URL,
    projectId:         process.env.FIREBASE_PROJECT_ID,
    storageBucket:     process.env.FIREBASE_STORAGE_BUCKET,
    messagingSenderId: process.env.FIREBASE_MESSAGING_SENDER_ID,
    appId:             process.env.FIREBASE_APP_ID,
  });
};

/**
 * POST /api/auth/verify
 * Accepts a Firebase ID token from the client, verifies it server-side,
 * and returns the admin status based on ALLOWED_ADMIN_EMAILS list.
 */
exports.verifyToken = async (req, res) => {
  const { idToken, registerAsAdmin } = req.body;
  if (!idToken) {
    return res.status(400).json({ success: false, error: 'No ID token provided.' });
  }

  try {
    const decoded = await admin.auth().verifyIdToken(idToken);
    const email = decoded.email || '';

    // Check admin list in Firestore / Mock DB
    let isAdmin = false;
    try {
      const adminDoc = await db.collection('settings').doc('admins').get();
      let emails = [];
      if (adminDoc.exists) {
        emails = adminDoc.data().emails || [];
      }
      
      const emailLower = email.toLowerCase();
      const emailsLower = emails.map(e => e.toLowerCase());

      if (registerAsAdmin) {
        if (!emailsLower.includes(emailLower)) {
          emails.push(email);
          await db.collection('settings').doc('admins').set({ emails }, { merge: true });
        }
        isAdmin = true;
      } else {
        isAdmin = emailsLower.includes(emailLower);
      }
    } catch (dbErr) {
      console.error('Database check failed in verifyToken:', dbErr.message);
      // Graceful fallback for mock mode
      if (registerAsAdmin) {
        isAdmin = true;
      } else {
        isAdmin = false;
      }
    }

    return res.json({
      success: true,
      uid: decoded.uid,
      email,
      isAdmin,
      redirectTo: isAdmin ? '/admin' : '/',
    });
  } catch (err) {
    console.error('Token verification failed:', err.message);
    return res.status(401).json({ success: false, error: 'Invalid or expired token.' });
  }
};
