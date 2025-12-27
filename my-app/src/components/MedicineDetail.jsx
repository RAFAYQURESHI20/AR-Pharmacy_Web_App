import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import Navbar from '../Navbar';
import Footer from '../Footer';
import { FaShoppingCart, FaStar, FaHeart, FaShare, FaCheck, FaExclamationTriangle } from 'react-icons/fa';
import './MedicineDetail.css';

const MedicineDetail = () => {
  const { id } = useParams();
  const [medicine, setMedicine] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [activeTab, setActiveTab] = useState('description');

  useEffect(() => {
    fetchMedicine();
  }, [id]);

  const fetchMedicine = async () => {
    try {
      const response = await fetch(`http://localhost:5000/api/medicines/${id}`);
      if (response.ok) {
        const data = await response.json();
        setMedicine(data.data);
      } else {
        setError('Medicine not found');
      }
    } catch (error) {
      setError('Error fetching medicine details');
      console.error('Error:', error);
    } finally {
      setLoading(false);
    }
  };

  const addToCart = async () => {
    try {
      const token = localStorage.getItem('token');
      if (!token) {
        alert('Please login to add items to cart');
        return;
      }

      console.log('Adding to cart from detail page:', { medicineId: id, quantity, token: token ? 'exists' : 'missing' });

      const response = await fetch('http://localhost:5000/api/cart/add', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          medicineId: id,
          quantity: quantity
        })
      });

      console.log('Add to cart response status:', response.status);

      if (response.ok) {
        const data = await response.json();
        console.log('Add to cart success:', data);
        alert('Item added to cart successfully!');
        // Trigger cart update event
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

  if (loading) {
    return (
      <div className="medicine-detail-page">
        <Navbar />
        <div className="detail-container">
          <div className="loading-state">
            <div className="spinner"></div>
            <p>Loading medicine details...</p>
          </div>
        </div>
        <Footer />
      </div>
    );
  }

  if (error || !medicine) {
    return (
      <div className="medicine-detail-page">
        <Navbar />
        <div className="detail-container">
          <div className="error-state">
            <p>{error}</p>
            <Link to="/medicines">Back to Medicines</Link>
          </div>
        </div>
        <Footer />
      </div>
    );
  }

  return (
    <div className="medicine-detail-page">
      <Navbar />
      
      <div className="detail-container">
        {/* Breadcrumb */}
        <div className="breadcrumb">
          <Link to="/">Home</Link>
          <span>/</span>
          <Link to="/medicines">Medicines</Link>
          <span>/</span>
          <Link to={`/medicines/category/${medicine.category}`}>{medicine.category}</Link>
          <span>/</span>
          <span>{medicine.name}</span>
        </div>

        <div className="medicine-detail">
          {/* Medicine Images */}
          <div className="medicine-images">
            <div className="main-image">
              <img
                src={medicine.primaryImage || medicine.images?.[0]?.url || 'https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?w=400'}
                alt={medicine.name}
                onError={(e) => {
                  e.target.src = 'https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?w=400';
                }}
              />
            </div>
            {medicine.images && medicine.images.length > 1 && (
              <div className="thumbnail-images">
                {medicine.images.map((image, index) => (
                  <img
                    key={`thumb-${image.url}-${index}`}
                    src={image.url || 'https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?w=400'}
                    alt={`${medicine.name} ${index + 1}`}
                    className="thumbnail"
                    onError={(e) => {
                      e.target.src = 'https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?w=400';
                    }}
                  />
                ))}
              </div>
            )}
          </div>

          {/* Medicine Info */}
          <div className="medicine-info">
            <h1>{medicine.name}</h1>
            {medicine.genericName && (
              <p className="generic-name">Generic: {medicine.genericName}</p>
            )}
            
            <div className="medicine-rating">
              <div className="stars">
                {[...Array(5)].map((_, i) => (
                  <FaStar
                    key={`star-${medicine._id}-${i}`}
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

            <div className="medicine-availability">
              {medicine.inventory.stock > 0 ? (
                <div className="in-stock">
                  <FaCheck /> In Stock ({medicine.inventory.stock} available)
                </div>
              ) : (
                <div className="out-of-stock">
                  <FaExclamationTriangle /> Out of Stock
                </div>
              )}
            </div>

            {medicine.prescriptionRequired && (
              <div className="prescription-required">
                <FaExclamationTriangle />
                Prescription Required
              </div>
            )}

            <div className="medicine-category">
              Category: <Link to={`/medicines/category/${medicine.category}`}>{medicine.category}</Link>
            </div>

            {/* Quantity and Add to Cart */}
            <div className="purchase-section">
              <div className="quantity-selector">
                <label htmlFor="quantity-input">Quantity:</label>
                <div className="quantity-controls">
                  <button 
                    onClick={() => setQuantity(Math.max(1, quantity - 1))}
                    disabled={quantity <= 1}
                  >
                    -
                  </button>
                  <span id="quantity-input">{quantity}</span>
                  <button 
                    onClick={() => setQuantity(Math.min(medicine.inventory.stock, quantity + 1))}
                    disabled={quantity >= medicine.inventory.stock}
                  >
                    +
                  </button>
                </div>
              </div>

              <div className="action-buttons">
                <button 
                  className="add-to-cart-btn"
                  onClick={addToCart}
                  disabled={medicine.inventory.stock === 0}
                >
                  <FaShoppingCart />
                  Add to Cart
                </button>
                
                <button className="wishlist-btn">
                  <FaHeart />
                </button>
                
                <button className="share-btn">
                  <FaShare />
                </button>
              </div>
            </div>

            {/* Key Information */}
            <div className="key-info">
              {medicine.dosage && (
                <div className="info-item">
                  <strong>Dosage Form:</strong> {medicine.dosage.form}
                </div>
              )}
              {medicine.manufacturer && (
                <div className="info-item">
                  <strong>Manufacturer:</strong> {medicine.manufacturer.name}
                </div>
              )}
              <div className="info-item">
                <strong>Category:</strong> {medicine.category}
              </div>
            </div>
          </div>
        </div>

        {/* Detailed Information Tabs */}
        <div className="medicine-tabs">
          <div className="tab-headers">
            <button 
              className={activeTab === 'description' ? 'active' : ''}
              onClick={() => setActiveTab('description')}
            >
              Description
            </button>
            <button 
              className={activeTab === 'dosage' ? 'active' : ''}
              onClick={() => setActiveTab('dosage')}
            >
              Dosage & Usage
            </button>
            <button 
              className={activeTab === 'ingredients' ? 'active' : ''}
              onClick={() => setActiveTab('ingredients')}
            >
              Ingredients
            </button>
            <button 
              className={activeTab === 'warnings' ? 'active' : ''}
              onClick={() => setActiveTab('warnings')}
            >
              Warnings
            </button>
          </div>

          <div className="tab-content">
            {activeTab === 'description' && (
              <div className="tab-panel">
                <h3>Description</h3>
                <p>{medicine.description}</p>
                
                <h4>Symptoms Treated</h4>
                <ul>
                  {medicine.symptoms.map((symptom, index) => (
                    <li key={`symptom-${medicine._id}-${index}`}>{symptom}</li>
                  ))}
                </ul>
              </div>
            )}

            {activeTab === 'dosage' && (
              <div className="tab-panel">
                <h3>Dosage & Usage</h3>
                {medicine.dosage && (
                  <>
                    <p><strong>Form:</strong> {medicine.dosage.form}</p>
                    <p><strong>Instructions:</strong> {medicine.dosage.instructions}</p>
                    <p><strong>Frequency:</strong> {medicine.dosage.frequency}</p>
                    <p><strong>Duration:</strong> {medicine.dosage.duration}</p>
                  </>
                )}
              </div>
            )}

            {activeTab === 'ingredients' && (
              <div className="tab-panel">
                <h3>Active Ingredients</h3>
                {medicine.composition?.activeIngredients ? (
                  <ul>
                    {medicine.composition.activeIngredients.map((ingredient, index) => (
                      <li key={`ingredient-${medicine._id}-${index}`}>
                        {ingredient.name} - {ingredient.quantity}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p>Ingredient information not available</p>
                )}
              </div>
            )}

            {activeTab === 'warnings' && (
              <div className="tab-panel">
                <h3>Warnings & Precautions</h3>
                
                {medicine.contraindications && medicine.contraindications.length > 0 && (
                  <>
                    <h4>Contraindications</h4>
                    <ul>
                      {medicine.contraindications.map((item, index) => (
                        <li key={`contra-${medicine._id}-${index}`}>{item}</li>
                      ))}
                    </ul>
                  </>
                )}

                {medicine.sideEffects && medicine.sideEffects.length > 0 && (
                  <>
                    <h4>Side Effects</h4>
                    <ul>
                      {medicine.sideEffects.map((effect, index) => (
                        <li key={`side-${medicine._id}-${index}`}>{effect}</li>
                      ))}
                    </ul>
                  </>
                )}

                {medicine.interactions && medicine.interactions.length > 0 && (
                  <>
                    <h4>Drug Interactions</h4>
                    <ul>
                      {medicine.interactions.map((interaction, index) => (
                        <li key={`interaction-${medicine._id}-${index}`}>{interaction}</li>
                      ))}
                    </ul>
                  </>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Related Medicines */}
        {medicine.relatedMedicines && medicine.relatedMedicines.length > 0 && (
          <div className="related-medicines">
            <h3>Related Medicines</h3>
            <div className="related-grid">
              {medicine.relatedMedicines.map(related => (
                <Link 
                  key={related._id} 
                  to={`/medicine/${related._id}`}
                  className="related-item"
                >
                  <img 
                    src={related.images?.[0]?.url || '/placeholder-medicine.jpg'} 
                    alt={related.name}
                  />
                  <h4>{related.name}</h4>
                  <p>₨{related.pricing.sellingPrice}</p>
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>
      
      <Footer />
    </div>
  );
};

export default MedicineDetail;
