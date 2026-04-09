import { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useCart } from "../context/CartContext";

// Add this line - use environment variable for API URL
const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';
// Add this line - for images (remove /api from the URL)
const MEDIA_BASE_URL = API_BASE_URL.replace('/api', '');

// Local fallback image
const FALLBACK_IMAGE = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='100' height='100' viewBox='0 0 100 100'%3E%3Crect width='100' height='100' fill='%23f0f0f0'/%3E%3Ctext x='50%25' y='50%25' text-anchor='middle' dy='.3em' fill='%23999' font-size='12'%3E🍕%3C/text%3E%3C/svg%3E";

function Cart() {
  const navigate = useNavigate();
  const { 
    cartItems, 
    cartSummary, 
    loading, 
    updateQuantity, 
    removeFromCart, 
    clearCart,
    refreshCart 
  } = useCart();
  
  const [updatingQuantity, setUpdatingQuantity] = useState({});
  const [removingItem, setRemovingItem] = useState({});
  const [toast, setToast] = useState({ show: false, message: "", type: "" });
  const [imageErrors, setImageErrors] = useState({});

  useEffect(() => {
    // Check if user is logged in
    const token = localStorage.getItem("access_token");
    const user = localStorage.getItem("user");
    
    if (!token || !user) {
      navigate("/login");
      return;
    }
    
    refreshCart();
  }, [navigate, refreshCart]);

  const showToast = (message, type = "success") => {
    setToast({ show: true, message, type });
    setTimeout(() => setToast({ show: false, message: "", type: "" }), 3000);
  };

  const handleUpdateQuantity = async (itemId, newQuantity, foodName) => {
    if (newQuantity < 1) {
      handleRemoveFromCart(itemId, foodName);
      return;
    }

    setUpdatingQuantity(prev => ({ ...prev, [itemId]: true }));
    const result = await updateQuantity(itemId, newQuantity);
    
    if (result.success) {
      showToast(`"${foodName}" quantity updated`, "success");
    } else {
      showToast("Failed to update quantity", "error");
    }
    
    setUpdatingQuantity(prev => ({ ...prev, [itemId]: false }));
  };

  const handleRemoveFromCart = async (itemId, foodName) => {
    setRemovingItem(prev => ({ ...prev, [itemId]: true }));
    const result = await removeFromCart(itemId);
    
    if (result.success) {
      showToast(`"${foodName}" removed from cart`, "info");
      window.dispatchEvent(new Event('refreshCart'));
    } else {
      showToast("Failed to remove item", "error");
    }
    
    setRemovingItem(prev => ({ ...prev, [itemId]: false }));
  };

  const handleClearCart = async () => {
    if (!window.confirm("Are you sure you want to clear your entire cart?")) {
      return;
    }
    
    const result = await clearCart();
    if (result.success) {
      showToast("Cart cleared successfully", "info");
      window.dispatchEvent(new Event('refreshCart'));
    } else {
      showToast("Failed to clear cart", "error");
    }
  };

  const handleImageError = (itemId) => {
    setImageErrors(prev => ({ ...prev, [itemId]: true }));
  };

  // ✅ Fixed getImageUrl function - uses MEDIA_BASE_URL (without /api)
  const getImageUrl = (item) => {
    if (imageErrors[item.id]) {
      return FALLBACK_IMAGE;
    }
    
    const imagePath = item.food_item?.image;
    if (imagePath) {
      if (imagePath.startsWith('http')) {
        // Replace localhost with production URL
        return imagePath.replace('http://localhost:8000', MEDIA_BASE_URL);
      }
      if (imagePath.startsWith('/media/')) {
        return `${MEDIA_BASE_URL}${imagePath}`;
      }
      return `${MEDIA_BASE_URL}/media/${imagePath}`;
    }
    
    return FALLBACK_IMAGE;
  };

  if (loading) {
    return (
      <div className="container mt-5">
        <div className="text-center py-5">
          <div className="spinner-border text-primary" role="status">
            <span className="visually-hidden">Loading...</span>
          </div>
          <p className="mt-3">Loading your cart...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="cart-container">
      {/* Toast Notification */}
      {toast.show && (
        <div className={`toast-notification ${toast.type}`}>
          <div className="toast-content">
            <i className={`fas ${toast.type === "success" ? "fa-check-circle" : toast.type === "info" ? "fa-info-circle" : "fa-exclamation-circle"} me-2`}></i>
            {toast.message}
          </div>
        </div>
      )}

      <div className="container my-5">
        {/* Page Header */}
        <div className="page-header">
          <h1 className="page-title">
            <i className="fas fa-shopping-cart text-primary me-3"></i>
            My Cart
          </h1>
          <p className="page-subtitle">Review your items before checkout</p>
        </div>

        {cartItems.length === 0 ? (
          <div className="empty-cart">
            <div className="empty-state">
              <i className="fas fa-shopping-cart empty-icon"></i>
              <h3>Your cart is empty</h3>
              <p>Looks like you haven't added any items to your cart yet.</p>
              <Link to="/menu" className="btn btn-primary btn-lg">
                <i className="fas fa-utensils me-2"></i>
                Browse Menu
              </Link>
            </div>
          </div>
        ) : (
          <div className="row">
            {/* Cart Items */}
            <div className="col-lg-8">
              <div className="cart-items-header">
                <h5>Cart Items ({cartItems.length})</h5>
                <button className="btn btn-outline-danger btn-sm" onClick={handleClearCart}>
                  <i className="fas fa-trash-alt me-2"></i>
                  Clear Cart
                </button>
              </div>

              {cartItems.map((item) => (
                <div key={item.id} className="cart-item">
                  <div className="cart-item-image">
                    <img
                      src={getImageUrl(item)}
                      alt={item.food_item?.name || "Food item"}
                      onError={() => handleImageError(item.id)}
                    />
                  </div>
                  
                  <div className="cart-item-details">
                    <h5 className="cart-item-name">{item.food_item?.name || "Food Item"}</h5>
                    <p className="cart-item-category">
                      <span className="badge bg-secondary">
                        {item.food_item?.category?.replace('_', ' ').toUpperCase() || "DISH"}
                      </span>
                    </p>
                    <p className="cart-item-price">
                      ₹{parseFloat(item.food_item?.price || 0).toFixed(2)}
                    </p>
                  </div>
                  
                  <div className="cart-item-quantity">
                    <label>Quantity:</label>
                    <div className="quantity-controls">
                      <button
                        className="quantity-btn"
                        onClick={() => handleUpdateQuantity(item.id, item.quantity - 1, item.food_item?.name)}
                        disabled={updatingQuantity[item.id]}
                      >
                        <i className="fas fa-minus"></i>
                      </button>
                      <span className="quantity-value">
                        {updatingQuantity[item.id] ? (
                          <div className="spinner-border spinner-border-sm" role="status">
                            <span className="visually-hidden">Updating...</span>
                          </div>
                        ) : (
                          item.quantity
                        )}
                      </span>
                      <button
                        className="quantity-btn"
                        onClick={() => handleUpdateQuantity(item.id, item.quantity + 1, item.food_item?.name)}
                        disabled={updatingQuantity[item.id]}
                      >
                        <i className="fas fa-plus"></i>
                      </button>
                    </div>
                  </div>
                  
                  <div className="cart-item-total">
                    <span>Total:</span>
                    <strong>
                      ₹{parseFloat(item.subtotal || (item.food_item?.price * item.quantity) || 0).toFixed(2)}
                    </strong>
                  </div>
                  
                  <button
                    className="cart-item-remove"
                    onClick={() => handleRemoveFromCart(item.id, item.food_item?.name)}
                    disabled={removingItem[item.id]}
                  >
                    {removingItem[item.id] ? (
                      <div className="spinner-border spinner-border-sm" role="status">
                        <span className="visually-hidden">Removing...</span>
                      </div>
                    ) : (
                      <i className="fas fa-times"></i>
                    )}
                  </button>
                </div>
              ))}
            </div>

            {/* Order Summary */}
            <div className="col-lg-4">
              <div className="order-summary">
                <h4 className="summary-title">Order Summary</h4>
                
                <div className="summary-details">
                  <div className="summary-row">
                    <span>Subtotal:</span>
                    <span>₹{parseFloat(cartSummary.subtotal || 0).toFixed(2)}</span>
                  </div>
                  
                  <div className="summary-row">
                    <span>CGST (2.5%):</span>
                    <span>₹{parseFloat(cartSummary.cgst || 0).toFixed(2)}</span>
                  </div>
                  
                  <div className="summary-row">
                    <span>SGST (2.5%):</span>
                    <span>₹{parseFloat(cartSummary.sgst || 0).toFixed(2)}</span>
                  </div>
                  
                  <div className="summary-divider"></div>
                  
                  <div className="summary-row total">
                    <span>Total Amount:</span>
                    <span>₹{parseFloat(cartSummary.total || 0).toFixed(2)}</span>
                  </div>
                </div>
                
                <button className="checkout-btn" onClick={() => navigate("/checkout")}>
                  <i className="fas fa-credit-card me-2"></i>
                  Proceed to Checkout
                </button>
                
                <Link to="/menu" className="continue-shopping">
                  <i className="fas fa-arrow-left me-2"></i>
                  Continue Shopping
                </Link>
              </div>
            </div>
          </div>
        )}
      </div>

      <style>{`
        .cart-container {
          min-height: 100vh;
          background: #f8f9fa;
          padding-top: 20px;
        }
        
        .toast-notification {
          position: fixed;
          top: 80px;
          right: 20px;
          z-index: 9999;
          min-width: 300px;
          padding: 15px 20px;
          border-radius: 8px;
          animation: slideInRight 0.3s ease;
          box-shadow: 0 4px 12px rgba(0,0,0,0.15);
        }
        
        .toast-notification.success {
          background-color: #28a745;
          color: white;
        }
        
        .toast-notification.error {
          background-color: #dc3545;
          color: white;
        }
        
        .toast-notification.info {
          background-color: #17a2b8;
          color: white;
        }
        
        .toast-content {
          display: flex;
          align-items: center;
          font-size: 14px;
        }
        
        .page-header {
          text-align: center;
          margin-bottom: 40px;
        }
        
        .page-title {
          font-size: 2rem;
          font-weight: 700;
          color: #333;
          margin-bottom: 10px;
        }
        
        .page-subtitle {
          font-size: 1rem;
          color: #666;
        }
        
        .empty-cart {
          text-align: center;
          padding: 60px 20px;
        }
        
        .empty-state {
          max-width: 500px;
          margin: 0 auto;
        }
        
        .empty-icon {
          font-size: 80px;
          color: #dc3545;
          margin-bottom: 20px;
        }
        
        .empty-state h3 {
          font-size: 28px;
          margin-bottom: 15px;
          color: #333;
        }
        
        .empty-state p {
          font-size: 16px;
          color: #666;
          margin-bottom: 30px;
        }
        
        .cart-items-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 20px;
          padding-bottom: 10px;
          border-bottom: 2px solid #e0e0e0;
        }
        
        .cart-items-header h5 {
          margin: 0;
          color: #333;
        }
        
        .cart-item {
          background: white;
          border-radius: 12px;
          padding: 20px;
          margin-bottom: 15px;
          display: flex;
          align-items: center;
          gap: 20px;
          box-shadow: 0 2px 8px rgba(0,0,0,0.05);
          transition: all 0.3s ease;
          position: relative;
        }
        
        .cart-item:hover {
          box-shadow: 0 4px 12px rgba(0,0,0,0.1);
        }
        
        .cart-item-image {
          width: 100px;
          height: 100px;
          border-radius: 8px;
          overflow: hidden;
          flex-shrink: 0;
          background: #f8f9fa;
        }
        
        .cart-item-image img {
          width: 100%;
          height: 100%;
          object-fit: cover;
        }
        
        .cart-item-details {
          flex: 2;
        }
        
        .cart-item-name {
          font-size: 18px;
          font-weight: 600;
          color: #333;
          margin-bottom: 8px;
        }
        
        .cart-item-category {
          margin-bottom: 8px;
        }
        
        .cart-item-price {
          font-size: 16px;
          color: #dc3545;
          font-weight: 600;
          margin: 0;
        }
        
        .cart-item-quantity {
          flex: 1;
          text-align: center;
        }
        
        .cart-item-quantity label {
          display: block;
          font-size: 12px;
          color: #666;
          margin-bottom: 5px;
        }
        
        .quantity-controls {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 10px;
        }
        
        .quantity-btn {
          width: 30px;
          height: 30px;
          border: 1px solid #ddd;
          background: white;
          border-radius: 50%;
          cursor: pointer;
          transition: all 0.3s ease;
        }
        
        .quantity-btn:hover:not(:disabled) {
          background: #667eea;
          color: white;
          border-color: #667eea;
        }
        
        .quantity-btn:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }
        
        .quantity-value {
          min-width: 30px;
          text-align: center;
          font-weight: 600;
        }
        
        .cart-item-total {
          flex: 1;
          text-align: right;
        }
        
        .cart-item-total span {
          display: block;
          font-size: 12px;
          color: #666;
          margin-bottom: 5px;
        }
        
        .cart-item-total strong {
          font-size: 18px;
          color: #dc3545;
        }
        
        .cart-item-remove {
          background: none;
          border: none;
          color: #999;
          cursor: pointer;
          transition: all 0.3s ease;
          width: 30px;
          height: 30px;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
        }
        
        .cart-item-remove:hover:not(:disabled) {
          background: #dc3545;
          color: white;
        }
        
        .cart-item-remove:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }
        
        .order-summary {
          background: white;
          border-radius: 12px;
          padding: 25px;
          box-shadow: 0 2px 8px rgba(0,0,0,0.05);
          position: sticky;
          top: 80px;
        }
        
        .summary-title {
          font-size: 20px;
          font-weight: 600;
          color: #333;
          margin-bottom: 20px;
          padding-bottom: 10px;
          border-bottom: 2px solid #f0f0f0;
        }
        
        .summary-details {
          margin-bottom: 25px;
        }
        
        .summary-row {
          display: flex;
          justify-content: space-between;
          padding: 10px 0;
          color: #666;
        }
        
        .summary-row.total {
          font-size: 18px;
          font-weight: 700;
          color: #333;
        }
        
        .summary-divider {
          height: 1px;
          background: #e0e0e0;
          margin: 10px 0;
        }
        
        .checkout-btn {
          width: 100%;
          padding: 12px;
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          color: white;
          border: none;
          border-radius: 8px;
          font-size: 16px;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.3s ease;
          margin-bottom: 15px;
        }
        
        .checkout-btn:hover {
          transform: translateY(-2px);
          box-shadow: 0 4px 12px rgba(102, 126, 234, 0.4);
        }
        
        .continue-shopping {
          display: block;
          text-align: center;
          color: #667eea;
          text-decoration: none;
          font-size: 14px;
        }
        
        .continue-shopping:hover {
          text-decoration: underline;
        }
        
        @keyframes slideInRight {
          from {
            transform: translateX(100%);
            opacity: 0;
          }
          to {
            transform: translateX(0);
            opacity: 1;
          }
        }
        
        @media (max-width: 768px) {
          .cart-item {
            flex-direction: column;
            text-align: center;
          }
          
          .cart-item-image {
            width: 120px;
            height: 120px;
          }
          
          .cart-item-total {
            text-align: center;
          }
          
          .cart-item-remove {
            position: absolute;
            top: 10px;
            right: 10px;
          }
        }
      `}</style>
    </div>
  );
}

export default Cart;