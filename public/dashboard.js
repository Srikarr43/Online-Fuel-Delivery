// API Configuration
const API_URL = 'http://localhost:8000/api';
const SOCKET_URL = 'http://localhost:8000';

// DOM Elements
const map = document.getElementById('map');
const bunksList = document.getElementById('bunksList');
const bunkDetailsPanel = document.getElementById('bunkDetailsPanel');
const walletBalance = document.getElementById('walletBalance');
const logoutBtn = document.getElementById('logoutBtn');
const menuBtn = document.getElementById('menuBtn');
const menuSidebar = document.getElementById('menuSidebar');
const closeMenuBtn = document.getElementById('closeMenuBtn');
const closeSidebarBtn = document.getElementById('closeSidebarBtn');
const closePanelBtn = document.getElementById('closePanelBtn');
const locateBtn = document.getElementById('locateBtn');
const emergencyBtn = document.getElementById('emergencyBtn');
const orderBtn = document.getElementById('orderBtn');
const toast = document.getElementById('toast');

// Global State
let leafletMap = null;
let userLocation = null;
let selectedBunk = null;
let bunkMarkers = {};
let isEmergencyMode = false;
let socket = null;

// Initialize
document.addEventListener('DOMContentLoaded', init);

async function init() {
  // Check authentication
  const accessToken = localStorage.getItem('accessToken');
  if (!accessToken) {
    window.location.href = '/auth.html';
    return;
  }

  // Initialize Map
  initializeMap();

  // Initialize Socket.IO
  initializeSocket();

  // Load wallet balance
  loadWallet();

  // Load bunks
  loadBunks();

  // Event listeners
  setupEventListeners();

  // Get user location
  getUserLocation();
}

function initializeMap() {
  leafletMap = L.map('map').setView([28.6139, 77.2090], 13); // Default to Delhi

  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '&copy; OpenStreetMap contributors',
    maxZoom: 19
  }).addTo(leafletMap);

  leafletMap.on('click', (e) => {
    // Update delivery location
  });
}

function initializeSocket() {
  socket = io(SOCKET_URL);

  socket.on('connect', () => {
    console.log('Socket connected');
  });

  socket.on('bunk:created', (data) => {
    // Add new bunk marker
    addBunkMarker(data);
  });

  socket.on('bunk:updated', (data) => {
    // Update bunk marker color or info
    updateBunkMarker(data);
  });

  socket.on('fuel:stock_updated', (data) => {
    // Update fuel availability UI
    updateFuelAvailability(data);
  });

  socket.on('order:placed', (data) => {
    console.log('Order placed:', data);
  });

  socket.on('order:status_updated', (data) => {
    console.log('Order status:', data);
  });

  socket.on('disconnect', () => {
    console.log('Socket disconnected');
  });
}

async function getUserLocation() {
  if (navigator.geolocation) {
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
        userLocation = { latitude, longitude };

        // Center map on user
        leafletMap.setView([latitude, longitude], 15);

        // Add user marker
        L.marker([latitude, longitude], {
          icon: L.icon({
            iconUrl: 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10" style="fill:%23667eea;stroke:white;stroke-width:2"/></svg>',
            iconSize: [30, 30],
            iconAnchor: [15, 15]
          })
        }).addTo(leafletMap).bindPopup('You are here');

        // Reload bunks with location
        loadBunks();
      },
      (error) => {
        console.error('Geolocation error:', error);
        showToast('Please enable location access', 'error');
      }
    );
  }
}

async function loadWallet() {
  try {
    const response = await fetch(`${API_URL}/wallet`, {
      headers: { 'Authorization': `Bearer ${localStorage.getItem('accessToken')}` }
    });

    const data = await response.json();
    if (data.success) {
      walletBalance.textContent = Math.round(data.wallet.balance);
    }
  } catch (error) {
    console.error('Wallet load error:', error);
  }
}

async function loadBunks() {
  try {
    bunksList.innerHTML = '<div class="loading">Loading bunks...</div>';

    let url = `${API_URL}/bunks`;
    if (userLocation) {
      url += `?latitude=${userLocation.latitude}&longitude=${userLocation.longitude}&radius=50`;
    }

    const response = await fetch(url, {
      headers: { 'Authorization': `Bearer ${localStorage.getItem('accessToken')}` }
    });

    const data = await response.json();

    if (data.success) {
      displayBunks(data.bunks);
      renderBunksList(data.bunks);
    }
  } catch (error) {
    console.error('Load bunks error:', error);
    showToast('Failed to load bunks', 'error');
  }
}

