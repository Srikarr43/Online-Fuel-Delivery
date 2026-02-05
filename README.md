# Online Fuel Delivery System

A production-ready, real-time, map-based fuel delivery platform built with Node.js, Express, MongoDB, and Socket.IO.

## 🚀 Quick Start

```bash
npm install
npm start
```

The server will start on **http://localhost:8000**

## 📦 Tech Stack

- **Frontend:** HTML, CSS, Vanilla JavaScript, Leaflet.js/Google Maps
- **Backend:** Node.js, Express.js
- **Database:** MongoDB with Mongoose
- **Real-time:** Socket.IO
- **Authentication:** JWT, bcrypt
- **Email:** Nodemailer

## 🏗️ Project Structure

```
src/
├── routes/           # API route handlers
├── controllers/      # Business logic for routes
├── services/         # Reusable business logic & external integrations
├── models/           # Mongoose schemas
├── middlewares/      # Express middlewares (auth, validation, etc)
├── utils/            # Helper functions, constants
├── config/           # Configuration files
├── jobs/             # Background job handlers
├── sockets/          # Socket.IO event handlers
├── app.js            # Express app setup
└── server.js         # Entry point
public/               # Frontend files (HTML, CSS, JS)
```

## 🔑 Key Features

✅ Real-time map-based customer interface  
✅ Petrol bunk listings with live stock updates  
✅ Complete order flow with 9 states  
✅ 4 user roles (Customer, Partner, Owner, Admin)  
✅ Socket.IO for real-time updates  
✅ Secure JWT authentication  
✅ Email notifications  
✅ Wallet & payment system  
✅ Background job processing  

## 📝 Environment Variables

Create a `.env` file in the root directory:

```env
NODE_ENV=development
PORT=8000
MONGODB_URI=mongodb://localhost:27017/fuel-delivery
JWT_SECRET=your_jwt_secret_key_here
JWT_REFRESH_SECRET=your_refresh_token_secret_here
EMAIL_USER=your_email@gmail.com
EMAIL_PASSWORD=your_app_password
FRONTEND_URL=http://localhost:8000
```

## 🚀 Development Roadmap

1. ✅ Backend setup & MongoDB
2. ⏳ Database schemas
3. ⏳ Authentication system
4. ⏳ Authentication UI
5. ⏳ Socket.IO real-time
6. ⏳ Map-based customer interface
7. ⏳ Petrol bunk sidebar
8. ⏳ Order flow APIs
9. ⏳ Dashboards for all roles
10. ⏳ Payments & wallets
11. ⏳ Background jobs
12. ⏳ Optimization & testing

## 📚 API Documentation

See `/docs/API.md` for complete API reference.

## 🔒 Security

- Password hashing with bcrypt
- JWT token-based authentication
- Rate limiting on sensitive endpoints
- CORS protection
- Input validation & sanitization
- Soft deletes for data safety

## 🤝 Contributing

This is a portfolio project built for learning and demonstration purposes.

## 📄 License

ISC
