const path = require('path');
const fs = require('fs');
const { db, bucket, isMock } = require('../firebase');
const { validateProduct } = require('../models/firestoreSchema');

// Serve Admin Dashboard HTML view
exports.getDashboard = (req, res) => {
  res.sendFile(path.join(__dirname, '../views/admin/dashboard.html'));
};

// API: Get all catalog products
exports.getProducts = async (req, res) => {
  try {
    const catalogSnapshot = await db.collection('catalog').get();
    const products = [];
    catalogSnapshot.forEach(doc => {
      products.push({ id: doc.id, ...doc.data() });
    });
    // Sort products by order
    products.sort((a, b) => (a.order || 0) - (b.order || 0));
    res.json({ success: true, products });
  } catch (error) {
    console.error('Error fetching catalog:', error);
    res.status(500).json({ success: false, error: error.message });
  }
};

// API: Create new catalog product
exports.createProduct = async (req, res) => {
  try {
    const productData = req.body;
    
    // Sanitize values
    if (productData.order !== undefined) productData.order = Number(productData.order);
    if (productData.isActive !== undefined) productData.isActive = String(productData.isActive) === 'true';

    if (productData.materials) {
      productData.materials.forEach(mat => {
        mat.price = Number(mat.price || 0);
      });
    }

    if (productData.features) {
      productData.features.forEach(feat => {
        feat.price = Number(feat.price || 0);
        feat.optional = String(feat.optional) === 'true';
      });
    }

    if (productData.subComponents) {
      productData.subComponents.forEach(comp => {
        if (comp.materials) {
          comp.materials.forEach(mat => {
            mat.price = Number(mat.price || 0);
          });
        }
      });
    }

    if (productData.configurations) {
      productData.configurations.forEach(config => {
        config.multiplier = Number(config.multiplier || 1);
      });
    }

    const { isValid, errors } = validateProduct(productData);
    if (!isValid) {
      return res.status(400).json({ success: false, error: 'Validation failed', details: errors });
    }

    const docRef = await db.collection('catalog').add(productData);
    res.status(201).json({ success: true, id: docRef.id, message: 'Catalog product created successfully!' });
  } catch (error) {
    console.error('Error creating product:', error);
    res.status(500).json({ success: false, error: error.message });
  }
};

// API: Update catalog product
exports.updateProduct = async (req, res) => {
  try {
    const { id } = req.params;
    const productData = req.body;

    if (productData.order !== undefined) productData.order = Number(productData.order);
    if (productData.isActive !== undefined) productData.isActive = String(productData.isActive) === 'true';

    if (productData.materials) {
      productData.materials.forEach(mat => {
        mat.price = Number(mat.price || 0);
      });
    }

    if (productData.features) {
      productData.features.forEach(feat => {
        feat.price = Number(feat.price || 0);
        feat.optional = String(feat.optional) === 'true';
      });
    }

    if (productData.subComponents) {
      productData.subComponents.forEach(comp => {
        if (comp.materials) {
          comp.materials.forEach(mat => {
            mat.price = Number(mat.price || 0);
          });
        }
      });
    }

    if (productData.configurations) {
      productData.configurations.forEach(config => {
        config.multiplier = Number(config.multiplier || 1);
      });
    }

    const { isValid, errors } = validateProduct(productData);
    if (!isValid) {
      return res.status(400).json({ success: false, error: 'Validation failed', details: errors });
    }

    await db.collection('catalog').doc(id).set(productData, { merge: false });
    res.json({ success: true, message: 'Catalog product updated successfully!' });
  } catch (error) {
    console.error('Error updating product:', error);
    res.status(500).json({ success: false, error: error.message });
  }
};

// API: Delete product from catalog
exports.deleteProduct = async (req, res) => {
  try {
    const { id } = req.params;
    await db.collection('catalog').doc(id).delete();
    res.json({ success: true, message: 'Catalog product deleted successfully!' });
  } catch (error) {
    console.error('Error deleting product:', error);
    res.status(500).json({ success: false, error: error.message });
  }
};

// API: Get all rooms
exports.getRooms = async (req, res) => {
  try {
    const roomsSnapshot = await db.collection('rooms').get();
    const rooms = [];
    roomsSnapshot.forEach(doc => {
      rooms.push({ id: doc.id, ...doc.data() });
    });
    rooms.sort((a, b) => (a.order || 0) - (b.order || 0));
    res.json({ success: true, rooms });
  } catch (error) {
    console.error('Error fetching rooms:', error);
    res.status(500).json({ success: false, error: error.message });
  }
};

