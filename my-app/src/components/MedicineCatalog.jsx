import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useSearchParams, Link } from 'react-router-dom';
import PropTypes from 'prop-types';
import Navbar from '../Navbar';
import Footer from '../Footer';
import { FaSearch, FaFilter, FaShoppingCart, FaStar, FaHeart } from 'react-icons/fa';
import './MedicineCatalog.css';

// MedicineCard Component
const MedicineCard = ({ medicine, onAddToCart }) => (
  <div className="medicine-card">
    <div className="medicine-image">
      <img
        src={medicine.primaryImage || medicine.images?.[0]?.url || 'https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?w=400'}
        alt={medicine.name}
        onError={(e) => {
          e.target.src = 'https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?w=400';
        }}
      />
      <button className="wishlist-btn">
        <FaHeart />
      </button>
    </div>

    <div className="medicine-info">
      <h3 className="medicine-name">
        <Link to={`/medicine/${medicine._id}`}>{medicine.name}</Link>
      </h3>

      <div className="medicine-category">{medicine.category}</div>

      <div className="medicine-rating">
        <div className="stars">
          {[...Array(5)].map((_, i) => (
            <FaStar
              key={`star-${i}`}
              className={i < Math.floor(medicine.ratings.average) ? 'filled' : ''}
            />
          ))}
        </div>
        <span className="rating-text">
          {medicine.ratings.average} ({medicine.ratings.count} reviews)
        </span>
      </div>

      <div className="medicine-price">
        <span className="current-price">₨{medicine.pricing.sellingPrice}</span>
        {medicine.pricing.mrp > medicine.pricing.sellingPrice && (
          <>
            <span className="original-price">₨{medicine.pricing.mrp}</span>
            <span className="discount">
              {Math.round(((medicine.pricing.mrp - medicine.pricing.sellingPrice) / medicine.pricing.mrp) * 100)}% OFF
            </span>
          </>
        )}
      </div>

      <div className="medicine-stock">
        {medicine.inventory.stock > 0 ? (
          <span className="in-stock">In Stock ({medicine.inventory.stock})</span>
        ) : (
          <span className="out-of-stock">Out of Stock</span>
        )}
      </div>

      {medicine.prescriptionRequired && (
        <div className="prescription-required">
          Prescription Required
        </div>
      )}

      <div className="medicine-actions">
        <button
          className="add-to-cart-btn"
          onClick={() => onAddToCart(medicine._id)}
          disabled={medicine.inventory.stock === 0}
        >
          <FaShoppingCart />
          Add to Cart
        </button>
        <Link to={`/medicine/${medicine._id}`} className="view-details-btn">
          View Details
        </Link>
      </div>
    </div>
  </div>
);

MedicineCard.propTypes = {
  medicine: PropTypes.shape({
    _id: PropTypes.string.isRequired,
    name: PropTypes.string.isRequired,
    category: PropTypes.string.isRequired,
    primaryImage: PropTypes.string,
    images: PropTypes.arrayOf(PropTypes.shape({
      url: PropTypes.string.isRequired
    })),
    ratings: PropTypes.shape({
      average: PropTypes.number.isRequired,
      count: PropTypes.number.isRequired
    }).isRequired,
    pricing: PropTypes.shape({
      sellingPrice: PropTypes.number.isRequired,
      mrp: PropTypes.number.isRequired
    }).isRequired,
    inventory: PropTypes.shape({
      stock: PropTypes.number.isRequired
    }).isRequired,
    prescriptionRequired: PropTypes.bool.isRequired
  }).isRequired,
  onAddToCart: PropTypes.func.isRequired
};

