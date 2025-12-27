import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import medicine1 from './medicine1.avif';
import { FaShoppingCart, FaBars, FaTimes, FaUser } from 'react-icons/fa';
import './Navbar.css';

const Navbar = () => {
  const [cartCount, setCartCount] = useState(0);
  const [menuOpen, setMenuOpen] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [user, setUser] = useState(null);

  const navigate = useNavigate();

  const toggleMenu = () => setMenuOpen(!menuOpen);
  const toggleDropdown = () => setDropdownOpen(!dropdownOpen);
  const closeDropdown = () => setDropdownOpen(false);
  const closeMenu = () => setMenuOpen(false);

  // Fetch cart count and user info
  useEffect(() => {
    fetchCartCount();
    checkAuthStatus();

    // Listen for cart updates
    const handleCartUpdate = () => {
      fetchCartCount();
    };

    window.addEventListener('cartUpdated', handleCartUpdate);

    return () => {
      window.removeEventListener('cartUpdated', handleCartUpdate);
    };
  }, []);

  const fetchCartCount = async () => {
    try {
      const token = localStorage.getItem('token');
      if (!token) return;

      const response = await fetch('http://localhost:5000/api/cart/summary', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.ok) {
        const data = await response.json();
        setCartCount(data.data.totalItems || 0);
      }
    } catch (error) {
      console.error('Error fetching cart count:', error);
    }
  };

  const checkAuthStatus = () => {
    const token = localStorage.getItem('token');
    const userData = localStorage.getItem('user');

    if (token && userData) {
      try {
        setUser(JSON.parse(userData));
      } catch (error) {
        console.error('Error parsing user data:', error);
        localStorage.removeItem('user');
        localStorage.removeItem('token');
      }
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
    setCartCount(0);
    navigate('/');
    closeDropdown();
    closeMenu();
  };

  return (
    <nav className="navbar">
      {/* Logo */}
      <div className="logo-container">
        <img src={medicine1} alt="AR Pharmacy Logo" />
        <h1>AR Pharmacy</h1>
      </div>

      {/* Hamburger / close icon */}
      <div className="menu-icon" onClick={toggleMenu}>
        {menuOpen ? <FaTimes /> : <FaBars />}
      </div>

      {/* Navigation links */}
      <div className={`nav-links ${menuOpen ? 'active' : ''}`}>
        <Link to="/" onClick={closeMenu}>Home</Link>

        {/* Medicine dropdown */}
        <div className="dropdown">
          <button className="dropdown-toggle" onClick={toggleDropdown}>
            Medicine ▼
          </button>

          <div className={`dropdown-content ${dropdownOpen ? 'show' : ''}`}>
            {/* mobile-only close button */}
            <button className="dropdown-close" onClick={closeDropdown}>
              <FaTimes />
            </button>

            <Link to="/medicines" onClick={() => { closeDropdown(); closeMenu(); }}>All Medicines</Link>
            <Link to="/medicines/category/Pain Relief" onClick={() => { closeDropdown(); closeMenu(); }}>Pain Relief</Link>
            <Link to="/medicines/category/Vitamins & Supplements" onClick={() => { closeDropdown(); closeMenu(); }}>Vitamins &amp; Supplements</Link>
            <Link to="/medicines/category/Cold & Flu" onClick={() => { closeDropdown(); closeMenu(); }}>Cold &amp; Flu</Link>
            <Link to="/medicines/category/Antibiotics" onClick={() => { closeDropdown(); closeMenu(); }}>Antibiotics</Link>
          </div>
        </div>

        <Link to="/services" onClick={closeMenu}>Services</Link>
        <Link to="/about" onClick={closeMenu}>About Us</Link>
        <Link to="/contact" onClick={closeMenu}>Contact Us</Link>
        <Link to="/upload-prescription" onClick={closeMenu}>Upload Prescription</Link>

        {/* User Authentication */}
        {user ? (
          <div className="dropdown user-dropdown">
            <button className="dropdown-toggle user-toggle" onClick={toggleDropdown}>
              <FaUser size={18} />
              {user.name}
            </button>
            <div className={`dropdown-content ${dropdownOpen ? 'show' : ''}`}>
              <Link to="/profile" onClick={() => { closeDropdown(); closeMenu(); }}>Profile</Link>
              <Link to="/orders" onClick={() => { closeDropdown(); closeMenu(); }}>My Orders</Link>
              <button onClick={handleLogout} className="logout-btn">Logout</button>
            </div>
          </div>
        ) : (
          <div className="auth-links">
            <Link to="/login" onClick={closeMenu} className="login-link">Login</Link>
            <Link to="/signup" onClick={closeMenu} className="signup-link">Sign Up</Link>
          </div>
        )}

        {/* Cart */}
        <div className="cart-container">
          <Link to="/cart" className="cart-link" onClick={closeMenu}>
            <FaShoppingCart size={22} />
            <span className="cart-count">{cartCount}</span>
          </Link>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