function displayBunks(bunks) {
  // Clear old markers
  Object.values(bunkMarkers).forEach(marker => {
    leafletMap.removeLayer(marker);
  });
  bunkMarkers = {};

  bunks.forEach(bunk => {
    addBunkMarker(bunk);
  });
}

function addBunkMarker(bunk) {
  const marker = L.marker([bunk.latitude, bunk.longitude], {
    icon: L.icon({
      iconUrl: 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="%23667eea"><path d="M12 0c-6.627 0-12 5.373-12 12s5.373 12 12 12 12-5.373 12-12-5.373-12-12-12zm0 22c-5.522 0-10-4.478-10-10s4.478-10 10-10 10 4.478 10 10-4.478 10-10 10zm2-10c0 1.104-.896 2-2 2s-2-.896-2-2 .896-2 2-2 2 .896 2 2z"/></svg>',
      iconSize: [32, 32],
      iconAnchor: [16, 16]
    })
  });

  marker.bindPopup(`
    <div style="min-width: 200px;">
      <h3 style="margin: 0 0 8px 0;">${bunk.name}</h3>
      <p style="margin: 4px 0; font-size: 12px;">⭐ ${bunk.averageRating} (${bunk.totalDeliveries} orders)</p>
      <p style="margin: 4px 0; font-size: 12px;">📍 ${bunk.distance} km away</p>
    </div>
  `);

  marker.on('click', () => {
    showBunkDetails(bunk);
  });

  bunkMarkers[bunk._id] = marker;
}

function updateBunkMarker(data) {
  // Update marker based on bunk data
  if (bunkMarkers[data.bunkId]) {
    // Update marker color if offline
    if (!data.isOnline) {
      // Change icon color to gray
    }
  }
}

function updateFuelAvailability(data) {
  // Update UI to show fuel availability changes
  console.log('Fuel stock updated:', data);
}

function renderBunksList(bunks) {
  bunksList.innerHTML = '';

  bunks.forEach(bunk => {
    const div = document.createElement('div');
    div.className = 'bunk-item';
    div.innerHTML = `
      <div class="bunk-item-header">
        <span class="bunk-item-name">${bunk.name}</span>
        <span class="bunk-item-distance">${bunk.distance} km</span>
      </div>
      <div class="bunk-item-details">
        <span>⭐ ${bunk.averageRating}</span>
        <span>${bunk.totalDeliveries} orders</span>
        <span>~${bunk.estimatedTime || 15} min</span>
      </div>
    `;

    div.addEventListener('click', () => showBunkDetails(bunk));
    bunksList.appendChild(div);
  });
}

async function showBunkDetails(bunk) {
  selectedBunk = bunk;

  // Populate panel
  document.getElementById('bunkName').textContent = bunk.name;
  document.getElementById('bunkRating').textContent = bunk.averageRating;
  document.getElementById('bunkDeliveries').textContent = `(${bunk.totalDeliveries} deliveries)`;
  document.getElementById('bunkAddress').textContent = bunk.address;
  document.getElementById('bunkDistance').textContent = bunk.distance;
  document.getElementById('estimatedTime').textContent = `~${bunk.estimatedTime || 15} min`;
  document.getElementById('bunkStatusText').textContent = bunk.isOnline ? 'Online' : 'Offline';

  const statusInd = document.querySelector('.status-indicator');
  if (bunk.isOnline) {
    statusInd.classList.remove('offline');
  } else {
    statusInd.classList.add('offline');
  }

  // Petrol
  document.getElementById('petrolPrice').textContent = `₹${bunk.petrol.price}/L`;
  document.getElementById('petrolStock').textContent = bunk.petrol.available ? 'In stock' : 'Out of stock';
  if (!bunk.petrol.available) {
    document.getElementById('petrolStock').classList.add('out-of-stock');
  }

  // Diesel
  document.getElementById('dieselPrice').textContent = `₹${bunk.diesel.price}/L`;
  document.getElementById('dieselStock').textContent = bunk.diesel.available ? 'In stock' : 'Out of stock';
  if (!bunk.diesel.available) {
    document.getElementById('dieselStock').classList.add('out-of-stock');
  }

  // Show panel
  bunkDetailsPanel.classList.add('active');

  // Calculate price
  updatePriceCalculation();

  // Center map on bunk
  leafletMap.setView([bunk.latitude, bunk.longitude], 16);
}

