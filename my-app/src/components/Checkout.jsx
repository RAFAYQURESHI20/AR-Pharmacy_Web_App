import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Navbar from '../Navbar';
import Footer from '../Footer';
import './Checkout.css';

const Checkout = () => {
  const [cart, setCart] = useState(null);
  const [totals, setTotals] = useState(null);
  const [loading, setLoading] = useState(true);
  const [orderLoading, setOrderLoading] = useState(false);
  const [shippingAddress, setShippingAddress] = useState({
    name: '',
    phone: '',
    street: '',
    city: '',
    state: '',
    zipCode: '',
    country: 'Pakistan'
  });
  const [paymentMethod, setPaymentMethod] = useState('cash');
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

        if (!data.data.cart || data.data.cart.items.length === 0) {
          navigate('/cart');
        }
      } else {
        navigate('/login');
      }
    } catch (error) {
      console.error('Error fetching cart:', error);
      navigate('/cart');
    } finally {
      setLoading(false);
    }
  };

  const handleAddressChange = (field, value) => {
    setShippingAddress(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handlePlaceOrder = async (e) => {
    e.preventDefault();
    setOrderLoading(true);

    // Validate form data before sending
    if (!shippingAddress.name.trim()) {
      alert('Please enter recipient name');
      setOrderLoading(false);
      return;
    }
    if (!shippingAddress.phone.trim()) {
      alert('Please enter phone number');
      setOrderLoading(false);
      return;
    }
    if (!shippingAddress.street.trim()) {
      alert('Please enter street address');
      setOrderLoading(false);
      return;
    }
    if (!shippingAddress.city.trim()) {
      alert('Please enter city');
      setOrderLoading(false);
      return;
    }
    if (!shippingAddress.state.trim()) {
      alert('Please enter state');
      setOrderLoading(false);
      return;
    }
    if (!shippingAddress.zipCode.trim()) {
      alert('Please enter ZIP code');
      setOrderLoading(false);
      return;
    }

    try {
      const token = localStorage.getItem('token');
      const orderData = {
        shippingAddress: {
          name: shippingAddress.name.trim(),
          phone: shippingAddress.phone.trim(),
          street: shippingAddress.street.trim(),
          city: shippingAddress.city.trim(),
          state: shippingAddress.state.trim(),
          zipCode: shippingAddress.zipCode.trim(),
          country: shippingAddress.country || 'Pakistan'
        },
        paymentInfo: {
          method: paymentMethod
        }
      };

      console.log('Sending order data:', orderData);

      const response = await fetch('http://localhost:5000/api/orders', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(orderData)
      });

      console.log('Order response status:', response.status);

      if (response.ok) {
        const data = await response.json();
        console.log('Order success:', data);
        alert('Order placed successfully!');
        navigate(`/orders`);
      } else {
        const errorData = await response.json();
        console.error('Order error:', errorData);

        if (errorData.details && errorData.details.length > 0) {
          const errorMessages = errorData.details.map(detail => detail.msg).join(', ');
          alert(`Validation errors: ${errorMessages}`);
        } else {
          alert(errorData.error || 'Failed to place order');
        }
      }
    } catch (error) {
      console.error('Error placing order:', error);
      alert('Network error. Please check your connection and try again.');
    } finally {
      setOrderLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="checkout-page">
        <Navbar />
        <div className="checkout-container">
          <div className="loading-state">
            <div className="spinner"></div>
            <p>Loading checkout...</p>
          </div>
        </div>
        <Footer />
      </div>
    );
  }

  const deliveryFee = totals.subtotal > 1000 ? 0 : 50;
  const finalTotal = totals.total + deliveryFee;

  return (
    <div className="checkout-page">
      <Navbar />

      <div className="checkout-container">
        <h1>Checkout</h1>

        <div className="checkout-content">
          <div className="checkout-form">
            <form onSubmit={handlePlaceOrder}>
              <div className="form-section">
                <h2>Shipping Address</h2>
                <div className="form-grid">
                  <input
                    type="text"
                    placeholder="Full Name"
                    required
                    value={shippingAddress.name}
                    onChange={(e) => handleAddressChange('name', e.target.value)}
                  />
                  <input
                    type="tel"
                    placeholder="Phone Number"
                    required
                    value={shippingAddress.phone}
                    onChange={(e) => handleAddressChange('phone', e.target.value)}
                  />
                  <input
                    type="text"
                    placeholder="Street Address"
                    required
                    className="full-width"
                    value={shippingAddress.street}
                    onChange={(e) => handleAddressChange('street', e.target.value)}
                  />
                  <input
                    type="text"
                    placeholder="City"
                    required
                    value={shippingAddress.city}
                    onChange={(e) => handleAddressChange('city', e.target.value)}
                  />
                  <input
                    type="text"
                    placeholder="State"
                    required
                    value={shippingAddress.state}
                    onChange={(e) => handleAddressChange('state', e.target.value)}
                  />
                  <input
                    type="text"
                    placeholder="ZIP Code"
                    required
                    value={shippingAddress.zipCode}
                    onChange={(e) => handleAddressChange('zipCode', e.target.value)}
                  />
                </div>
              </div>

              <div className="form-section">
                <h2>Payment Method</h2>
                <div className="payment-methods">
                  <label className="payment-option">
                    <input
                      type="radio"
                      name="payment"
                      value="cash"
                      checked={paymentMethod === 'cash'}
                      onChange={(e) => setPaymentMethod(e.target.value)}
                    />
                    <span>Cash on Delivery</span>
                  </label>
                  <label className="payment-option">
                    <input
                      type="radio"
                      name="payment"
                      value="card"
                      checked={paymentMethod === 'card'}
                      onChange={(e) => setPaymentMethod(e.target.value)}
                    />
                    <span>Credit/Debit Card</span>
                  </label>
                  <label className="payment-option">
                    <input
                      type="radio"
                      name="payment"
                      value="bank_transfer"
                      checked={paymentMethod === 'bank_transfer'}
                      onChange={(e) => setPaymentMethod(e.target.value)}
                    />
                    <span>Bank Transfer</span>
                  </label>
                </div>
              </div>

              <button type="submit" className="place-order-btn" disabled={orderLoading}>
                {orderLoading ? 'Placing Order...' : `Place Order - ₨${finalTotal.toFixed(2)}`}
              </button>
            </form>
          </div>

          <div className="order-summary">
            <h2>Order Summary</h2>

            <div className="order-items">
              {cart.items.map(item => (
                <div key={item._id} className="order-item">
                  <img
                    src={item.medicine.images?.[0]?.url || '/placeholder-medicine.jpg'}
                    alt={item.medicine.name}
                  />
                  <div className="item-details">
                    <h4>{item.medicine.name}</h4>
                    <p>Qty: {item.quantity}</p>
                  </div>
                  <div className="item-price">
                    ₨{(item.medicine.pricing.sellingPrice * item.quantity).toFixed(2)}
                  </div>
                </div>
              ))}
            </div>

            <div className="summary-totals">
              <div className="summary-row">
                <span>Subtotal</span>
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
                <span>{deliveryFee === 0 ? 'FREE' : `₨${deliveryFee}`}</span>
              </div>
              <div className="summary-row total">
                <span>Total</span>
                <span>₨{finalTotal.toFixed(2)}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <Footer />
    </div>
  );
};

export default Checkout;
