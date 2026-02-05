# 🚀 Quick Start Guide - Online Fuel Delivery System

## ✅ Currently Running

Your backend server is **already running** on:
```
http://localhost:8000
```

MongoDB is **connected and ready** at:
```
mongodb://localhost:27017/fuel-delivery
```

---

## 🎯 Access the Application

### **1. Login / Signup Page**
Open your browser and go to:
```
http://localhost:8000
```

### **2. Create an Account**
1. Click "Sign up" link
2. Fill in your details:
   - First Name: Your name
   - Email: your@email.com
   - Phone: 10-digit number
   - Password: At least 6 characters
   - Role: Select "Customer"
3. Click "Create Account"

### **3. Go to Dashboard**
After login, you'll automatically go to the customer dashboard with:
- 🗺️ Interactive map showing nearby petrol bunks
- 📍 Your real-time location
- ⛽ List of available bunks with fuel prices
- 💰 Wallet balance display
- 🚨 Emergency fuel delivery option

---

## 🛠️ Testing the API

### **Test Signup**
```bash
curl -X POST http://localhost:8000/api/auth/signup \
  -H "Content-Type: application/json" \
  -d '{
    "firstName": "John",
    "lastName": "Doe",
    "email": "john@example.com",
    "phone": "9876543210",
    "password": "password123",
    "role": "customer"
  }'
```

**Expected Response:**
```json
{
  "success": true,
  "message": "Account created successfully",
  "user": {...},
  "accessToken": "eyJhbGc...",
  "refreshToken": "eyJhbGc..."
}
```

### **Test Login**
```bash
curl -X POST http://localhost:8000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "john@example.com",
    "password": "password123"
  }'
```

### **Save Your Token**
From the response, copy the `accessToken` and use it for all authenticated requests:

```bash
TOKEN="your_access_token_here"
```

### **Get Your Wallet**
```bash
curl http://localhost:8000/api/wallet \
  -H "Authorization: Bearer $TOKEN"
```

### **Get Nearby Bunks**
```bash
curl "http://localhost:8000/api/bunks?latitude=28.6139&longitude=77.2090&radius=50" \
  -H "Authorization: Bearer $TOKEN"
```

---

## 📱 Frontend Features Available

### **Authentication Page** ✅
- Login form
- Signup form  
- Forgot password
- Smooth transitions
- Mobile responsive

### **Customer Dashboard** ✅
- Interactive map with Leaflet.js
- Real-time location tracking
- Nearby bunks with markers
- Bunk list sidebar
- Bunk details panel showing:
  - Fuel prices (Petrol & Diesel)
  - Stock availability
  - Ratings & reviews
  - Delivery charges
  - Distance & ETA
  - Contact information
- Fuel & quantity selection
- Real-time price calculation
- Emergency mode (20% surcharge)
- Payment method selection
- Order placement
- Wallet integration

---

## 🔐 Authentication

### **Getting Started**
1. All endpoints except `/auth/*` require a JWT token
2. Token format: `Authorization: Bearer <token>`
3. Tokens expire in 15 minutes (access token)
4. Use refresh token to get new access token

### **Protected Routes**
All these routes need `Authorization` header:
```
GET /api/wallet
GET /api/wallet/transactions
GET /api/bunks
GET /api/orders
POST /api/orders
```

### **Public Routes**
No token needed:
```
POST /api/auth/signup
POST /api/auth/login
POST /api/auth/forgot-password
POST /api/auth/reset-password
GET /health
```

---

## 💾 Database

### **Connected Collections**
- ✅ `users` - All user accounts
- ✅ `petrolbunks` - Fuel stations
- ✅ `orders` - Order records
- ✅ `wallets` - User wallets
- ✅ `wallettransactions` - Transaction history
- ✅ `otps` - One-time passwords
- ✅ `ratings` - User ratings
- ✅ `auditlogs` - Activity logs

### **View Data**
Use MongoDB Compass or mongosh:
```bash
mongosh mongodb://localhost:27017/fuel-delivery
db.users.find()
db.petrolbunks.find()
db.orders.find()
```

