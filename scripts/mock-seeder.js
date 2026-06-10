/**
 * mock-seeder.js
 * Auto-seeds the in-memory mock database on startup.
 * All icon fields use svgId string keys (ZERO emojis) — aligned with seed-firestore.js.
 */

const ROOMS = [
  { id: 'living-room',     name: 'Living Room',     svgId: 'sofa',      order: 1, isDefault: true  },
  { id: 'master-bedroom',  name: 'Master Bedroom',  svgId: 'bed',       order: 2, isDefault: true  },
  { id: 'kids-bedroom',    name: 'Kids Bedroom',    svgId: 'game',      order: 3, isDefault: false },
  { id: 'kitchen',         name: 'Kitchen',         svgId: 'kitchen',   order: 4, isDefault: true  },
  { id: 'master-bathroom', name: 'Master Bathroom', svgId: 'bath',      order: 5, isDefault: false },
  { id: 'dining-area',     name: 'Dining Area',     svgId: 'dining',    order: 6, isDefault: false },
  { id: 'home-office',     name: 'Home Office',     svgId: 'briefcase', order: 7, isDefault: false },
  { id: 'balcony',         name: 'Balcony',         svgId: 'leaf',      order: 8, isDefault: false },
];

const PRODUCTS = [
  {
    id: 'false-ceiling',
    roomId: 'living-room',
    name: 'False Ceiling',
    svgId: 'ceiling',
    category: 'ceiling',
    unit: 'sqft',
    order: 1,
    isActive: true,
    note: 'Quote includes POP/gypsum board material + labour. Light points excluded.',
    materials: [
      { id: 'm1', label: 'Gypsum Board',   svgId: 'square', price: 85,  unit: 'sqft' },
      { id: 'm2', label: 'POP Punning',    svgId: 'layer',  price: 65,  unit: 'sqft' },
      { id: 'm3', label: 'Armstrong Grid', svgId: 'grid',   price: 110, unit: 'sqft' },
      { id: 'm4', label: 'Wooden Baffle',  svgId: 'wood',   price: 195, unit: 'sqft' },
    ],
    features: [
      { id: 'f1', label: 'Cove Lighting Channel', svgId: 'zap',    price: 120, unit: 'rft', optional: true },
      { id: 'f2', label: 'Down-light Cut-outs',   svgId: 'circle', price: 80,  unit: 'nos', optional: true },
    ],
    subComponents: [],
    configurations: [],
  },
  {
    id: 'wallpaper',
    roomId: 'living-room',
    name: 'Wallpaper / Wall Art',
    svgId: 'image',
    category: 'wall',
    unit: 'sqft',
    order: 2,
    isActive: true,
    note: 'Includes wallpaper material + professional installation.',
    materials: [
      { id: 'm1', label: 'Non-woven Printed', svgId: 'palette', price: 55,  unit: 'sqft' },
      { id: 'm2', label: 'Vinyl Embossed',    svgId: 'layers',  price: 75,  unit: 'sqft' },
      { id: 'm3', label: 'Fabric Textured',   svgId: 'grid',    price: 120, unit: 'sqft' },
      { id: 'm4', label: 'Murals (Custom)',   svgId: 'sparkle', price: 200, unit: 'sqft' },
    ],
    features: [
      { id: 'f1', label: 'Wall Primer Coat', svgId: 'square', price: 18, unit: 'sqft', optional: true },
    ],
    subComponents: [],
    configurations: [],
  },
  {
    id: 'tv-unit',
    roomId: 'living-room',
    name: 'TV Unit',
    svgId: 'tv',
    category: 'furniture',
    unit: 'sqft',
    order: 3,
    isActive: true,
    note: 'Modular TV unit with configurable sections. TV & electronics excluded.',
    subComponents: [
      {
        key: 'carcass', label: 'Carcass (Body)',
        materials: [
          { id: 'm1', label: 'BWR Plywood 18mm', svgId: 'wood',  price: 95,  unit: 'sqft' },
          { id: 'm2', label: 'MDF 18mm',          svgId: 'board', price: 75,  unit: 'sqft' },
          { id: 'm3', label: 'HDHMR Board',        svgId: 'layer', price: 110, unit: 'sqft' },
        ],
      },
      {
        key: 'shutters', label: 'Shutters (Finish)',
        materials: [
          { id: 'm1', label: 'Acrylic High-Gloss', svgId: 'sparkle', price: 850, unit: 'sqft' },
          { id: 'm2', label: 'PU Lacquer Matt',    svgId: 'palette', price: 700, unit: 'sqft' },
          { id: 'm3', label: 'Veneer Natural',     svgId: 'wood',    price: 650, unit: 'sqft' },
          { id: 'm4', label: 'Laminate',           svgId: 'layer',   price: 250, unit: 'sqft' },
        ],
      },
      {
        key: 'hardware', label: 'Hardware & Fittings',
        materials: [
          { id: 'm1', label: 'Hettich Economy', svgId: 'tool',  price: 12000, unit: 'set' },
          { id: 'm2', label: 'Hettich Premium', svgId: 'tool',  price: 18000, unit: 'set' },
          { id: 'm3', label: 'Grass / Blum',    svgId: 'award', price: 25000, unit: 'set' },
        ],
      },
      {
        key: 'back', label: 'Back Panel',
        materials: [
          { id: 'm1', label: 'PVC Marble Sheet',  svgId: 'grid',    price: 45,  unit: 'sqft' },
          { id: 'm2', label: 'Fluted Panel',      svgId: 'panel',   price: 95,  unit: 'sqft' },
          { id: 'm3', label: 'Veneer Finish',     svgId: 'wood',    price: 75,  unit: 'sqft' },
          { id: 'm4', label: 'LED Backlit Glass', svgId: 'lightbulb', price: 180, unit: 'sqft' },
        ],
      },
    ],
    materials: [], features: [], configurations: [],
  },
  {
    id: 'sofa',
    roomId: 'living-room',
    name: 'Sofa',
    svgId: 'sofa',
    category: 'furniture',
    unit: 'set',
    order: 4,
    isActive: true,
    note: 'Custom upholstered sofa. Rates vary by seating configuration.',
    configurations: [
      { id: '2s', label: '2 Seater',  multiplier: 1   },
      { id: '3s', label: '3 Seater',  multiplier: 1.5 },
      { id: 'ls', label: 'L-Shape',   multiplier: 2   },
      { id: 'sx', label: 'Sectional', multiplier: 2.5 },
    ],
    materials: [
      { id: 'm1', label: 'Fabric (Economy)', svgId: 'layers', price: 28000, unit: 'set' },
      { id: 'm2', label: 'Fabric (Premium)', svgId: 'layers', price: 45000, unit: 'set' },
      { id: 'm3', label: 'Leatherette',      svgId: 'circle', price: 55000, unit: 'set' },
      { id: 'm4', label: 'Full Leather',     svgId: 'award',  price: 85000, unit: 'set' },
    ],
    subComponents: [],
    features: [],
  },
  {
    id: 'electrical-points',
    roomId: 'living-room',
    name: 'Electrical Points',
    svgId: 'zap',
    category: 'electrical',
    unit: 'point',
    order: 5,
    isActive: true,
    note: 'Per-point wiring + conduit. Switchboards, switches, and light fixtures excluded.',
    materials: [
      { id: 'm1', label: 'Polycab + Modi PVC',     svgId: 'plug', price: 850,  unit: 'point' },
      { id: 'm2', label: 'Polycab + Finolex CPVC', svgId: 'zap',  price: 1100, unit: 'point' },
    ],
    features: [
      { id: 'f1', label: 'AC Heavy-Duty Point (16A)', svgId: 'plug',   price: 2200, unit: 'nos', optional: true },
      { id: 'f2', label: 'DB Board (8-way)',           svgId: 'grid',   price: 4500, unit: 'nos', optional: true },
      { id: 'f3', label: 'DB Board (16-way)',          svgId: 'grid',   price: 7500, unit: 'nos', optional: true },
      { id: 'f4', label: 'Earthing (Individual)',      svgId: 'circle', price: 1800, unit: 'nos', optional: true },
    ],
    subComponents: [],
    configurations: [],
  },
  {
    id: 'flooring',
    roomId: 'living-room',
    name: 'Flooring',
    svgId: 'grid',
    category: 'flooring',
    unit: 'sqft',
    order: 6,
    isActive: true,
    note: 'Rate includes material + installation. Dismantling/disposal of old flooring extra.',
    materials: [
      { id: 'm1', label: 'Vitrified Tiles (Economy)', svgId: 'square',  price: 85,  unit: 'sqft' },
      { id: 'm2', label: 'Vitrified Tiles (Premium)', svgId: 'square',  price: 145, unit: 'sqft' },
      { id: 'm3', label: 'Wooden Laminate',           svgId: 'wood',    price: 95,  unit: 'sqft' },
      { id: 'm4', label: 'Engineered Wood',           svgId: 'wood',    price: 175, unit: 'sqft' },
      { id: 'm5', label: 'Italian Marble',            svgId: 'sparkle', price: 380, unit: 'sqft' },
    ],
    features: [],
    subComponents: [],
    configurations: [],
  },
  {
    id: 'curtains',
    roomId: 'master-bedroom',
    name: 'Curtains & Blinds',
    svgId: 'curtain',
    category: 'wall',
    unit: 'window',
    order: 7,
    isActive: true,
    note: 'Per-window supply and installation. Track/rod included unless stated.',
    materials: [
      { id: 'm1', label: 'Sheer Fabric (Eyelet)', svgId: 'wind',  price: 2800, unit: 'window' },
      { id: 'm2', label: 'Blackout Curtain',      svgId: 'moon',  price: 3800, unit: 'window' },
      { id: 'm3', label: 'Roller Blind',          svgId: 'scroll', price: 2400, unit: 'window' },
      { id: 'm4', label: 'Wooden Venetian',       svgId: 'wood',  price: 5500, unit: 'window' },
      { id: 'm5', label: 'Motorised Blind',       svgId: 'cpu',   price: 8500, unit: 'window' },
    ],
    features: [
      { id: 'f1', label: 'Curtain Rod (SS)', svgId: 'tool', price: 600, unit: 'window', optional: true },
      { id: 'f2', label: 'Curtain Track',    svgId: 'tool', price: 450, unit: 'window', optional: true },
    ],
    subComponents: [],
    configurations: [],
  },
  {
    id: 'wardrobe',
    roomId: 'master-bedroom',
    name: 'Wardrobe',
    svgId: 'wardrobe',
    category: 'furniture',
    unit: 'sqft',
    order: 8,
    isActive: true,
    note: 'Full modular wardrobe with internal fittings. Mirror and channels optional.',
    materials: [
      { id: 'm1', label: 'Laminate Finish',    svgId: 'layer',   price: 950,  unit: 'sqft' },
      { id: 'm2', label: 'PU Matt Finish',     svgId: 'palette', price: 1400, unit: 'sqft' },
      { id: 'm3', label: 'Acrylic High-Gloss', svgId: 'sparkle', price: 1800, unit: 'sqft' },
      { id: 'm4', label: 'Veneer Natural',     svgId: 'wood',    price: 1600, unit: 'sqft' },
    ],
    features: [
      { id: 'f1', label: 'Hettich Channel (Pair)', svgId: 'tool',      price: 1800, unit: 'nos', optional: true },
      { id: 'f2', label: 'Full-height Mirror',     svgId: 'mirror',    price: 4500, unit: 'nos', optional: true },
      { id: 'f3', label: 'Soft-close Hinges',      svgId: 'tool',      price: 320,  unit: 'nos', optional: true },
      { id: 'f4', label: 'LED Strip Lighting',     svgId: 'lightbulb', price: 1200, unit: 'rft', optional: true },
    ],
    subComponents: [],
    configurations: [],
  },
  {
    id: 'modular-kitchen',
    roomId: 'kitchen',
    name: 'Modular Kitchen',
    svgId: 'kitchen',
    category: 'kitchen',
    unit: 'rft',
    order: 9,
    isActive: true,
    note: 'Rate per running foot. Appliances, sink, and plumbing excluded.',
    materials: [
      { id: 'm1', label: 'Laminate Economy', svgId: 'layer',   price: 1800, unit: 'rft' },
      { id: 'm2', label: 'Acrylic Finish',   svgId: 'sparkle', price: 2800, unit: 'rft' },
      { id: 'm3', label: 'PU Finish',        svgId: 'palette', price: 3500, unit: 'rft' },
      { id: 'm4', label: 'Aluminium Frame',  svgId: 'tool',    price: 4500, unit: 'rft' },
    ],
    features: [
      { id: 'f1', label: 'Granite Countertop (per rft)', svgId: 'grid',  price: 650,  unit: 'rft',  optional: true },
      { id: 'f2', label: 'Quartz Countertop (per rft)',  svgId: 'grid',  price: 1200, unit: 'rft',  optional: true },
      { id: 'f3', label: 'Backsplash Tiles',             svgId: 'layer', price: 85,   unit: 'sqft', optional: true },
      { id: 'f4', label: 'Tandem Drawer Set',            svgId: 'tool',  price: 3200, unit: 'nos',  optional: true },
    ],
    subComponents: [],
    configurations: [],
  },
  {
    id: 'wall-panelling',
    roomId: 'master-bedroom',
    name: 'Wall Panelling',
    svgId: 'panel',
    category: 'wall',
    unit: 'sqft',
    order: 10,
    isActive: true,
    note: 'Decorative wall panel installation. Rates include material & fixing.',
    materials: [
      { id: 'm1', label: 'Fluted Wooden Panel', svgId: 'panel',  price: 280, unit: 'sqft' },
      { id: 'm2', label: 'PVC Marble Panel',    svgId: 'grid',   price: 120, unit: 'sqft' },
      { id: 'm3', label: 'Wainscoting (MDF)',   svgId: 'layer',  price: 380, unit: 'sqft' },
      { id: 'm4', label: 'Stone Cladding',      svgId: 'square', price: 450, unit: 'sqft' },
    ],
    features: [],
    subComponents: [],
    configurations: [],
  },
  {
    id: 'bathroom-vanity',
    roomId: 'master-bathroom',
    name: 'Bathroom Vanity',
    svgId: 'bath',
    category: 'bathroom',
    unit: 'nos',
    order: 11,
    isActive: true,
    note: 'Complete vanity unit supply and installation.',
    materials: [
      { id: 'm1', label: 'PVC Carcass + Ceramic', svgId: 'bath',    price: 18000, unit: 'nos' },
      { id: 'm2', label: 'PU + Quartz Counter',   svgId: 'sparkle', price: 32000, unit: 'nos' },
      { id: 'm3', label: 'Solid Wood + Marble',   svgId: 'wood',    price: 55000, unit: 'nos' },
    ],
    features: [
      { id: 'f1', label: 'Mirror with LED Backlight', svgId: 'lightbulb', price: 8500, unit: 'nos', optional: true },
      { id: 'f2', label: 'Under-sink Cabinet',        svgId: 'tool',      price: 4500, unit: 'nos', optional: true },
    ],
    subComponents: [],
    configurations: [],
  },
  {
    id: 'lighting-package',
    roomId: 'living-room',
    name: 'Lighting Package',
    svgId: 'lightbulb',
    category: 'electrical',
    unit: 'nos',
    order: 12,
    isActive: true,
    note: 'Supply & installation of light fittings. Wiring & conduit included.',
    materials: [
      { id: 'm1', label: 'Economy LED (₹350-600/pc)',  svgId: 'lightbulb', price: 500,   unit: 'nos' },
      { id: 'm2', label: 'Mid-range (₹800-1500/pc)',   svgId: 'lightbulb', price: 1200,  unit: 'nos' },
      { id: 'm3', label: 'Designer (₹2000-5000/pc)',   svgId: 'sparkle',   price: 3500,  unit: 'nos' },
      { id: 'm4', label: 'Chandelier (₹8000+ each)',   svgId: 'award',     price: 12000, unit: 'nos' },
    ],
    features: [],
    subComponents: [],
    configurations: [],
  },
];

