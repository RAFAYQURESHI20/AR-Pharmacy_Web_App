// src/App.js
import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import './App.css';

// Import components
import ChatbotWidget from './ChatbotWidget';
import Homepage from './Homepage';
import ContactUsPage from './ContactUsPage';
import ServicesPage from './ServicesPage';
import AboutUsPage from './AboutUsPage';
import Login from './Login';
import Signup from './Signup';
import UploadPrescription from './UploadPrescription ';

// Import new components we'll create
import MedicineCatalog from './components/MedicineCatalog';
import MedicineDetail from './components/MedicineDetail';
import Cart from './components/Cart';
import Checkout from './components/Checkout';
import Profile from './components/Profile';
import Orders from './components/Orders';
import NotFound from './components/NotFound';

function App() {
  return (
    <Router>
      <div className="App">
        <Routes>
          {/* Public Routes */}
          <Route path="/" element={<Homepage />} />
          <Route path="/home" element={<Homepage />} />
          <Route path="/services" element={<ServicesPage />} />
          <Route path="/about" element={<AboutUsPage />} />
          <Route path="/contact" element={<ContactUsPage />} />
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<Signup />} />

          {/* Medicine Routes */}
          <Route path="/medicines" element={<MedicineCatalog />} />
          <Route path="/medicines/category/:category" element={<MedicineCatalog />} />
          <Route path="/medicine/:id" element={<MedicineDetail />} />

          {/* Cart & Checkout */}
          <Route path="/cart" element={<Cart />} />
          <Route path="/checkout" element={<Checkout />} />

          {/* User Routes */}
          <Route path="/profile" element={<Profile />} />
          <Route path="/orders" element={<Orders />} />
          <Route path="/upload-prescription" element={<UploadPrescription />} />

          {/* 404 Route */}
          <Route path="*" element={<NotFound />} />
        </Routes>

        {/* Global Components */}
        <ChatbotWidget />
      </div>
    </Router>
  );
}

export default App;