---

## 🎨 Customize Configuration

Edit `.env` file to change:
```env
PORT=8000
JWT_EXPIRE=15m
PLATFORM_FEE_PERCENTAGE=5
DELIVERY_CHARGE_BASE=50
EMERGENCY_SURCHARGE_PERCENTAGE=20
```

---

## 📊 Project Structure

```
├── public/
│   ├── auth.html         ← Login/Signup page
│   ├── dashboard.html    ← Customer map dashboard
│   ├── style.css         ← Auth styles
│   ├── dashboard.css     ← Dashboard styles
│   ├── script.js         ← Auth logic
│   └── dashboard.js      ← Dashboard logic
├── src/
│   ├── routes/           ← API endpoints
│   ├── controllers/      ← Business logic
│   ├── models/           ← Database schemas
│   ├── middlewares/      ← Auth & rate limiting
│   ├── utils/            ← Helpers & utilities
│   ├── config/           ← Configuration
│   ├── app.js            ← Express setup
│   └── server.js         ← Start server
└── README.md
```

---

## 🐛 Troubleshooting

### **Server won't start**
```bash
# Make sure MongoDB is running
# Check if port 8000 is free
netstat -ano | findstr :8000
```

### **Can't connect to MongoDB**
```bash
# Start MongoDB
mongod --dbpath "C:\data\db"
```

### **Auth tokens not working**
```bash
# Make sure token format is correct:
# Authorization: Bearer eyJhbGc...

# Check token expiry
# Tokens expire in 15 minutes
# Use refresh-token endpoint to get new token
```

### **Map not loading**
```bash
# Make sure Leaflet.js is loaded
# Check browser console for errors
# Enable location permission in browser
```

---

## 📚 API Endpoints Summary

| Method | Endpoint | Purpose |
|--------|----------|---------|
| **POST** | `/api/auth/signup` | Create account |
| **POST** | `/api/auth/login` | Login user |
| **POST** | `/api/auth/refresh-token` | Refresh JWT |
| **POST** | `/api/auth/forgot-password` | Request password reset |
| **POST** | `/api/auth/reset-password` | Reset password |
| **GET** | `/api/bunks` | Get nearby bunks |
| **GET** | `/api/bunks/:id` | Get bunk details |
| **POST** | `/api/orders` | Place order |
| **GET** | `/api/orders` | Get user orders |
| **GET** | `/api/orders/:id` | Get order details |
| **PUT** | `/api/orders/:id/status` | Update order status |
| **GET** | `/api/wallet` | Get wallet balance |
| **GET** | `/api/wallet/transactions` | Get transactions |
| **POST** | `/api/wallet/add-money` | Add money to wallet |

---

## 🎯 Sample User Data

### **Test Customer**
```
Email: customer@example.com
Password: password123
Phone: 9876543210
Role: customer
```

### **Test Bunk Owner**
```
Email: owner@example.com
Password: password123
Phone: 9876543211
Role: bunk_owner
```

---

## 🚀 Next Features Coming

- [ ] Delivery partner mobile app
- [ ] Real-time order tracking
- [ ] Push notifications
- [ ] Admin analytics dashboard
- [ ] Advanced search & filters
- [ ] Referral program
- [ ] Loyalty rewards
- [ ] Payment gateway integration

---

## 💡 Tips

1. **Test with Postman** - Import endpoints and test with GUI
2. **Use localStorage** - Tokens auto-saved after login
3. **Enable Location** - Dashboard uses real GPS location
4. **Check Console** - Browser console shows Socket.IO events
5. **Monitor MongoDB** - Use MongoDB Compass to see data changes

---

## 📞 Need Help?

Refer to:
- **API Docs:** `IMPLEMENTATION_REPORT.md`
- **Code:** Check files in `src/` directory
- **Errors:** Check browser console and server terminal

---

**Everything is ready!** 🎉  
Start by opening http://localhost:8000 in your browser.
