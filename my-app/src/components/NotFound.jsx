import React from 'react';
import { Link } from 'react-router-dom';
import Navbar from '../Navbar';
import Footer from '../Footer';
import './NotFound.css';

const NotFound = () => {
  return (
    <div className="not-found-page">
      <Navbar />
      
      <div className="not-found-container">
        <div className="not-found-content">
          <div className="error-code">404</div>
          <h1>Page Not Found</h1>
          <p>Sorry, the page you are looking for doesn't exist or has been moved.</p>
          
          <div className="not-found-actions">
            <Link to="/" className="btn btn-primary">
              Go Home
            </Link>
            <Link to="/medicines" className="btn btn-secondary">
              Browse Medicines
            </Link>
          </div>
          
          <div className="helpful-links">
            <h3>You might be looking for:</h3>
            <ul>
              <li><Link to="/medicines">Medicine Catalog</Link></li>
              <li><Link to="/services">Our Services</Link></li>
              <li><Link to="/contact">Contact Us</Link></li>
              <li><Link to="/upload-prescription">Upload Prescription</Link></li>
            </ul>
          </div>
        </div>
      </div>
      
      <Footer />
    </div>
  );
};

export default NotFound;