const MedicineCatalog = () => {
  const { category } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  
  const [medicines, setMedicines] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filters, setFilters] = useState({
    search: searchParams.get('search') || '',
    category: category || searchParams.get('category') || '',
    minPrice: searchParams.get('minPrice') || '',
    maxPrice: searchParams.get('maxPrice') || '',
    inStock: searchParams.get('inStock') === 'true',
    prescriptionRequired: searchParams.get('prescriptionRequired') || '',
    sort: searchParams.get('sort') || 'rating'
  });
  const [pagination, setPagination] = useState({
    currentPage: 1,
    totalPages: 1,
    totalItems: 0
  });

  useEffect(() => {
    fetchCategories();
  }, []);

  const fetchMedicinesCallback = useCallback(async (page = 1) => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: page.toString(),
        limit: '20',
        ...filters
      });

      // Remove empty filters
      Object.keys(filters).forEach(key => {
        if (!filters[key] || filters[key] === '') {
          params.delete(key);
        }
      });

      const response = await fetch(`http://localhost:5000/api/medicines?${params}`);
      if (response.ok) {
        const data = await response.json();
        setMedicines(data.data);
        setPagination(data.pagination);
      } else {
        setError('Failed to fetch medicines');
      }
    } catch (error) {
      setError('Error fetching medicines');
      console.error('Error:', error);
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    fetchMedicinesCallback();
  }, [fetchMedicinesCallback, category]);

  const fetchCategories = async () => {
    try {
      const response = await fetch('http://localhost:5000/api/medicines/categories');
      if (response.ok) {
        const data = await response.json();
        setCategories(data.data);
      }
    } catch (error) {
      console.error('Error fetching categories:', error);
    }
  };



  const handleFilterChange = (key, value) => {
    const newFilters = { ...filters, [key]: value };
    setFilters(newFilters);
    
    // Update URL params
    const newSearchParams = new URLSearchParams();
    Object.keys(newFilters).forEach(k => {
      if (newFilters[k] && newFilters[k] !== '') {
        newSearchParams.set(k, newFilters[k]);
      }
    });
    setSearchParams(newSearchParams);
  };

  const addToCart = async (medicineId) => {
    try {
      const token = localStorage.getItem('token');
      if (!token) {
        alert('Please login to add items to cart');
        return;
      }

      console.log('Adding to cart:', { medicineId, token: token ? 'exists' : 'missing' });

      const response = await fetch('http://localhost:5000/api/cart/add', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          medicineId,
          quantity: 1
        })
      });

      console.log('Add to cart response status:', response.status);

      if (response.ok) {
        const data = await response.json();
        console.log('Add to cart success:', data);
        alert('Item added to cart successfully!');
        // Update cart count in navbar
        window.dispatchEvent(new Event('cartUpdated'));
      } else {
        const errorData = await response.json();
        console.error('Add to cart error:', errorData);
        alert(errorData.error || 'Failed to add item to cart');
      }
    } catch (error) {
      console.error('Error adding to cart:', error);
      alert('Network error. Please check your connection and try again.');
    }
  };



  return (
    <div className="medicine-catalog-page">
      <Navbar />
      
      <div className="catalog-container">
        <div className="catalog-header">
          <h1>
            {category ? `${category} Medicines` : 'Medicine Catalog'}
          </h1>
          <p>Find the right medicine for your health needs</p>
        </div>

        <div className="catalog-content">
          {/* Filters Sidebar */}
          <div className="filters-sidebar">
            <h3><FaFilter /> Filters</h3>
            
            {/* Search */}
            <div className="filter-group">
              <label htmlFor="search-input">Search</label>
              <div className="search-input">
                <FaSearch />
                <input
                  id="search-input"
                  type="text"
                  placeholder="Search medicines..."
                  value={filters.search}
                  onChange={(e) => handleFilterChange('search', e.target.value)}
                />
              </div>
            </div>

            {/* Categories */}
            <div className="filter-group">
              <label htmlFor="category-select">Category</label>
              <select
                id="category-select"
                value={filters.category}
                onChange={(e) => handleFilterChange('category', e.target.value)}
              >
                <option value="">All Categories</option>
                {categories.map(cat => (
                  <option key={cat.name} value={cat.name}>
                    {cat.name} ({cat.count})
                  </option>
                ))}
              </select>
            </div>

            {/* Price Range */}
            <div className="filter-group">
              <label htmlFor="min-price">Price Range</label>
              <div className="price-inputs">
                <input
                  id="min-price"
                  type="number"
                  placeholder="Min"
                  value={filters.minPrice}
                  onChange={(e) => handleFilterChange('minPrice', e.target.value)}
                />
                <span>to</span>
                <input
                  id="max-price"
                  type="number"
                  placeholder="Max"
                  value={filters.maxPrice}
                  onChange={(e) => handleFilterChange('maxPrice', e.target.value)}
                />
              </div>
            </div>

            {/* Stock Filter */}
            <div className="filter-group">
              <label className="checkbox-label">
                <input
                  type="checkbox"
                  checked={filters.inStock}
                  onChange={(e) => handleFilterChange('inStock', e.target.checked)}
                />
                <span>In Stock Only</span>
              </label>
            </div>

            {/* Prescription Filter */}
            <div className="filter-group">
              <label htmlFor="prescription-select">Prescription</label>
              <select
                id="prescription-select"
                value={filters.prescriptionRequired}
                onChange={(e) => handleFilterChange('prescriptionRequired', e.target.value)}
              >
                <option value="">All</option>
                <option value="true">Prescription Required</option>
                <option value="false">No Prescription</option>
              </select>
            </div>
          </div>

          {/* Main Content */}
          <div className="catalog-main">
            {/* Sort and Results Info */}
            <div className="catalog-controls">
              <div className="results-info">
                {pagination.totalItems} medicines found
              </div>
              
              <div className="sort-controls">
                <label htmlFor="sort-select">Sort by:</label>
                <select
                  id="sort-select"
                  value={filters.sort}
                  onChange={(e) => handleFilterChange('sort', e.target.value)}
                >
                  <option value="rating">Rating</option>
                  <option value="price">Price: Low to High</option>
                  <option value="name">Name</option>
                  <option value="sales">Popularity</option>
                  <option value="newest">Newest</option>
                </select>
              </div>
            </div>

            {/* Loading State */}
            {loading && (
              <div className="loading-state">
                <div className="spinner"></div>
                <p>Loading medicines...</p>
              </div>
            )}

            {/* Error State */}
            {error && (
              <div className="error-state">
                <p>{error}</p>
                <button onClick={() => fetchMedicinesCallback()}>Try Again</button>
              </div>
            )}

            {/* Medicines Grid */}
            {!loading && !error && (
              <>
                <div className="medicines-grid">
                  {medicines.map(medicine => (
                    <MedicineCard key={medicine._id} medicine={medicine} onAddToCart={addToCart} />
                  ))}
                </div>

                {/* Pagination */}
                {pagination.totalPages > 1 && (
                  <div className="pagination">
                    <button
                      onClick={() => fetchMedicinesCallback(pagination.currentPage - 1)}
                      disabled={pagination.currentPage === 1}
                    >
                      Previous
                    </button>

                    <span className="page-info">
                      Page {pagination.currentPage} of {pagination.totalPages}
                    </span>

                    <button
                      onClick={() => fetchMedicinesCallback(pagination.currentPage + 1)}
                      disabled={pagination.currentPage === pagination.totalPages}
                    >
                      Next
                    </button>
                  </div>
                )}
              </>
            )}

            {/* No Results */}
            {!loading && !error && medicines.length === 0 && (
              <div className="no-results">
                <h3>No medicines found</h3>
                <p>Try adjusting your filters or search terms</p>
              </div>
            )}
          </div>
        </div>
      </div>
      
      <Footer />
    </div>
  );
};

export default MedicineCatalog;
