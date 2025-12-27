import React from 'react';
import Navbar from './Navbar';
import Footer from './Footer';
import './ServicesPage.css';

const ServicesPage = () => {
  return (
    <div>
      <Navbar />
      <div className="services-page">
        <h1>Our Services</h1>
        <div className="service">
          <h2>Online Medicine Orders</h2>
          <p>Order your prescribed medicines from the comfort of your home and have them delivered to your doorstep.</p>
        </div>
        <div className="service">
          <h2>24/7 Customer Support</h2>
          <p>Our support team is always ready to assist you with any queries or concerns about your orders and prescriptions.</p>
        </div>
        <div className="service">
          <h2>AI-Powered Health Advice</h2>
          <p>Get personalized medical advice from our AI bot, designed to help you understand your health needs better.</p>
        </div>
      </div>
      <Footer />
    </div>
  );
};

export default ServicesPage;
