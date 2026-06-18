const path = require('path');
const { db } = require('../firebase');

// Serve the client configurator HTML view
exports.getConfigurator = (req, res) => {
  res.sendFile(path.join(__dirname, '../views/client/configurator.html'));
};

// API: Fetch rooms, catalog products, and firm settings
exports.getRoomsWithProducts = async (req, res) => {
  try {
    const roomsSnapshot = await db.collection('rooms').get();
    const catalogSnapshot = await db.collection('catalog').get();
    const settingsDoc = await db.collection('settings').doc('firm').get();

    const rooms = [];
    roomsSnapshot.forEach(doc => {
      rooms.push({ id: doc.id, ...doc.data() });
    });
    // Sort rooms by order
    rooms.sort((a, b) => (a.order || 0) - (b.order || 0));

    const products = [];
    catalogSnapshot.forEach(doc => {
      products.push({ id: doc.id, ...doc.data() });
    });
    // Sort catalog by order
    products.sort((a, b) => (a.order || 0) - (b.order || 0));

    let settings = {};
    if (settingsDoc.exists) {
      settings = settingsDoc.data();
    }

    res.json({
      success: true,
      rooms,
      products,
      settings
    });
  } catch (error) {
    console.error('Error fetching configurator data:', error);
    res.status(500).json({ success: false, error: error.message });
  }
};

// API: Save final quotation details
exports.saveQuotation = async (req, res) => {
  try {
    const { quotationId, clientName, clientPhone, projectName, items, subtotal, gst, grandTotal } = req.body;

    if (!clientName || !clientPhone || !items || !Array.isArray(items)) {
      return res.status(400).json({ success: false, error: 'Incomplete quotation details.' });
    }

    const quotation = {
      clientName,
      clientPhone,
      projectName: projectName || 'Residential Project',
      items,
      subtotal: Number(subtotal),
      gst: Number(gst),
      grandTotal: Number(grandTotal),
      status: 'pending_approval'
    };

    if (quotationId) {
      quotation.updatedAt = new Date().toISOString();
      await db.collection('quotations').doc(quotationId).set(quotation, { merge: true });
      res.json({
        success: true,
        quotationId,
        message: 'Quotation updated successfully!'
      });
    } else {
      quotation.createdAt = new Date().toISOString();
      const docRef = await db.collection('quotations').add(quotation);
      res.json({
        success: true,
        quotationId: docRef.id,
        message: 'Quotation saved successfully!'
      });
    }
  } catch (error) {
    console.error('Error saving quotation:', error);
    res.status(500).json({ success: false, error: error.message });
  }
};