function updatePriceCalculation() {
  const fuelType = document.querySelector('input[name="fuelType"]:checked').value;
  const quantity = parseFloat(document.getElementById('quantity').value);
  const isEmergency = document.querySelector('input[name="isEmergency"]')?.checked || isEmergencyMode;

  if (!selectedBunk) return;

  const fuel = fuelType === 'petrol' ? selectedBunk.petrol : selectedBunk.diesel;
  const baseAmount = quantity * fuel.price;
  const deliveryCharge = selectedBunk.deliveryCharge || 50;
  const platformFee = Math.round(baseAmount * 5 / 100);
  const emergencySurcharge = isEmergency ? Math.round(baseAmount * 20 / 100) : 0;
  const totalAmount = baseAmount + deliveryCharge + platformFee + emergencySurcharge;

  document.getElementById('fuelTotal').textContent = `₹${Math.round(baseAmount)}`;
  document.getElementById('deliveryCharge').textContent = `₹${deliveryCharge}`;
  document.getElementById('platformFee').textContent = `₹${platformFee}`;

  if (isEmergency) {
    document.getElementById('emergencyChargeRow').classList.add('show');
    document.getElementById('emergencyCharge').textContent = `₹${emergencySurcharge}`;
  } else {
    document.getElementById('emergencyChargeRow').classList.remove('show');
  }

  document.getElementById('totalAmount').textContent = `₹${Math.round(totalAmount)}`;
}

function setupEventListeners() {
  // Logout
  logoutBtn?.addEventListener('click', () => {
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
    localStorage.removeItem('user');
    window.location.href = '/auth.html';
  });

  // Menu
  menuBtn?.addEventListener('click', () => {
    menuSidebar.classList.add('open');
  });

  closeMenuBtn?.addEventListener('click', () => {
    menuSidebar.classList.remove('open');
  });

  closeSidebarBtn?.addEventListener('click', () => {
    bunksList.parentElement.classList.remove('open');
  });

  closePanelBtn?.addEventListener('click', () => {
    bunkDetailsPanel.classList.remove('active');
  });

  // Locate button
  locateBtn?.addEventListener('click', getUserLocation);

  // Emergency mode
  emergencyBtn?.addEventListener('click', () => {
    isEmergencyMode = !isEmergencyMode;
    emergencyBtn.classList.toggle('active');
    updatePriceCalculation();
  });

  // Fuel type, quantity, payment changes
  document.querySelectorAll('input[name="fuelType"]').forEach(input => {
    input.addEventListener('change', updatePriceCalculation);
  });

  document.getElementById('quantity')?.addEventListener('input', updatePriceCalculation);
  document.getElementById('qtyPlus')?.addEventListener('click', () => {
    const qty = document.getElementById('quantity');
    qty.value = Math.min(parseInt(qty.value) + 1, 100);
    updatePriceCalculation();
  });

  document.getElementById('qtyMinus')?.addEventListener('click', () => {
    const qty = document.getElementById('quantity');
    qty.value = Math.max(parseInt(qty.value) - 1, 1);
    updatePriceCalculation();
  });

  // Order button
  orderBtn?.addEventListener('click', placeOrder);
}

async function placeOrder() {
  if (!selectedBunk || !userLocation) {
    showToast('Please select a bunk and enable location', 'error');
    return;
  }

  const fuelType = document.querySelector('input[name="fuelType"]:checked').value;
  const quantity = parseFloat(document.getElementById('quantity').value);
  const paymentMethod = document.querySelector('input[name="paymentMethod"]:checked').value;

  try {
    orderBtn.disabled = true;
    orderBtn.textContent = 'Placing order...';

    const response = await fetch(`${API_URL}/orders`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${localStorage.getItem('accessToken')}`
      },
      body: JSON.stringify({
        bunkId: selectedBunk._id,
        fuelType,
        quantity,
        deliveryLatitude: userLocation.latitude,
        deliveryLongitude: userLocation.longitude,
        deliveryAddress: 'Current location',
        isEmergency: isEmergencyMode,
        paymentMethod
      })
    });

    const data = await response.json();

    if (data.success) {
      showToast('Order placed successfully!', 'success');
      setTimeout(() => {
        window.location.href = '/orders.html';
      }, 2000);
    } else {
      showToast(data.message || 'Failed to place order', 'error');
    }
  } catch (error) {
    showToast(error.message, 'error');
  } finally {
    orderBtn.disabled = false;
    orderBtn.textContent = 'Place Order';
  }
}

function showToast(message, type = 'success') {
  toast.textContent = message;
  toast.className = `toast show ${type}`;

  setTimeout(() => {
    toast.classList.remove('show');
  }, 3000);
}
