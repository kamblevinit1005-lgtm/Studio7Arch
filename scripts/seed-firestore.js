/**
 * seed-firestore.js — Seeds Firestore with default rooms, products, and firm settings
 * Run: node scripts/seed-firestore.js
 */

require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const admin = require('firebase-admin');

// Initialize Firebase Admin
const privateKey = process.env.FIREBASE_PRIVATE_KEY
  ? process.env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, '\n')
  : undefined;

admin.initializeApp({
  credential: admin.credential.cert({
    projectId:   process.env.FIREBASE_PROJECT_ID,
    clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
    privateKey,
  }),
});

const db = admin.firestore();
const { FieldValue } = require('firebase-admin/firestore');

const ROOMS = [
  { name: 'Living Room',     icon: '🛋️', order: 1, isDefault: true  },
  { name: 'Master Bedroom',  icon: '🛏️', order: 2, isDefault: true  },
  { name: 'Kids Bedroom',    icon: '🎮', order: 3, isDefault: false },
  { name: 'Kitchen',         icon: '🍳', order: 4, isDefault: true  },
  { name: 'Master Bathroom', icon: '🚿', order: 5, isDefault: false },
  { name: 'Dining Area',     icon: '🍽️', order: 6, isDefault: false },
  { name: 'Home Office',     icon: '💼', order: 7, isDefault: false },
  { name: 'Balcony',         icon: '🌿', order: 8, isDefault: false },
];

