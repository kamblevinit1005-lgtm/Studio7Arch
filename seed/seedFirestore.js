const { validateProduct } = require('../models/firestoreSchema');

// A list of premium sample rooms
const defaultRooms = [
  { id: 'living-room', name: 'Living Room', icon: 'sofa', order: 1 },
  { id: 'bedroom', name: 'Bedroom', icon: 'bed', order: 2 },
  { id: 'kitchen', name: 'Modular Kitchen', icon: 'chef-hat', order: 3 },
  { id: 'dining-room', name: 'Dining Room', icon: 'utensils', order: 4 }
];

// A list of premium modular products with nested configuration options
const defaultProducts = [
  {
    id: 'tv-unit',
    roomId: 'living-room',
    name: 'Floating TV Console & Panel',
    description: 'Minimalist media unit with integrated storage and wood slat back paneling.',
    pricingType: 'per_sqft',
    basePrice: 0,
    imageUrl: 'https://images.unsplash.com/photo-1595428774223-ef52624120d2?auto=format&fit=crop&w=600&q=80',
    order: 1,
    options: [
      {
        groupId: 'carcass',
        groupName: 'Carcass Material',
        required: true,
        selections: [
          { id: 'mdf', label: 'Commercial MDF (Standard)', priceModifier: 1350, imageUrl: 'https://images.unsplash.com/photo-1533090161767-e6ffed986c88?auto=format&fit=crop&w=150&q=80' },
          { id: 'plywood', label: 'BWP Waterproof Ply (Premium)', priceModifier: 1650, imageUrl: 'https://images.unsplash.com/photo-1541123437800-1bb1317badc2?auto=format&fit=crop&w=150&q=80' }
        ]
      },
      {
        groupId: 'shutters',
        groupName: 'Shutter Finishes',
        required: true,
        selections: [
          { id: 'matte', label: 'Muted Matte Laminate', priceModifier: 0, imageUrl: 'https://images.unsplash.com/photo-1505691938895-1758d7feb511?auto=format&fit=crop&w=150&q=80' },
          { id: 'acrylic', label: 'High-Gloss Acrylic', priceModifier: 250, imageUrl: 'https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?auto=format&fit=crop&w=150&q=80' },
          { id: 'veneer', label: 'Fluted Walnut Veneer', priceModifier: 600, imageUrl: 'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?auto=format&fit=crop&w=150&q=80' }
        ]
      },
      {
        groupId: 'hardware',
        groupName: 'Hardware Specification',
        required: true,
        selections: [
          { id: 'standard', label: 'Local Soft-Close (Ebco/Equal)', priceModifier: 0, imageUrl: 'https://images.unsplash.com/photo-1505691938895-1758d7feb511?auto=format&fit=crop&w=150&q=80' },
          { id: 'hettich', label: 'Hettich Sensys (German Quality)', priceModifier: 180, imageUrl: 'https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?auto=format&fit=crop&w=150&q=80' }
        ]
      }
    ]
  },
  {
    id: 'lounge-sofa',
    roomId: 'living-room',
    name: 'Custom L-Shape Sectional Sofa',
    description: 'Bespoke high-density foam sectional with structural hardwood framework.',
    pricingType: 'fixed',
    basePrice: 45000,
    imageUrl: 'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?auto=format&fit=crop&w=600&q=80',
    order: 2,
    options: [
      {
        groupId: 'fabric',
        groupName: 'Upholstery Fabric',
        required: true,
        selections: [
          { id: 'polyester', label: 'High-Martindale Polyester', priceModifier: 0, imageUrl: 'https://images.unsplash.com/photo-1583847268964-b28dc8f51f92?auto=format&fit=crop&w=150&q=80' },
          { id: 'velvet', label: 'Premium Velvet Finish', priceModifier: 8500, imageUrl: 'https://images.unsplash.com/photo-1540518614846-7eded433c457?auto=format&fit=crop&w=150&q=80' },
          { id: 'boucle', label: 'Italian Boucle Fabric', priceModifier: 15000, imageUrl: 'https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=150&q=80' }
        ]
      },
      {
        groupId: 'legs',
        groupName: 'Sofa Leg Style',
        required: true,
        selections: [
          { id: 'wood', label: 'Tapered Oak Wood', priceModifier: 0, imageUrl: 'https://images.unsplash.com/photo-1533090161767-e6ffed986c88?auto=format&fit=crop&w=150&q=80' },
          { id: 'gold-metal', label: 'Brushed Brass Metal', priceModifier: 3200, imageUrl: 'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?auto=format&fit=crop&w=150&q=80' }
        ]
      }
    ]
  },
  {
    id: 'modular-wardrobe',
    roomId: 'bedroom',
    name: 'Floor-to-Ceiling Wardrobe',
    description: 'Sliding or hinged wardrobe with multi-compartment internal drawers and hangers.',
    pricingType: 'per_sqft',
    basePrice: 0,
    imageUrl: 'https://images.unsplash.com/photo-1558882224-cca166733360?auto=format&fit=crop&w=600&q=80',
    order: 1,
    options: [
      {
        groupId: 'carcass',
        groupName: 'Carcass Material',
        required: true,
        selections: [
          { id: 'mdf', label: 'Standard Tesa MDF', priceModifier: 1400, imageUrl: 'https://images.unsplash.com/photo-1533090161767-e6ffed986c88?auto=format&fit=crop&w=150&q=80' },
          { id: 'mrbply', label: 'MR Grade Plywood', priceModifier: 1750, imageUrl: 'https://images.unsplash.com/photo-1541123437800-1bb1317badc2?auto=format&fit=crop&w=150&q=80' }
        ]
      },
      {
        groupId: 'shutters',
        groupName: 'Shutter & Finish Type',
        required: true,
        selections: [
          { id: 'laminate', label: 'Standard Matte Laminate', priceModifier: 0, imageUrl: 'https://images.unsplash.com/photo-1505691938895-1758d7feb511?auto=format&fit=crop&w=150&q=80' },
          { id: 'pu-lacquer', label: 'Premium PU Matt Lacquer', priceModifier: 800, imageUrl: 'https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?auto=format&fit=crop&w=150&q=80' },
          { id: 'tinted-glass', label: 'Black Tinted Glass with Profile', priceModifier: 1400, imageUrl: 'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?auto=format&fit=crop&w=150&q=80' }
        ]
      },
      {
        groupId: 'accessories',
        groupName: 'Internal Accessories',
        required: false,
        selections: [
          { id: 'none', label: 'Basic Drawers Only', priceModifier: 0, imageUrl: 'https://images.unsplash.com/photo-1505691938895-1758d7feb511?auto=format&fit=crop&w=150&q=80' },
          { id: 'sensor-led', label: 'Profile LED Auto-Sensors', priceModifier: 450, imageUrl: 'https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?auto=format&fit=crop&w=150&q=80' }
        ]
      }
    ]
  },
  {
    id: 'island-kitchen',
    roomId: 'kitchen',
    name: 'Premium Kitchen Counters',
    description: 'Modern ergonomic modular kitchen system with base/wall cabinets.',
    pricingType: 'per_sqft',
    basePrice: 0,
    imageUrl: 'https://images.unsplash.com/photo-1556911220-e15b29be8c8f?auto=format&fit=crop&w=600&q=80',
    order: 1,
    options: [
      {
        groupId: 'carcass',
        groupName: 'Waterproof Cabinet Core',
        required: true,
        selections: [
          { id: 'bwp-ply', label: 'BWP Boiling Water Proof Ply', priceModifier: 1950, imageUrl: 'https://images.unsplash.com/photo-1541123437800-1bb1317badc2?auto=format&fit=crop&w=150&q=80' },
          { id: 'ss304', label: 'SS 304 Stainless Steel (Sink Area)', priceModifier: 3400, imageUrl: 'https://images.unsplash.com/photo-1505691938895-1758d7feb511?auto=format&fit=crop&w=150&q=80' }
        ]
      },
      {
        groupId: 'shutters',
        groupName: 'Exterior Shutter Finish',
        required: true,
        selections: [
          { id: 'anti-scratch', label: 'Anti-Scratch Acrylic', priceModifier: 0, imageUrl: 'https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?auto=format&fit=crop&w=150&q=80' },
          { id: 'ceramic', label: 'Super-Premium Ceramic Slates', priceModifier: 1200, imageUrl: 'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?auto=format&fit=crop&w=150&q=80' }
        ]
      },
      {
        groupId: 'hardware',
        groupName: 'Cabinet Runner Mechanics',
        required: true,
        selections: [
          { id: 'blum-tandembox', label: 'Blum Tandembox Drawers', priceModifier: 600, imageUrl: 'https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?auto=format&fit=crop&w=150&q=80' },
          { id: 'hettich-inotech', label: 'Hettich InnoTech Drawers', priceModifier: 450, imageUrl: 'https://images.unsplash.com/photo-1533090161767-e6ffed986c88?auto=format&fit=crop&w=150&q=80' }
        ]
      }
    ]
  }
];

async function seedIfNeeded(db) {
  try {
    // Check if rooms collection has documents
    const roomsSnapshot = await db.collection('rooms').get();
    if (roomsSnapshot.docs.length > 0) {
      console.log('Database already has seeded data. Skipping seed.');
      return;
    }

    console.log('Database is empty. Seeding initial architecture data...');

    // Seed rooms
    for (const room of defaultRooms) {
      await db.collection('rooms').doc(room.id).set(room);
      console.log(`Seeded room: ${room.name}`);
    }

    // Seed products
    for (const product of defaultProducts) {
      const { isValid, errors } = validateProduct(product);
      if (!isValid) {
        console.error(`Skipping invalid seed product: ${product.name}`, errors);
        continue;
      }
      await db.collection('products').doc(product.id).set(product);
      console.log(`Seeded product: ${product.name}`);
    }

    console.log('Database seeding completed successfully.');
  } catch (error) {
    console.error('Error seeding database:', error);
  }
}

module.exports = {
  seedIfNeeded
};