const FIRM_SETTINGS = {
  firmName:   'Studio7 Architects',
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

async function seedIfNeeded(db) {
  try {
    // Check and initialise firm settings
    const settingsRef = db.collection('settings').doc('firm');
    const settingsDoc = await settingsRef.get();
    if (settingsDoc.exists) {
      const current = settingsDoc.data();
      // Migrate old firm names to Studio7 Architects
      if (current && current.firmName &&
          (current.firmName.includes('Deco') || current.firmName === 'DecoStudio')) {
        console.log('Migrating old firm name to "Studio7 Architects"...');
        await settingsRef.update({ firmName: 'Studio7 Architects' });
      }
    } else {
      console.log('Settings document not found — seeding default firm settings...');
      await settingsRef.set(FIRM_SETTINGS);
    }

    const roomsSnapshot = await db.collection('rooms').get();
    if (roomsSnapshot.docs.length > 0) {
      return; // Already seeded
    }

    console.log('Mock database empty. Seeding rooms and catalog...');

    for (const room of ROOMS) {
      await db.collection('rooms').doc(room.id).set(room);
    }
    for (const product of PRODUCTS) {
      await db.collection('catalog').doc(product.id).set(product);
    }
    await settingsRef.set(FIRM_SETTINGS);

    // Seed admin list from env
    const adminEmails = (process.env.ALLOWED_ADMIN_EMAILS || '')
      .split(',').map(e => e.trim()).filter(Boolean);
    if (adminEmails.length) {
      await db.collection('settings').doc('admins').set({ emails: adminEmails });
    }

    console.log('Mock database seed complete! (Zero emojis — all svgId fields.)');
  } catch (error) {
    console.error('Error seeding mock db:', error);
  }
}

module.exports = { seedIfNeeded };