const PRODUCTS = [
  {
    name: 'False Ceiling',
    icon: '🏛️',
    category: 'ceiling',
    unit: 'sqft',
    order: 1,
    isActive: true,
    note: 'Quote includes POP/gypsum board material + labour. Light points excluded.',
    materials: [
      { id: 'm1', label: 'Gypsum Board',    icon: '⬜', price: 85,  unit: 'sqft' },
      { id: 'm2', label: 'POP Punning',     icon: '🟤', price: 65,  unit: 'sqft' },
      { id: 'm3', label: 'Armstrong Grid',  icon: '🔲', price: 110, unit: 'sqft' },
      { id: 'm4', label: 'Wooden Baffle',   icon: '🟫', price: 195, unit: 'sqft' },
    ],
    features: [
      { id: 'f1', label: 'Cove Lighting Channel', price: 120, unit: 'rft', optional: true },
      { id: 'f2', label: 'Down-light Cut-outs',   price: 80,  unit: 'nos', optional: true },
    ],
  },
  {
    name: 'Wallpaper / Wall Art',
    icon: '🖼️',
    category: 'wall',
    unit: 'sqft',
    order: 2,
    isActive: true,
    note: 'Includes wallpaper material + professional installation.',
    materials: [
      { id: 'm1', label: 'Non-woven Printed', icon: '🎨', price: 55,  unit: 'sqft' },
      { id: 'm2', label: 'Vinyl Embossed',    icon: '🪨', price: 75,  unit: 'sqft' },
      { id: 'm3', label: 'Fabric Textured',   icon: '🧵', price: 120, unit: 'sqft' },
      { id: 'm4', label: 'Murals (Custom)',   icon: '🖌️', price: 200, unit: 'sqft' },
    ],
    features: [
      { id: 'f1', label: 'Wall Primer Coat', price: 18, unit: 'sqft', optional: true },
    ],
  },
  {
    name: 'TV Unit',
    icon: '📺',
    category: 'furniture',
    unit: 'sqft',
    order: 3,
    isActive: true,
    note: 'Modular TV unit with configurable sections. TV & electronics excluded.',
    subComponents: [
      {
        key: 'carcass', label: 'Carcass (Body)',
        materials: [
          { id: 'm1', label: 'BWR Plywood 18mm',  icon: '🪵', price: 95,  unit: 'sqft' },
          { id: 'm2', label: 'MDF 18mm',           icon: '🟫', price: 75,  unit: 'sqft' },
          { id: 'm3', label: 'HDHMR Board',        icon: '📋', price: 110, unit: 'sqft' },
        ],
      },
      {
        key: 'shutters', label: 'Shutters (Finish)',
        materials: [
          { id: 'm1', label: 'Acrylic High-Gloss', icon: '✨', price: 850, unit: 'sqft' },
          { id: 'm2', label: 'PU Lacquer Matt',    icon: '🎨', price: 700, unit: 'sqft' },
          { id: 'm3', label: 'Veneer Natural',     icon: '🪵', price: 650, unit: 'sqft' },
          { id: 'm4', label: 'Laminate',           icon: '🟧', price: 250, unit: 'sqft' },
        ],
      },
      {
        key: 'hardware', label: 'Hardware & Fittings',
        materials: [
          { id: 'm1', label: 'Hettich Economy', icon: '🔩', price: 12000, unit: 'set' },
          { id: 'm2', label: 'Hettich Premium', icon: '⚙️', price: 18000, unit: 'set' },
          { id: 'm3', label: 'Grass / Blum',    icon: '🏆', price: 25000, unit: 'set' },
        ],
      },
      {
        key: 'back',  label: 'Back Panel',
        materials: [
          { id: 'm1', label: 'PVC Marble Sheet',  icon: '🪨', price: 45, unit: 'sqft' },
          { id: 'm2', label: 'Fluted Panel',      icon: '📏', price: 95, unit: 'sqft' },
          { id: 'm3', label: 'Veneer Finish',     icon: '🪵', price: 75, unit: 'sqft' },
          { id: 'm4', label: 'LED Backlit Glass', icon: '💡', price: 180, unit: 'sqft' },
        ],
      },
    ],
    materials: [], features: [],
  },
  {
    name: 'Sofa',
    icon: '🛋️',
    category: 'furniture',
    unit: 'set',
    order: 4,
    isActive: true,
    configurations: [
      { id: '2s', label: '2 Seater', multiplier: 1 },
      { id: '3s', label: '3 Seater', multiplier: 1.5 },
      { id: 'ls', label: 'L-Shape',  multiplier: 2 },
      { id: 'sx', label: 'Sectional',multiplier: 2.5 },
    ],
    materials: [
      { id: 'm1', label: 'Fabric (Economy)',  icon: '🧶', price: 28000, unit: 'set' },
      { id: 'm2', label: 'Fabric (Premium)',  icon: '🎀', price: 45000, unit: 'set' },
      { id: 'm3', label: 'Leatherette',       icon: '🟤', price: 55000, unit: 'set' },
      { id: 'm4', label: 'Full Leather',      icon: '🏆', price: 85000, unit: 'set' },
    ],
    features: [],
  },
  {
    name: 'Electrical Points',
    icon: '⚡',
    category: 'electrical',
    unit: 'point',
    order: 5,
    isActive: true,
    note: 'Per-point wiring + conduit. Switchboards, switches, and light fixtures excluded.',
    materials: [
      { id: 'm1', label: 'Polycab + Modi PVC',    icon: '🔌', price: 850,  unit: 'point' },
      { id: 'm2', label: 'Polycab + Finolex CPVC', icon: '⚡', price: 1100, unit: 'point' },
    ],
    features: [
      { id: 'f1', label: 'AC Heavy-Duty Point (16A)',  price: 2200, unit: 'nos', optional: true },
      { id: 'f2', label: 'DB Board (8-way)',            price: 4500, unit: 'nos', optional: true },
      { id: 'f3', label: 'DB Board (16-way)',           price: 7500, unit: 'nos', optional: true },
      { id: 'f4', label: 'Earthing (Individual)',       price: 1800, unit: 'nos', optional: true },
    ],
  },
  {
    name: 'Flooring',
    icon: '🪨',
    category: 'flooring',
    unit: 'sqft',
    order: 6,
    isActive: true,
    note: 'Rate includes material + installation. Dismantling/disposal of old flooring extra.',
    materials: [
      { id: 'm1', label: 'Vitrified Tiles (Economy)', icon: '⬜', price: 85,  unit: 'sqft' },
      { id: 'm2', label: 'Vitrified Tiles (Premium)', icon: '🔲', price: 145, unit: 'sqft' },
      { id: 'm3', label: 'Wooden Laminate',           icon: '🪵', price: 95,  unit: 'sqft' },
      { id: 'm4', label: 'Engineered Wood',           icon: '🏡', price: 175, unit: 'sqft' },
      { id: 'm5', label: 'Italian Marble',            icon: '🏛️', price: 380, unit: 'sqft' },
    ],
    features: [],
  },
  {
    name: 'Curtains & Blinds',
    icon: '🪟',
    category: 'wall',
    unit: 'window',
    order: 7,
    isActive: true,
    materials: [
      { id: 'm1', label: 'Sheer Fabric (Eyelet)', icon: '🌬️', price: 2800, unit: 'window' },
      { id: 'm2', label: 'Blackout Curtain',      icon: '🌑', price: 3800, unit: 'window' },
      { id: 'm3', label: 'Roller Blind',          icon: '📜', price: 2400, unit: 'window' },
      { id: 'm4', label: 'Wooden Venetian',       icon: '🪵', price: 5500, unit: 'window' },
      { id: 'm5', label: 'Motorised Blind',       icon: '🤖', price: 8500, unit: 'window' },
    ],
    features: [
      { id: 'f1', label: 'Curtain Rod (SS)',  price: 600, unit: 'window', optional: true },
      { id: 'f2', label: 'Curtain Track',     price: 450, unit: 'window', optional: true },
    ],
  },
  {
    name: 'Wardrobe',
    icon: '🪞',
    category: 'furniture',
    unit: 'sqft',
    order: 8,
    isActive: true,
    materials: [
      { id: 'm1', label: 'Laminate Finish',       icon: '🟧', price: 950,  unit: 'sqft' },
      { id: 'm2', label: 'PU Matt Finish',        icon: '🎨', price: 1400, unit: 'sqft' },
      { id: 'm3', label: 'Acrylic High-Gloss',    icon: '✨', price: 1800, unit: 'sqft' },
      { id: 'm4', label: 'Veneer Natural',        icon: '🪵', price: 1600, unit: 'sqft' },
    ],
    features: [
      { id: 'f1', label: 'Hettich Channel (Pair)', price: 1800, unit: 'nos', optional: true },
      { id: 'f2', label: 'Full-height Mirror',     price: 4500, unit: 'nos', optional: true },
      { id: 'f3', label: 'Soft-close Hinges',      price: 320,  unit: 'nos', optional: true },
      { id: 'f4', label: 'LED Strip Lighting',     price: 1200, unit: 'rft', optional: true },
    ],
  },
  {
    name: 'Modular Kitchen',
    icon: '🍳',
    category: 'kitchen',
    unit: 'rft',
    order: 9,
    isActive: true,
    note: 'Rate per running foot. Appliances, sink, and plumbing excluded.',
    materials: [
      { id: 'm1', label: 'Laminate Economy',   icon: '🟧', price: 1800, unit: 'rft' },
      { id: 'm2', label: 'Acrylic Finish',     icon: '✨', price: 2800, unit: 'rft' },
      { id: 'm3', label: 'PU Finish',          icon: '🎨', price: 3500, unit: 'rft' },
      { id: 'm4', label: 'Aluminium Frame',    icon: '⚙️', price: 4500, unit: 'rft' },
    ],
    features: [
      { id: 'f1', label: 'Granite Countertop (per rft)', price: 650,  unit: 'rft', optional: true },
      { id: 'f2', label: 'Quartz Countertop (per rft)',  price: 1200, unit: 'rft', optional: true },
      { id: 'f3', label: 'Backsplash Tiles',             price: 85,   unit: 'sqft',optional: true },
      { id: 'f4', label: 'Tandem Drawer Set',            price: 3200, unit: 'nos', optional: true },
    ],
  },
  {
    name: 'Wall Panelling',
    icon: '🧱',
    category: 'wall',
    unit: 'sqft',
    order: 10,
    isActive: true,
    materials: [
      { id: 'm1', label: 'Fluted Wooden Panel',  icon: '📏', price: 280, unit: 'sqft' },
      { id: 'm2', label: 'PVC Marble Panel',     icon: '🪨', price: 120, unit: 'sqft' },
      { id: 'm3', label: 'Wainscoting (MDF)',    icon: '🖼️', price: 380, unit: 'sqft' },
      { id: 'm4', label: 'Stone Cladding',       icon: '🧱', price: 450, unit: 'sqft' },
    ],
    features: [],
  },
  {
    name: 'Bathroom Vanity',
    icon: '🚿',
    category: 'bathroom',
    unit: 'nos',
    order: 11,
    isActive: true,
    materials: [
      { id: 'm1', label: 'PVC Carcass + Ceramic', icon: '🚿', price: 18000, unit: 'nos' },
      { id: 'm2', label: 'PU + Quartz Counter',   icon: '✨', price: 32000, unit: 'nos' },
      { id: 'm3', label: 'Solid Wood + Marble',   icon: '🪵', price: 55000, unit: 'nos' },
    ],
    features: [
      { id: 'f1', label: 'Mirror with LED Backlight', price: 8500, unit: 'nos', optional: true },
      { id: 'f2', label: 'Under-sink Cabinet',        price: 4500, unit: 'nos', optional: true },
    ],
  },
  {
    name: 'Lighting Package',
    icon: '💡',
    category: 'electrical',
    unit: 'nos',
    order: 12,
    isActive: true,
    note: 'Supply & installation of light fittings. Wiring & conduit included.',
    materials: [
      { id: 'm1', label: 'Economy LED (₹350–600/pc)',  icon: '💡', price: 500,  unit: 'nos' },
      { id: 'm2', label: 'Mid-range (₹800–1500/pc)',   icon: '🔆', price: 1200, unit: 'nos' },
      { id: 'm3', label: 'Designer (₹2000–5000/pc)',   icon: '✨', price: 3500, unit: 'nos' },
      { id: 'm4', label: 'Chandelier (₹8000+ each)',   icon: '🏮', price: 12000, unit: 'nos' },
    ],
    features: [],
  },
];

