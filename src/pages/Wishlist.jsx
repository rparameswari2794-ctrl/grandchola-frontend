import { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import axios from "axios";

// Add this line - use environment variable for API URL
const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

// Local fallback image
const FALLBACK_IMAGE = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='300' height='200' viewBox='0 0 300 200'%3E%3Crect width='300' height='200' fill='%23f0f0f0'/%3E%3Ctext x='50%25' y='50%25' text-anchor='middle' dy='.3em' fill='%23999' font-size='14'%3E🍕 No Image%3C/text%3E%3C/svg%3E";

function Wishlist() {
  const navigate = useNavigate();
  const [wishlistItems, setWishlistItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [removingItem, setRemovingItem] = useState({});
  const [addingToCart, setAddingToCart] = useState({});
  const [imageErrors, setImageErrors] = useState({});
  const [toast, setToast] = useState({ show: false, message: "", type: "" });

  useEffect(() => {
    // Check if user is logged in
    const token = localStorage.getItem("access_token");
    const user = localStorage.getItem("user");
    
    if (!token || !user) {
      navigate("/login");
      return;
    }
    
    fetchWishlist();
  }, [navigate]);

  // Auto-hide toast after 3 seconds
  useEffect(() => {
    if (toast.show) {
      const timer = setTimeout(() => {
        setToast({ show: false, message: "", type: "" });
      }, 3000);
      return () => clearTimeout(timer);
    }
  }, [toast.show]);

  const fetchWishlist = async () => {
    try {
      setLoading(true);
      setError(null);
      const token = localStorage.getItem("access_token");
      
      // ✅ Updated URL
      const response = await axios.get(`${API_BASE_URL}/api/wishlist/`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      setWishlistItems(response.data);
    } catch (error) {
      console.error("Error fetching wishlist:", error);
      if (error.response?.status === 401) {
        localStorage.clear();
        showToast("Session expired. Please login again.", "error");
        setTimeout(() => navigate("/login"), 2000);
      } else {
        setError("Failed to load wishlist. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  };

  const showToast = (message, type = "success") => {
    setToast({ show: true, message, type });
  };

  const removeFromWishlist = async (foodId, foodName) => {
    setRemovingItem(prev => ({ ...prev, [foodId]: true }));
    
    try {
      const token = localStorage.getItem("access_token");
      // ✅ Updated URL
      await axios.delete(`${API_BASE_URL}/api/wishlist/${foodId}/`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      // Remove item from state
      setWishlistItems(prev => prev.filter(item => item.food_id !== foodId));
      showToast(`"${foodName}" removed from wishlist`, "info");
    } catch (error) {
      console.error("Error removing from wishlist:", error);
      showToast("Failed to remove from wishlist. Please try again.", "error");
    } finally {
      setRemovingItem(prev => ({ ...prev, [foodId]: false }));
    }
  };

  const addToCart = async (foodId, foodName) => {
    setAddingToCart(prev => ({ ...prev, [foodId]: true }));
    
    try {
      const token = localStorage.getItem("access_token");
      // ✅ Updated URL
      await axios.post(`${API_BASE_URL}/api/cart/`, 
        { food_id: foodId, quantity: 1 },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      showToast(`"${foodName}" added to cart successfully!`, "success");
    } catch (error) {
      console.error("Error adding to cart:", error);
      showToast("Failed to add to cart. Please try again.", "error");
    } finally {
      setAddingToCart(prev => ({ ...prev, [foodId]: false }));
    }
  };

  const handleImageError = (foodId) => {
    setImageErrors(prev => ({ ...prev, [foodId]: true }));
  };

  // ✅ Updated getImageUrl function
  const getImageUrl = (item) => {
    if (imageErrors[item.food_id]) {
      return FALLBACK_IMAGE;
    }
    
    if (item.food_image) {
      if (item.food_image.startsWith('http')) {
        return item.food_image;
      }
      if (item.food_image.startsWith('/media/')) {
        return `${API_BASE_URL}${item.food_image}`;
      }
      return `${API_BASE_URL}/media/${item.food_image}`;
    }
    
    return FALLBACK_IMAGE;
  };

  // Function to render star rating
  const renderStars = (rating) => {
    const fullStars = Math.floor(rating);
    const hasHalfStar = rating % 1 >= 0.5;
    const emptyStars = 5 - fullStars - (hasHalfStar ? 1 : 0);
    
    return (
      <div className="stars">
        {[...Array(fullStars)].map((_, i) => (
          <i key={`full-${i}`} className="fas fa-star text-warning"></i>
        ))}
        {hasHalfStar && <i className="fas fa-star-half-alt text-warning"></i>}
        {[...Array(emptyStars)].map((_, i) => (
          <i key={`empty-${i}`} className="far fa-star text-warning"></i>
        ))}
      </div>
    );
  };

  if (loading) {
    return (
      <div className="container mt-5">
        <div className="text-center py-5">
          <div className="spinner-border text-primary" role="status">
            <span className="visually-hidden">Loading...</span>
          </div>
          <p className="mt-3">Loading your wishlist...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="wishlist-container">
      {/* Toast Notification */}
      {toast.show && (
        <div className={`toast-notification ${toast.type}`}>
          <div className="toast-content">
            <i className={`fas ${toast.type === "success" ? "fa-check-circle" : toast.type === "info" ? "fa-info-circle" : "fa-exclamation-circle"} me-2`}></i>
            {toast.message}
          </div>
        </div>
      )}

      {/* Page Header */}
      <div className="page-header">
        <div className="container">
          <h1 className="page-title">
            <i className="fas fa-heart text-danger me-3"></i>
            My Wishlist
          </h1>
          <p className="page-subtitle">Your favorite dishes, all in one place</p>
        </div>
      </div>

      <div className="container my-5">
        {wishlistItems.length === 0 ? (
          <div className="empty-wishlist">
            <div className="empty-state">
              <i className="fas fa-heart-broken empty-icon"></i>
              <h3>Your wishlist is empty</h3>
              <p>Start adding your favorite dishes to your wishlist!</p>
              <Link to="/menu" className="btn btn-primary btn-lg">
                <i className="fas fa-utensils me-2"></i>
                Browse Menu
              </Link>
            </div>
          </div>
        ) : (
          <>
            <div className="wishlist-stats">
              <p>
                <i className="fas fa-heart text-danger me-2"></i>
                You have <strong>{wishlistItems.length}</strong> {wishlistItems.length === 1 ? 'item' : 'items'} in your wishlist
              </p>
              <button 
                className="btn btn-outline-danger btn-sm"
                onClick={() => {
                  if (window.confirm("Are you sure you want to clear your entire wishlist?")) {
                    wishlistItems.forEach(item => removeFromWishlist(item.food_id, item.food_name));
                  }
                }}
              >
                <i className="fas fa-trash-alt me-2"></i>
                Clear All
              </button>
            </div>

            <div className="wishlist-grid">
              {wishlistItems.map((item) => (
                <div key={item.id} className="wishlist-card">
                  <button
                    className="remove-btn"
                    onClick={() => removeFromWishlist(item.food_id, item.food_name)}
                    disabled={removingItem[item.food_id]}
                  >
                    {removingItem[item.food_id] ? (
                      <div className="spinner-border spinner-border-sm" role="status">
                        <span className="visually-hidden">Removing...</span>
                      </div>
                    ) : (
                      <i className="fas fa-times"></i>
                    )}
                  </button>
                  
                  <div className="wishlist-card-image">
                    <img
                      src={getImageUrl(item)}
                      alt={item.food_name}
                      onError={() => handleImageError(item.food_id)}
                    />
                  </div>
                  
                  <div className="wishlist-card-content">
                    <h3 className="food-name">{item.food_name}</h3>
                    
                    <div className="food-rating">
                      {renderStars(item.food_rating || 4.5)}
                      <span className="rating-value">({item.food_rating || 4.5})</span>
                    </div>
                    
                    <div className="food-price">
                      ₹{item.food_price}
                    </div>
                    
                    <div className="food-category">
                      <span className="category-badge">
                        {item.food_category?.replace('_', ' ').toUpperCase() || 'DISH'}
                      </span>
                    </div>
                    
                    <div className="card-actions">
                      <Link 
                        to={`/menu?search=${encodeURIComponent(item.food_name)}`}
                        className="view-details-btn"
                      >
                        <i className="fas fa-eye me-2"></i>
                        View Details
                      </Link>
                      <button
                        className="add-to-cart-btn"
                        onClick={() => addToCart(item.food_id, item.food_name)}
                        disabled={addingToCart[item.food_id]}
                      >
                        {addingToCart[item.food_id] ? (
                          <>
                            <span className="spinner-border spinner-border-sm me-2"></span>
                            Adding...
                          </>
                        ) : (
                          <>
                            <i className="fas fa-cart-plus me-2"></i>
                            Add to Cart
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>

      {/* Styles */}
      <style>{`
        .wishlist-container {
          min-height: 100vh;
          background: #f8f9fa;
        }
        
        .toast-notification {
          position: fixed;
          top: 20px;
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
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          color: white;
          padding: 60px 0;
          text-align: center;
        }
        
        .page-title {
          font-size: 2.5rem;
          font-weight: 700;
          margin-bottom: 10px;
        }
        
        .page-subtitle {
          font-size: 1.1rem;
          opacity: 0.9;
        }
        
        .empty-wishlist {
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
        
        .wishlist-stats {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 30px;
          padding: 15px 20px;
          background: white;
          border-radius: 12px;
          box-shadow: 0 2px 8px rgba(0,0,0,0.05);
        }
        
        .wishlist-stats p {
          margin: 0;
          font-size: 16px;
          color: #555;
        }
        
        .wishlist-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(350px, 1fr));
          gap: 25px;
        }
        
        .wishlist-card {
          background: white;
          border-radius: 16px;
          overflow: hidden;
          box-shadow: 0 4px 12px rgba(0,0,0,0.1);
          transition: transform 0.3s ease, box-shadow 0.3s ease;
          position: relative;
        }
        
        .wishlist-card:hover {
          transform: translateY(-5px);
          box-shadow: 0 8px 24px rgba(0,0,0,0.15);
        }
        
        .remove-btn {
          position: absolute;
          top: 15px;
          right: 15px;
          background: white;
          border: none;
          border-radius: 50%;
          width: 35px;
          height: 35px;
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          z-index: 10;
          transition: all 0.3s ease;
          box-shadow: 0 2px 8px rgba(0,0,0,0.15);
          color: #dc3545;
        }
        
        .remove-btn:hover:not(:disabled) {
          background: #dc3545;
          color: white;
          transform: scale(1.1);
        }
        
        .remove-btn:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }
        
        .wishlist-card-image {
          height: 200px;
          overflow: hidden;
          background: #f8f9fa;
        }
        
        .wishlist-card-image img {
          width: 100%;
          height: 100%;
          object-fit: cover;
          transition: transform 0.3s ease;
        }
        
        .wishlist-card:hover .wishlist-card-image img {
          transform: scale(1.05);
        }
        
        .wishlist-card-content {
          padding: 20px;
        }
        
        .food-name {
          font-size: 18px;
          font-weight: 600;
          color: #333;
          margin-bottom: 10px;
        }
        
        .food-rating {
          display: flex;
          align-items: center;
          gap: 8px;
          margin-bottom: 10px;
        }
        
        .stars {
          display: flex;
          gap: 2px;
        }
        
        .rating-value {
          font-size: 13px;
          color: #666;
        }
        
        .food-price {
          font-size: 24px;
          font-weight: 700;
          color: #dc3545;
          margin-bottom: 10px;
        }
        
        .food-category {
          margin-bottom: 15px;
        }
        
        .category-badge {
          display: inline-block;
          padding: 4px 12px;
          background: #f0f0f0;
          border-radius: 20px;
          font-size: 12px;
          font-weight: 600;
          color: #667eea;
        }
        
        .card-actions {
          display: flex;
          gap: 10px;
          margin-top: 15px;
        }
        
        .view-details-btn {
          flex: 1;
          padding: 10px;
          background: #f8f9fa;
          color: #667eea;
          text-decoration: none;
          text-align: center;
          border-radius: 8px;
          font-weight: 500;
          transition: all 0.3s ease;
          border: 1px solid #e0e0e0;
        }
        
        .view-details-btn:hover {
          background: #e9ecef;
          color: #764ba2;
        }
        
        .add-to-cart-btn {
          flex: 1;
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          color: white;
          border: none;
          padding: 10px;
          border-radius: 8px;
          font-weight: 500;
          cursor: pointer;
          transition: all 0.3s ease;
        }
        
        .add-to-cart-btn:hover:not(:disabled) {
          transform: scale(1.02);
          box-shadow: 0 4px 12px rgba(102, 126, 234, 0.4);
        }
        
        .add-to-cart-btn:disabled {
          opacity: 0.6;
          cursor: not-allowed;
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
          .page-title {
            font-size: 1.8rem;
          }
          
          .wishlist-grid {
            grid-template-columns: 1fr;
            gap: 20px;
          }
          
          .wishlist-stats {
            flex-direction: column;
            gap: 15px;
            text-align: center;
          }
          
          .card-actions {
            flex-direction: column;
          }
        }
      `}</style>
    </div>
  );
}

export default Wishlist;