// API: Create a room
exports.createRoom = async (req, res) => {
  try {
    const { id, name, icon, order } = req.body;
    if (!id || !name) {
      return res.status(400).json({ success: false, error: 'Room ID and Name are required.' });
    }

    const roomData = {
      id,
      name,
      icon: icon || 'layers',
      order: Number(order || 0)
    };

    await db.collection('rooms').doc(id).set(roomData);
    res.status(201).json({ success: true, message: 'Room created successfully!' });
  } catch (error) {
    console.error('Error creating room:', error);
    res.status(500).json({ success: false, error: error.message });
  }
};

// API: Get all quotations
exports.getQuotations = async (req, res) => {
  try {
    const quotesSnapshot = await db.collection('quotations').get();
    const quotations = [];
    quotesSnapshot.forEach(doc => {
      quotations.push({ id: doc.id, ...doc.data() });
    });
    // Sort by createdAt descending
    quotations.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    res.json({ success: true, quotations });
  } catch (error) {
    console.error('Error fetching quotations:', error);
    res.status(500).json({ success: false, error: error.message });
  }
};

// API: Handle image uploads (base64)
exports.uploadImage = async (req, res) => {
  try {
    const { filename, data } = req.body;
    if (!filename || !data) {
      return res.status(400).json({ success: false, error: 'Filename and base64 data are required.' });
    }

    if (!data || typeof data !== 'string' || !data.startsWith('data:')) {
      return res.status(400).json({ success: false, error: 'Invalid data URI format.' });
    }
    const parts = data.split(';base64,');
    if (parts.length !== 2) {
      return res.status(400).json({ success: false, error: 'Invalid base64 data URI.' });
    }

    const mimeType = parts[0].substring(5); // strip 'data:'
    const base64Data = parts[1].replace(/\s/g, ''); // strip any whitespaces/newlines
    const buffer = Buffer.from(base64Data, 'base64');
    const uniqueFilename = `${Date.now()}_${filename.replace(/\s+/g, '_')}`;

    if (isMock) {
      const uploadDir = path.join(__dirname, '../public/uploads');
      if (!fs.existsSync(uploadDir)) {
        fs.mkdirSync(uploadDir, { recursive: true });
      }
      
      const filePath = path.join(uploadDir, uniqueFilename);
      fs.writeFileSync(filePath, buffer);
      
      const imageUrl = `/uploads/${uniqueFilename}`;
      return res.json({
        success: true,
        imageUrl,
        message: 'Image uploaded locally (Mock Mode) successfully!'
      });
    } else {
      const file = bucket.file(`products/${uniqueFilename}`);
      await file.save(buffer, {
        metadata: {
          contentType: mimeType
        }
      });

      const [url] = await file.getSignedUrl({
        action: 'read',
        expires: '03-01-2500'
      });

      return res.json({
        success: true,
        imageUrl: url,
        message: 'Image uploaded to Firebase Storage successfully!'
      });
    }
  } catch (error) {
    console.error('Error uploading image:', error);
    res.status(500).json({ success: false, error: error.message });
  }
};

// API: Get firm settings
exports.getSettings = async (req, res) => {
  try {
    const doc = await db.collection('settings').doc('firm').get();
    const settings = doc.exists ? doc.data() : {};
    res.json({ success: true, settings });
  } catch (error) {
    console.error('Error fetching settings:', error);
    res.status(500).json({ success: false, error: error.message });
  }
};

// API: Update firm settings
exports.updateSettings = async (req, res) => {
  try {
    const updates = req.body;
    if (updates.gstRate !== undefined) updates.gstRate = Number(updates.gstRate);
    if (updates.validityDays !== undefined) updates.validityDays = Number(updates.validityDays);
    if (updates.termsAndConditions && !Array.isArray(updates.termsAndConditions)) {
      // Convert newline-separated string to array if needed
      updates.termsAndConditions = updates.termsAndConditions
        .split('\n').map(t => t.trim()).filter(Boolean);
    }
    const { FieldValue } = require('firebase-admin/firestore');
    await db.collection('settings').doc('firm').set(
      { ...updates, updatedAt: new Date().toISOString() },
      { merge: true }
    );
    res.json({ success: true, message: 'Firm settings updated successfully!' });
  } catch (error) {
    console.error('Error updating settings:', error);
    res.status(500).json({ success: false, error: error.message });
  }
};
