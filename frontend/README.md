# CodeMandli Frontend

Frontend application for CodeMandli - Developer Collaboration Platform.

## 🚀 Features

- React 18 with Vite
- TailwindCSS styling
- React Router v6 for navigation
- Context API for state management
- Axios for API calls
- Socket.IO client for real-time features
- Responsive design
- Toast notifications

## 🛠️ Tech Stack

- React 18
- Vite
- TailwindCSS
- React Router v6
- Axios
- Socket.IO Client
- Lucide React (icons)
- React Hot Toast

## 📦 Installation

```bash
npm install
```

## ⚙️ Configuration

Create `.env` file:

```env
VITE_API_URL=http://localhost:5000/api/v1
```

## 🏃 Running

```bash
# Development
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview
```

## 📁 Project Structure

```
src/
├── components/      # Reusable components
├── pages/           # Page components
├── context/         # Context providers
├── utils/           # Utility functions
├── App.jsx          # Main app component
├── main.jsx         # Entry point
└── index.css        # Global styles
```

## 🎨 Pages

- **Login**: User authentication
- **Register**: User registration
- **Dashboard**: User overview
- **Profile**: User profile management
- **Feed**: Social feed with posts
- **Projects**: Project management
- **Chat**: Real-time messaging
- **Admin**: Admin dashboard

## 🔐 Authentication

The app uses JWT tokens stored in localStorage for authentication. Protected routes check for valid tokens before rendering.

## 💬 Real-time Features

Socket.IO is used for real-time messaging with:
- Live message updates
- Typing indicators
- Online/offline status
- Read receipts