const FIRM_SETTINGS = {
  firmName:   'Studio 7 Architects',
  tagline:    'Designing Spaces. Inspiring Lives.',
  address:    '204, Pinnacle Tower, SG Highway, Ahmedabad — 380054',
  phone:      '+91 79 4000 1234',
  email:      'info@studio7architects.com',
  gstNumber:  '24AABCS1429B1Z1',
  gstRate:    18,
  validityDays: 30,
  logoUrl:    '',
  termsAndConditions: [
    'Prices are inclusive of material & labour unless stated otherwise.',
    'Any civil, structural, or plumbing work is excluded from this quotation.',
    'A 40% advance payment is required to confirm the project.',
    'Project timeline commences 7 days after advance payment receipt.',
    'All prices are subject to GST as applicable.',
    'Warranty is as per the individual product manufacturer\'s terms.',
    'Changes to agreed scope post-confirmation may alter the final pricing.',
    'This quotation is valid for 30 days from the date of issue.',
  ],
};

async function seed() {
  console.log('\n🌱 Seeding Firestore...\n');

  console.log('📦 Seeding rooms...');
  const roomBatch = db.batch();
  for (const room of ROOMS) {
    const ref = db.collection('rooms').doc();
    roomBatch.set(ref, { ...room, createdAt: FieldValue.serverTimestamp() });
  }
  await roomBatch.commit();
  console.log(`   ✅ ${ROOMS.length} rooms seeded`);

  console.log('📦 Seeding products...');
  const prodBatch = db.batch();
  for (const product of PRODUCTS) {
    const ref = db.collection('catalog').doc();
    prodBatch.set(ref, {
      ...product,
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    });
  }
  await prodBatch.commit();
  console.log(`   ✅ ${PRODUCTS.length} products seeded`);

  console.log('⚙️  Seeding firm settings...');
  await db.collection('settings').doc('firm').set({
    ...FIRM_SETTINGS,
    updatedAt: FieldValue.serverTimestamp(),
  });
  console.log('   ✅ Firm settings seeded');

  const adminEmails = (process.env.ALLOWED_ADMIN_EMAILS || '')
    .split(',').map(e => e.trim()).filter(Boolean);
  if (adminEmails.length) {
    await db.collection('settings').doc('admins').set({ emails: adminEmails });
    console.log(`   ✅ Admin emails seeded: ${adminEmails.join(', ')}`);
  }

  console.log('\n🎉 Firestore seeded successfully!\n');
  process.exit(0);
}

seed().catch(err => {
  console.error('❌ Seeding failed:', err);
  process.exit(1);
});
