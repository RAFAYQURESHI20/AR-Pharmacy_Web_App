import React from 'react';
import Navbar from './Navbar'; 
import Footer from './Footer'; 
import './AboutUsPage.css';
import medicine from './markus-winkler-pOu_UmkOG-0-unsplash.jpg';

const AboutUsPage = () => {
  return (
    <div>
      <Navbar />
      <div className="about-us-page">
        <h1>About Us</h1>

        <p>
          Welcome to <strong>AR Pharmacy</strong>, your trusted partner in healthcare. We believe that accessibility, reliability, and innovation can transform the way people manage their health.  
          Whether you're ordering medicine, seeking medical advice, or exploring AI-driven healthcare solutions, we're here to make the process seamless.
        </p>

        <p>
          Our platform integrates **cutting-edge AI technology** to provide precise medication recommendations and health insights.  
          We prioritize **customer support and personalized care**, ensuring that every user receives the assistance they need with ease.
        </p>

        <p>
          At **AR Pharmacy**, we aim to empower individuals to make informed decisions about their well-being.  
          Join us in revolutionizing healthcare through technology!
        </p>

        {/* Image Section */}
        <div className="image-container">
          <img src={medicine} alt="Medicine" />
        </div>

        {/* Call-to-Action Section */}
        <div className="cta-section">
          <h2>Why Choose Us?</h2>
          <ul>
            <li>🚀 AI-powered recommendations for smarter healthcare</li>
            <li>🔬 Accurate medical insights for informed decisions</li>
            <li>💙 Dedicated customer support available 24/7</li>
            <li>🌍 Reliable medication services tailored for you</li>
          </ul>
        </div>

      </div>
      <Footer />
    </div>
  );
};

export default AboutUsPage;
