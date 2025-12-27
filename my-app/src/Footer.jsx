import React from 'react';
import { Link } from 'react-router-dom';
import './Footer.css'; // Importing external styles
import { FaFacebook, FaInstagram, FaWhatsapp, FaEnvelope } from 'react-icons/fa'; // Icons

const Footer = () => {
  return (
    <footer className="footer">
      {/* Address & Contact Info */}
      <div className="footer-info">
        <h3>Contact Us</h3>
        <p>📍 Address: 79b Commercial Market Rd, Rawalpindi, Pakistan</p>
        <p>🕒 Operating Hours: Monday – Sunday: 9:00 AM – 1:00 AM</p>
        <p>📞 Phone: (+92) 332-0004725</p>
        <p>📧 Email: info@ARPharmacyrwp.com</p>
      </div>

      {/* Quick Links */}
      <div className="quick-links">
        <h3>Quick Links</h3>
        <Link to="/">Home</Link>
        <Link to="/medicines">Medicine</Link>
        <Link to="/about">About Us</Link>
        <Link to="/contact">Contact</Link>
        <Link to="/upload-prescription">Upload Prescription</Link>
      </div>

      {/* Social Media Links */}
      <div className="social-links">
        <h3>Follow Us</h3>
        <a href="https://www.facebook.com/YourPage" target="_blank" rel="noopener noreferrer">
          <FaFacebook size={30} />
        </a>
        <a href="https://www.instagram.com/YourPage" target="_blank" rel="noopener noreferrer">
          <FaInstagram size={30} />
        </a>
        <a href="https://wa.me/923320004725" target="_blank" rel="noopener noreferrer">
          <FaWhatsapp size={30} />
        </a>
        <a href="mailto:info@ARPharmacyrwp.com">
          <FaEnvelope size={30} />
        </a>
      </div>

      {/* Copyright & Terms */}
      <div className="footer-bottom">
        <p>&copy; {new Date().getFullYear()} AR Pharmacy. All rights reserved.</p>
        <p><Link to="/terms">Terms & Conditions</Link> | <Link to="/privacy">Privacy Policy</Link></p>
      </div>
    </footer>
  );
};

export default Footer;
