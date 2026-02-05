const PetrolBunk = require('../models/PetrolBunk');

// Hyderabad center coordinates
const HYDERABAD_CENTER = {
  latitude: 17.3850,
  longitude: 78.4867
};

// Generate random location within radius (in km)
function generateRandomLocation(centerLat, centerLon, radiusKm) {
  const radius = radiusKm / 111; // Convert km to degrees (approx)
  
  const angle = Math.random() * 2 * Math.PI;
  const distance = Math.random() * radius;
  
  const newLat = centerLat + distance * Math.cos(angle);
  const newLon = centerLon + distance * Math.sin(angle);
  
  return { latitude: newLat, longitude: newLon };
}

// Popular petrol pump names
const BUNK_NAMES = [
  'Shell', 'Indian Oil', 'Bharat Petroleum', 'HP', 'Essar',
  'Reliance', 'Chevron', 'Petronas', 'Vivo Energy', 'Speedway',
  'Liberty', 'Pride', 'Auto Pump', 'Fuel Station', 'Gas Station'
];

// Areas around Hyderabad
const AREAS = [
  'HITEC City', 'Gachibowli', 'Jubilee Hills', 'Banjara Hills',
  'Ameerpet', 'Secunderabad', 'Begumpet', 'Filmnagar', 'Kurla',
  'Madhapur', 'Kondapur', 'Nanakramguda', 'Tellapur', 'Nizampet',
  'Miyapur', 'Kukatpally', 'Sainikpuri', 'Qutbullapur', 'Medchal',
  'Malkajgiri', 'Mohan Garden', 'Dilsukhnagar', 'Charminar', 'Abids'
];

// Seed bunks near Hyderabad
async function seedBunks() {
  try {
    // Check if bunks already exist
    const existingCount = await PetrolBunk.countDocuments({});
    if (existingCount > 100) {
      console.log('✅ Bunks already seeded. Skipping...');
      return;
    }

    console.log('🌱 Seeding 500 petrol bunks near Hyderabad...');

    const bunks = [];
    for (let i = 0; i < 500; i++) {
      const location = generateRandomLocation(
        HYDERABAD_CENTER.latitude,
        HYDERABAD_CENTER.longitude,
        50 // 50km radius
      );

      const randomBunkName = BUNK_NAMES[Math.floor(Math.random() * BUNK_NAMES.length)];
      const randomArea = AREAS[Math.floor(Math.random() * AREAS.length)];
      const randomNumber = Math.floor(Math.random() * 1000);

      bunks.push({
        name: `${randomBunkName} #${randomNumber}`,
        address: `${randomArea}, Hyderabad, Telangana`,
        city: 'Hyderabad',
        state: 'Telangana',
        pincode: '500000',
        latitude: location.latitude,
        longitude: location.longitude,
        phone: `9${Math.floor(Math.random() * 900000000 + 100000000)}`,
        petrol: {
          available: true,
          quantity: Math.floor(Math.random() * 5000) + 1000,
          price: 100 + Math.random() * 5,
          octane: '95'
        },
        diesel: {
          available: true,
          quantity: Math.floor(Math.random() * 5000) + 1000,
          price: 95 + Math.random() * 5
        },
        deliveryCharge: 50,
        businessHours: {
          open: '05:00',
          close: '23:00',
          open24x7: Math.random() > 0.7 // 30% are 24/7
        },
        facilities: ['ATM', 'Restroom', 'Shop', 'Parking'],
        averageRating: (3.5 + Math.random() * 1.5).toFixed(1),
        totalDeliveries: Math.floor(Math.random() * 1000) + 100,
        totalRatings: Math.floor(Math.random() * 500) + 50,
        ownerId: null, // No owner for seeded bunks
        isOnline: true,
        status: 'active',
        createdAt: new Date(),
        updatedAt: new Date()
      });
    }

    // Insert in batches to avoid memory issues
    const batchSize = 50;
    for (let i = 0; i < bunks.length; i += batchSize) {
      const batch = bunks.slice(i, i + batchSize);
      await PetrolBunk.insertMany(batch);
      console.log(`✅ Inserted ${Math.min(i + batchSize, bunks.length)}/500 bunks`);
    }

    console.log('🎉 Successfully seeded 500 bunks near Hyderabad!');
    return { success: true, count: 500 };
  } catch (error) {
    console.error('❌ Error seeding bunks:', error);
    throw error;
  }
}

module.exports = { seedBunks };
