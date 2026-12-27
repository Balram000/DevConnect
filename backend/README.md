# CodeMandli Backend

Backend API for CodeMandli - Developer Collaboration Platform.

## 🚀 Features

- RESTful API with Express.js
- MongoDB with Mongoose ODM
- JWT authentication
- Socket.IO for real-time features
- Redis caching
- Cloudinary file uploads
- Email notifications with Nodemailer
- Input validation with express-validator
- Rate limiting
- Comprehensive error handling

## 🛠️ Tech Stack

- Node.js
- Express.js
- MongoDB
- Mongoose
- Redis
- Socket.IO
- JWT
- bcrypt
- Cloudinary
- Nodemailer

## 📦 Installation

```bash
npm install
```

## ⚙️ Configuration

Copy `.env.example` to `.env` and configure:

```env
PORT=5000
NODE_ENV=development
CLIENT_URL=http://localhost:5173
MONGODB_URI=mongodb://localhost:27017/codemandli
REDIS_URL=redis://localhost:6379
JWT_SECRET=your_jwt_secret_key_here
JWT_EXPIRE=30d
CLOUDINARY_CLOUD_NAME=your_cloudinary_cloud_name
CLOUDINARY_API_KEY=your_cloudinary_api_key
CLOUDINARY_API_SECRET=your_cloudinary_api_secret
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your_email@gmail.com
EMAIL_PASS=your_email_password
EMAIL_FROM=noreply@codemandli.com
```

## 🏃 Running

```bash
# Development
npm run dev

# Production
npm start
```

## 🧪 Testing

```bash
npm test
npm run test:watch
```

## 📁 Project Structure

```
src/
├── Controller/       # Route handlers
├── models/          # Mongoose schemas
├── routes/          # Express routes
├── middleware/      # Custom middleware
├── services/        # Business logic
├── utils/           # Utility functions
├── validators/      # Input validation
├── sockets/         # Socket.IO handlers
├── config/          # Configuration files
├── DB/              # Database connection
├── tests/           # Test files
├── app.js           # Express app
└── index.js         # Server entry point
```

## 🔐 Security

- JWT authentication
- Password hashing with bcrypt
- Rate limiting
- CORS configuration
- Helmet security headers
- Input validation
