const PetrolBunk = require('../models/PetrolBunk');
const { calculateDistance } = require('../utils/helpers');

// Get all petrol bunks (for map)
exports.getAllBunks = async (req, res) => {
  try {
    const { latitude, longitude, radius = 50 } = req.query;

    let query = {
      status: 'active',
      isOnline: true,
      deletedAt: null
    };

    let bunks = await PetrolBunk.find(query)
      .select('name address city latitude longitude phone petrol diesel averageRating totalDeliveries deliveryCharge')
      .lean();

    // If user location provided, calculate distance
    if (latitude && longitude) {
      const userLat = parseFloat(latitude);
      const userLon = parseFloat(longitude);

      bunks = bunks.map(bunk => {
        const distance = calculateDistance(
          userLat, userLon,
          bunk.latitude, bunk.longitude
        );
        return {
          ...bunk,
          distance,
          estimatedTime: Math.max(Math.ceil((distance / 30) * 60), 10)
        };
      });

      // Filter by radius (in km)
      bunks = bunks.filter(bunk => bunk.distance <= parseInt(radius));

      // Sort by distance
      bunks.sort((a, b) => a.distance - b.distance);
    }

    res.json({
      success: true,
      count: bunks.length,
      bunks
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to fetch bunks',
      error: error.message
    });
  }
};

// Get single bunk details
exports.getBunkDetails = async (req, res) => {
  try {
    const { bunkId } = req.params;
    const { latitude, longitude } = req.query;

    const bunk = await PetrolBunk.findById(bunkId)
      .populate('ownerId', 'firstName lastName email phone');

    if (!bunk || bunk.deletedAt) {
      return res.status(404).json({
        success: false,
        message: 'Bunk not found'
      });
    }

    const bunkData = bunk.toObject();

    // Calculate distance if user location provided
    if (latitude && longitude) {
      const distance = calculateDistance(
        parseFloat(latitude), parseFloat(longitude),
        bunk.latitude, bunk.longitude
      );
      bunkData.distance = distance;
      bunkData.estimatedTime = Math.max(Math.ceil((distance / 30) * 60), 10);
    }

    res.json({
      success: true,
      bunk: bunkData
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to fetch bunk details',
      error: error.message
    });
  }
};

// Create petrol bunk (for bunk owner)
exports.createBunk = async (req, res) => {
  try {
    const ownerId = req.user.userId;
    const {
      name, address, city, state, pincode,
      latitude, longitude, phone, email,
      openingTime, closingTime, is24x7,
      petrol, diesel, deliveryCharge,
      licenseNumber, licenseExpiry, gstNumber, panNumber,
      bankName, accountNumber, ifscCode
    } = req.body;

    // Validation
    if (!name || !address || !city || !latitude || !longitude || !phone) {
      return res.status(400).json({
        success: false,
        message: 'Please provide all required fields'
      });
    }

    const bunk = new PetrolBunk({
      name,
      ownerId,
      address,
      city,
      state,
      pincode,
      latitude,
      longitude,
      phone,
      email,
      openingTime: openingTime || '06:00',
      closingTime: closingTime || '22:00',
      is24x7: is24x7 || false,
      petrol: petrol || {
        available: true,
        quantity: 5000,
        price: 0,
        density: 0.745
      },
      diesel: diesel || {
        available: true,
        quantity: 5000,
        price: 0,
        density: 0.835
      },
      deliveryCharge: deliveryCharge || 50,
      licenseNumber,
      licenseExpiry,
      gstNumber,
      panNumber,
      bankName,
      accountNumber,
      ifscCode
    });

    await bunk.save();

    // Notify socket clients of new bunk
    const io = req.app.get('io');
    io.emit('bunk:created', {
      id: bunk._id,
      name: bunk.name,
      latitude: bunk.latitude,
      longitude: bunk.longitude,
      status: bunk.status
    });

    res.status(201).json({
      success: true,
      message: 'Petrol bunk created successfully',
      bunk: bunk
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to create bunk',
      error: error.message
    });
  }
};

// Update bunk (for bunk owner)
exports.updateBunk = async (req, res) => {
  try {
    const { bunkId } = req.params;
    const ownerId = req.user.userId;

    const bunk = await PetrolBunk.findById(bunkId);
    if (!bunk) {
      return res.status(404).json({
        success: false,
        message: 'Bunk not found'
      });
    }

    // Check ownership
    if (bunk.ownerId.toString() !== ownerId) {
      return res.status(403).json({
        success: false,
        message: 'Unauthorized'
      });
    }

    // Update fields
    const updatableFields = [
      'name', 'address', 'city', 'state', 'pincode',
      'phone', 'email', 'openingTime', 'closingTime', 'is24x7',
      'petrol', 'diesel', 'deliveryCharge', 'status', 'isOnline'
    ];

    updatableFields.forEach(field => {
      if (req.body[field] !== undefined) {
        bunk[field] = req.body[field];
      }
    });

    bunk.updatedAt = new Date();
    await bunk.save();

    // Notify socket clients of update
    const io = req.app.get('io');
    io.emit('bunk:updated', {
      id: bunk._id,
      name: bunk.name,
      isOnline: bunk.isOnline,
      petrol: bunk.petrol,
      diesel: bunk.diesel
    });

    res.json({
      success: true,
      message: 'Bunk updated successfully',
      bunk
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to update bunk',
      error: error.message
    });
  }
};

// Update fuel stock
exports.updateFuelStock = async (req, res) => {
  try {
    const { bunkId } = req.params;
    const { fuelType, quantity, price } = req.body;
    const ownerId = req.user.userId;

    const bunk = await PetrolBunk.findById(bunkId);
    if (!bunk) {
      return res.status(404).json({
        success: false,
        message: 'Bunk not found'
      });
    }

    // Check ownership
    if (bunk.ownerId.toString() !== ownerId) {
      return res.status(403).json({
        success: false,
        message: 'Unauthorized'
      });
    }

    if (fuelType === 'petrol') {
      if (quantity !== undefined) bunk.petrol.quantity = quantity;
      if (price !== undefined) bunk.petrol.price = price;
      bunk.petrol.lastUpdated = new Date();
      bunk.petrol.available = quantity > 0;
    } else if (fuelType === 'diesel') {
      if (quantity !== undefined) bunk.diesel.quantity = quantity;
      if (price !== undefined) bunk.diesel.price = price;
      bunk.diesel.lastUpdated = new Date();
      bunk.diesel.available = quantity > 0;
    }

    await bunk.save();

    // Notify socket clients of stock update
    const io = req.app.get('io');
    io.emit('fuel:stock_updated', {
      bunkId: bunk._id,
      fuelType,
      quantity,
      price,
      timestamp: new Date()
    });

    res.json({
      success: true,
      message: 'Fuel stock updated successfully',
      bunk
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to update fuel stock',
      error: error.message
    });
  }
};

// Delete bunk (soft delete)
exports.deleteBunk = async (req, res) => {
  try {
    const { bunkId } = req.params;
    const ownerId = req.user.userId;

    const bunk = await PetrolBunk.findById(bunkId);
    if (!bunk) {
      return res.status(404).json({
        success: false,
        message: 'Bunk not found'
      });
    }

    // Check ownership
    if (bunk.ownerId.toString() !== ownerId) {
      return res.status(403).json({
        success: false,
        message: 'Unauthorized'
      });
    }

    bunk.deletedAt = new Date();
    bunk.status = 'deleted';
    await bunk.save();

    res.json({
      success: true,
      message: 'Bunk deleted successfully'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to delete bunk',
      error: error.message
    });
  }
};
