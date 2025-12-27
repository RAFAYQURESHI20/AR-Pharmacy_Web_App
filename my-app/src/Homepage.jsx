import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import Navbar from './Navbar';
import Footer from './Footer';
import './Homepage.css';

const Homepage = () => {
  const [featuredMedicines, setFeaturedMedicines] = useState([]);
  const [loading, setLoading] = useState(true);
  const [currentSlide, setCurrentSlide] = useState(0);
  const [isVisible, setIsVisible] = useState({});
  const [mousePosition, setMousePosition] = useState({ x: 0, y: 0 });
  const [stats, setStats] = useState({
    medicines: 11825,
    customers: 50000,
    orders: 125000,
    cities: 25
  });

  const heroRef = useRef(null);
  const observerRef = useRef(null);

  useEffect(() => {
    fetchFeaturedMedicines();
    setupIntersectionObserver();
    setupMouseTracking();
    animateStats();

    return () => {
      if (observerRef.current) {
        observerRef.current.disconnect();
      }
    };
  }, []);

  const fetchFeaturedMedicines = async () => {
    try {
      const response = await fetch('http://localhost:5000/api/medicines/featured');
      if (response.ok) {
        const data = await response.json();
        setFeaturedMedicines(data.data.slice(0, 8)); // Show 8 featured medicines
      }
    } catch (error) {
      console.error('Error fetching featured medicines:', error);
    } finally {
      setLoading(false);
    }
  };

  const setupIntersectionObserver = () => {
    observerRef.current = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('animate-in');
            setIsVisible(prev => ({
              ...prev,
              [entry.target.id]: true
            }));
          }
        });
      },
      { threshold: 0.1 }
    );

    // Observe all sections
    setTimeout(() => {
      const sections = document.querySelectorAll('[data-animate]');
      sections.forEach(section => {
        if (observerRef.current) {
          observerRef.current.observe(section);
        }
      });
    }, 100);
  };

  const setupMouseTracking = () => {
    const handleMouseMove = (e) => {
      setMousePosition({ x: e.clientX, y: e.clientY });
    };
    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  };

  const animateStats = () => {
    const duration = 2000;
    const steps = 60;
    const stepDuration = duration / steps;

    let step = 0;
    const interval = setInterval(() => {
      const progress = step / steps;
      setStats({
        medicines: Math.floor(11825 * progress),
        customers: Math.floor(50000 * progress),
        orders: Math.floor(125000 * progress),
        cities: Math.floor(25 * progress)
      });

      step++;
      if (step > steps) {
        clearInterval(interval);
        setStats({
          medicines: 11825,
          customers: 50000,
          orders: 125000,
          cities: 25
        });
      }
    }, stepDuration);
  };

  return (
    <div className="homepage">
      {/* Animated Background Particles */}
      <div className="particles-container">
        {[...Array(50)].map((_, i) => (
          <div
            key={i}
            className="particle"
            style={{
              left: `${Math.random() * 100}%`,
              animationDelay: `${Math.random() * 20}s`,
              animationDuration: `${15 + Math.random() * 10}s`
            }}
          />
        ))}
      </div>

      {/* Navbar */}
      <Navbar />

      {/* Hero Section with Advanced Animations */}
      <section ref={heroRef} className="hero-advanced" data-animate id="hero">
        <div className="hero-background">
          <div className="floating-shapes">
            {[...Array(6)].map((_, i) => (
              <div
                key={i}
                className={`floating-shape shape-${i + 1}`}
                style={{
                  transform: `translate(${mousePosition.x * 0.02}px, ${mousePosition.y * 0.02}px)`
                }}
              />
            ))}
          </div>
        </div>

        <div className="hero-content">
          <div className="hero-text">
            <h1 className="hero-title">
              <span className="title-line">Welcome to</span>
              <span className="title-highlight">AR Pharmacy</span>
              <span className="title-subtitle">Your Health, Our Priority</span>
            </h1>
            <p className="hero-description">
              Experience the future of healthcare with our AI-powered medicine recommendations,
              instant delivery, and 24/7 expert consultation.
            </p>
            <div className="hero-buttons">
              <Link to="/medicines" className="btn-primary-glow">
                <span>Explore Medicines</span>
                <div className="btn-glow"></div>
              </Link>
              <Link to="/upload-prescription" className="btn-secondary-outline">
                <span>Upload Prescription</span>
              </Link>
            </div>
          </div>

          <div className="hero-visual">
            <div className="medicine-showcase">
              <div className="showcase-card card-1">
                <div className="card-icon">💊</div>
                <span>11,825+ Medicines</span>
              </div>
              <div className="showcase-card card-2">
                <div className="card-icon">🚀</div>
                <span>Fast Delivery</span>
              </div>
              <div className="showcase-card card-3">
                <div className="card-icon">🤖</div>
                <span>AI Assistant</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="stats-section" data-animate id="stats">
        <div className="stats-container">
          <div className="stat-item">
            <div className="stat-number">{stats.medicines.toLocaleString()}+</div>
            <div className="stat-label">Medicines Available</div>
          </div>
          <div className="stat-item">
            <div className="stat-number">{stats.customers.toLocaleString()}+</div>
            <div className="stat-label">Happy Customers</div>
          </div>
          <div className="stat-item">
            <div className="stat-number">{stats.orders.toLocaleString()}+</div>
            <div className="stat-label">Orders Delivered</div>
          </div>
          <div className="stat-item">
            <div className="stat-number">{stats.cities}+</div>
            <div className="stat-label">Cities Covered</div>
          </div>
        </div>
      </section>

      {/* Features Section with Advanced Animations */}
      <section className="features-advanced" data-animate id="features">
        <div className="features-header">
          <h2>Why Choose AR Pharmacy?</h2>
          <p>Experience healthcare like never before with our cutting-edge services</p>
        </div>

        <div className="features-grid">
          <div className="feature-card-advanced" data-tilt>
            <div className="feature-icon">
              <div className="icon-wrapper">
                <span className="icon">🚀</span>
                <div className="icon-bg"></div>
              </div>
            </div>
            <h3>Lightning Fast Delivery</h3>
            <p>Get your medicines delivered within 30 minutes in major cities. Our express delivery network ensures you never wait.</p>
            <div className="feature-stats">
              <span className="stat">30 min</span>
              <span className="stat-label">Average Delivery</span>
            </div>
          </div>

          <div className="feature-card-advanced" data-tilt>
            <div className="feature-icon">
              <div className="icon-wrapper">
                <span className="icon">🤖</span>
                <div className="icon-bg"></div>
              </div>
            </div>
            <h3>AI-Powered Assistant</h3>
            <p>Our intelligent chatbot helps you find the right medicines based on your symptoms with 95% accuracy.</p>
            <div className="feature-stats">
              <span className="stat">11,825+</span>
              <span className="stat-label">Medicines Database</span>
            </div>
          </div>

          <div className="feature-card-advanced" data-tilt>
            <div className="feature-icon">
              <div className="icon-wrapper">
                <span className="icon">🛡️</span>
                <div className="icon-bg"></div>
              </div>
            </div>
            <h3>100% Authentic</h3>
            <p>All medicines are sourced directly from licensed manufacturers with proper quality certifications.</p>
            <div className="feature-stats">
              <span className="stat">100%</span>
              <span className="stat-label">Genuine Products</span>
            </div>
          </div>

          <div className="feature-card-advanced" data-tilt>
            <div className="feature-icon">
              <div className="icon-wrapper">
                <span className="icon">💬</span>
                <div className="icon-bg"></div>
              </div>
            </div>
            <h3>Expert Consultation</h3>
            <p>Connect with licensed pharmacists and doctors 24/7 for professional medical advice and guidance.</p>
            <div className="feature-stats">
              <span className="stat">24/7</span>
              <span className="stat-label">Expert Support</span>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Medicines Section with Enhanced Design */}
      <section className="featured-medicines-advanced" data-animate id="medicines">
        <div className="medicines-header">
          <h2>Featured Medicines</h2>
          <p>Discover our most popular and trusted medicines</p>
        </div>

        {loading ? (
          <div className="loading-advanced">
            <div className="loading-animation">
              <div className="pill pill-1"></div>
              <div className="pill pill-2"></div>
              <div className="pill pill-3"></div>
            </div>
            <p>Loading amazing medicines for you...</p>
          </div>
        ) : (
          <div className="medicines-carousel">
            <div className="medicines-grid-advanced">
              {featuredMedicines.map((medicine, index) => (
                <div
                  key={medicine._id}
                  className="medicine-card-advanced"
                  style={{ animationDelay: `${index * 0.1}s` }}
                >
                  <div className="card-glow"></div>
                  <div className="medicine-image-advanced">
                    <img
                      src={medicine.primaryImage || medicine.images?.[0]?.url || 'https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?w=400'}
                      alt={medicine.name}
                      onError={(e) => {
                        e.target.src = 'https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?w=400';
                      }}
                    />
                    <div className="image-overlay">
                      <Link to={`/medicine/${medicine._id}`} className="quick-view-btn">
                        Quick View
                      </Link>
                    </div>
                  </div>

                  <div className="medicine-info-advanced">
                    <div className="medicine-category-badge">{medicine.category}</div>
                    <h3>{medicine.name}</h3>

                    <div className="medicine-rating">
                      {[...Array(5)].map((_, i) => (
                        <span
                          key={i}
                          className={`star ${i < Math.floor(medicine.ratings?.average || 4) ? 'filled' : ''}`}
                        >
                          ⭐
                        </span>
                      ))}
                      <span className="rating-text">({medicine.ratings?.count || 0})</span>
                    </div>

                    <div className="medicine-price-advanced">
                      <span className="current-price">₨{medicine.pricing.sellingPrice}</span>
                      {medicine.pricing.mrp > medicine.pricing.sellingPrice && (
                        <>
                          <span className="original-price">₨{medicine.pricing.mrp}</span>
                          <span className="discount-badge">
                            {Math.round(((medicine.pricing.mrp - medicine.pricing.sellingPrice) / medicine.pricing.mrp) * 100)}% OFF
                          </span>
                        </>
                      )}
                    </div>

                    <div className="medicine-actions">
                      <Link to={`/medicine/${medicine._id}`} className="btn-view-details">
                        View Details
                      </Link>
                      <button className="btn-add-cart">
                        Add to Cart
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="section-footer-advanced">
          <Link to="/medicines" className="view-all-btn-advanced">
            <span>Explore All Medicines</span>
            <div className="btn-arrow">→</div>
          </Link>
        </div>
      </section>

      {/* Call to Action Section */}
      <section className="cta-section" data-animate id="cta">
        <div className="cta-content">
          <h2>Ready to Experience the Future of Healthcare?</h2>
          <p>Join thousands of satisfied customers who trust AR Pharmacy for their health needs</p>
          <div className="cta-buttons">
            <Link to="/signup" className="cta-btn-primary">
              Get Started Today
            </Link>
            <Link to="/contact" className="cta-btn-secondary">
              Contact Us
            </Link>
          </div>
        </div>
        <div className="cta-visual">
          <div className="floating-pills">
            <div className="pill-float pill-1">💊</div>
            <div className="pill-float pill-2">🩺</div>
            <div className="pill-float pill-3">⚕️</div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <Footer />
    </div>
  );
};

export default Homepage;
