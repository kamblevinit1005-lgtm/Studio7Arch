const express = require('express');
const path = require('path');
require('dotenv').config();

const { db, isMock } = require('./firebase');
const { seedIfNeeded } = require('./scripts/mock-seeder');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware for JSON and Urlencoded data (with larger limit for base64 uploads)
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ limit: '10mb', extended: true }));

// Serve static assets from public folder
app.use(express.static(path.join(__dirname, 'public')));

// Mount MVC Routes
const authRoutes   = require('./routes/authRoutes');
const clientRoutes = require('./routes/clientRoutes');
const adminRoutes  = require('./routes/adminRoutes');

app.use(authRoutes);
app.use(clientRoutes);
app.use(adminRoutes);

// Fallback error handler
app.use((err, req, res, next) => {
  console.error('Unhandled server error:', err);
  res.status(500).json({ success: false, error: 'Internal Server Error' });
});

// Seed data and start server
async function startServer() {
  console.log('Checking database state...');
  await seedIfNeeded(db);

  app.listen(PORT, () => {
    console.log(`===================================================`);
    console.log(`Studio7architects Quotation System running locally!`);
    console.log(`Mode: ${isMock ? 'IN-MEMORY MOCK' : 'PRODUCTION FIREBASE'}`);
    console.log(`Client Configurator: http://localhost:${PORT}`);
    console.log(`Admin Dashboard:     http://localhost:${PORT}/admin`);
    console.log(`===================================================`);
  });
}

startServer();
