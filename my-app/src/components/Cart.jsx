import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Navbar from '../Navbar';
import Footer from '../Footer';
import { FaTrash, FaPlus, FaMinus, FaShoppingCart } from 'react-icons/fa';
import './Cart.css';

const Cart = () => {
  const [cart, setCart] = useState(null);
  const [totals, setTotals] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    fetchCart();
  }, []);

  const fetchCart = async () => {
    try {
      const token = localStorage.getItem('token');
      if (!token) {
        navigate('/login');
        return;
      }

      const response = await fetch('http://localhost:5000/api/cart', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.ok) {
        const data = await response.json();
        setCart(data.data.cart);
        setTotals(data.data.totals);
      } else {
        setError('Failed to fetch cart');
      }
    } catch (error) {
      setError('Error fetching cart');
      console.error('Error:', error);
    } finally {
      setLoading(false);
    }
  };

  const updateQuantity = async (medicineId, quantity) => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch('http://localhost:5000/api/cart/update', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ medicineId, quantity })
      });

      if (response.ok) {
        fetchCart(); // Refresh cart
      } else {
        const data = await response.json();
        alert(data.error || 'Failed to update cart');
      }
    } catch (error) {
      console.error('Error updating cart:', error);
      alert('Error updating cart');
    }
  };

  const removeItem = async (medicineId) => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`http://localhost:5000/api/cart/remove/${medicineId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.ok) {
        fetchCart(); // Refresh cart
      } else {
        const data = await response.json();
        alert(data.error || 'Failed to remove item');
      }
    } catch (error) {
      console.error('Error removing item:', error);
      alert('Error removing item');
    }
  };

  const clearCart = async () => {
    if (!window.confirm('Are you sure you want to clear your cart?')) return;

    try {
      const token = localStorage.getItem('token');
      const response = await fetch('http://localhost:5000/api/cart/clear', {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.ok) {
        fetchCart(); // Refresh cart
      } else {
        const data = await response.json();
        alert(data.error || 'Failed to clear cart');
      }
    } catch (error) {
      console.error('Error clearing cart:', error);
      alert('Error clearing cart');
    }
  };

  if (loading) {
    return (
      <div className="cart-page">
        <Navbar />
        <div className="cart-container">
          <div className="loading-state">
            <div className="spinner"></div>
            <p>Loading cart...</p>
          </div>
        </div>
        <Footer />
      </div>
    );
  }

  if (error) {
    return (
      <div className="cart-page">
        <Navbar />
        <div className="cart-container">
          <div className="error-state">
            <p>{error}</p>
            <button onClick={fetchCart}>Try Again</button>
          </div>
        </div>
        <Footer />
      </div>
    );
  }

  return (
    <div className="cart-page">
      <Navbar />
      
      <div className="cart-container">
        <div className="cart-header">
          <h1><FaShoppingCart /> Shopping Cart</h1>
          {cart && cart.items.length > 0 && (
            <button onClick={clearCart} className="clear-cart-btn">
              Clear Cart
            </button>
          )}
        </div>

        {!cart || cart.items.length === 0 ? (
          <div className="empty-cart">
            <FaShoppingCart size={64} />
            <h2>Your cart is empty</h2>
            <p>Add some medicines to get started</p>
            <Link to="/medicines" className="continue-shopping-btn">
              Continue Shopping
            </Link>
          </div>
        ) : (
          <div className="cart-content">
            <div className="cart-items">
              {cart.items.map(item => (
                <div key={item._id} className="cart-item">
                  <div className="item-image">
                    <img 
                      src={item.medicine.images?.[0]?.url || '/placeholder-medicine.jpg'} 
                      alt={item.medicine.name}
                      onError={(e) => {
                        e.target.src = '/placeholder-medicine.jpg';
                      }}
                    />
                  </div>
                  
                  <div className="item-details">
                    <h3>
                      <Link to={`/medicine/${item.medicine._id}`}>
                        {item.medicine.name}
                      </Link>
                    </h3>
                    <p className="item-price">₨{item.medicine.pricing.sellingPrice}</p>
                    {item.medicine.pricing.mrp > item.medicine.pricing.sellingPrice && (
                      <p className="item-original-price">₨{item.medicine.pricing.mrp}</p>
                    )}
                  </div>
                  
                  <div className="item-quantity">
                    <button 
                      onClick={() => updateQuantity(item.medicine._id, item.quantity - 1)}
                      disabled={item.quantity <= 1}
                    >
                      <FaMinus />
                    </button>
                    <span>{item.quantity}</span>
                    <button 
                      onClick={() => updateQuantity(item.medicine._id, item.quantity + 1)}
                      disabled={item.quantity >= item.medicine.inventory.stock}
                    >
                      <FaPlus />
                    </button>
                  </div>
                  
                  <div className="item-total">
                    ₨{(item.medicine.pricing.sellingPrice * item.quantity).toFixed(2)}
                  </div>
                  
                  <button 
                    onClick={() => removeItem(item.medicine._id)}
                    className="remove-item-btn"
                  >
                    <FaTrash />
                  </button>
                </div>
              ))}
            </div>

            <div className="cart-summary">
              <h3>Order Summary</h3>
              
              <div className="summary-row">
                <span>Subtotal ({cart.totalItems} items)</span>
                <span>₨{totals.subtotal.toFixed(2)}</span>
              </div>
              
              {totals.totalDiscount > 0 && (
                <div className="summary-row discount">
                  <span>Discount</span>
                  <span>-₨{totals.totalDiscount.toFixed(2)}</span>
                </div>
              )}
              
              <div className="summary-row">
                <span>Delivery Fee</span>
                <span>{totals.subtotal > 1000 ? 'FREE' : '₨50'}</span>
              </div>
              
              <div className="summary-row total">
                <span>Total</span>
                <span>₨{(totals.total + (totals.subtotal > 1000 ? 0 : 50)).toFixed(2)}</span>
              </div>
              
              <Link to="/checkout" className="checkout-btn">
                Proceed to Checkout
              </Link>
              
              <Link to="/medicines" className="continue-shopping-link">
                Continue Shopping
              </Link>
            </div>
          </div>
        )}
      </div>
      
      <Footer />
    </div>
  );
};

export default Cart;
