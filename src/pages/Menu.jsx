import { useState, useEffect, useRef } from "react";
import { useNavigate, Link, useLocation } from "react-router-dom";
import axios from "axios";

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';
// For images - use root domain without /api
const MEDIA_BASE_URL = import.meta.env.VITE_API_URL ? 'https://eswari0207.pythonanywhere.com' : 'http://localhost:8000';

// Local fallback image
const FALLBACK_IMAGE = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='300' height='200' viewBox='0 0 300 200'%3E%3Crect width='300' height='200' fill='%23f0f0f0'/%3E%3Ctext x='50%25' y='50%25' text-anchor='middle' dy='.3em' fill='%23999' font-size='14'%3E🍕 No Image%3C/text%3E%3C/svg%3E";

function Menu() {
  const navigate = useNavigate();
  const location = useLocation();
  
  // States
  const [foods, setFoods] = useState([]);
  const [filteredFoods, setFilteredFoods] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [addingToCart, setAddingToCart] = useState({});
  const [addingToWishlist, setAddingToWishlist] = useState({});
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [imageErrors, setImageErrors] = useState({});
  const [toast, setToast] = useState({ show: false, message: "", type: "" });
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [pendingItem, setPendingItem] = useState(null);
  const [pendingAction, setPendingAction] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [wishlistItems, setWishlistItems] = useState(new Set());
  const modalRef = useRef(null);

  // Category Data
  const categoryList = [
    { value: 'italian', label: 'ITALIAN', displayName: 'Italian Dishes', icon: 'fa-pizza-slice' },
    { value: 'north_indian', label: 'NORTH INDIAN', displayName: 'North Indian Dishes', icon: 'fa- naan' },
    { value: 'south_indian', label: 'SOUTH INDIAN', displayName: 'South Indian Dishes', icon: 'fa-dosa' },
    { value: 'chinese', label: 'CHINESE', displayName: 'Chinese Dishes', icon: 'fa-egg-roll' },
    { value: 'dessert', label: 'DESSERT', displayName: 'Desserts', icon: 'fa-ice-cream' },
    { value: 'beverage', label: 'BEVERAGE', displayName: 'Beverages', icon: 'fa-coffee' }
  ];

  // ========== EFFECTS ==========
  
  // Get search query from URL parameter
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const searchParam = params.get('search');
    if (searchParam) {
      setSearchTerm(searchParam);
    }
  }, [location.search]);

  // Check login status
  useEffect(() => {
    const token = localStorage.getItem("access_token");
    const user = localStorage.getItem("user");
    const isLoggedInValue = !!(token && user);
    setIsLoggedIn(isLoggedInValue);
    
    if (isLoggedInValue) {
      fetchWishlist();
    }
  }, []);

  // Fetch initial data
  useEffect(() => {
    fetchCategories();
    fetchFoods();
  }, []);

  // Filter foods when search term changes
  useEffect(() => {
    if (searchTerm.trim() === "") {
      setFilteredFoods(foods);
    } else {
      const searchLower = searchTerm.toLowerCase();
      const filtered = foods.filter(food => {
        const categoryDisplay = getCategoryDisplayName(food.category);
        return food.name.toLowerCase().includes(searchLower) ||
               food.category.toLowerCase().includes(searchLower) ||
               categoryDisplay.toLowerCase().includes(searchLower);
      });
      setFilteredFoods(filtered);
    }
  }, [searchTerm, foods]);

  // Auto-hide toast after 3 seconds
  useEffect(() => {
    if (toast.show) {
      const timer = setTimeout(() => {
        setToast({ show: false, message: "", type: "" });
      }, 3000);
      return () => clearTimeout(timer);
    }
  }, [toast.show]);

  // Handle escape key to close modal
  useEffect(() => {
    const handleEsc = (e) => {
      if (e.key === 'Escape' && showLoginModal) {
        setShowLoginModal(false);
        setPendingItem(null);
        setPendingAction(null);
      }
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [showLoginModal]);

  // Prevent body scroll when modal is open
  useEffect(() => {
    if (showLoginModal) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [showLoginModal]);

  // ========== API FUNCTIONS ==========
  
  const fetchCategories = () => {
    setCategories(categoryList);
  };

  const fetchWishlist = async () => {
    try {
      const token = localStorage.getItem("access_token");
      if (!token) return;
      
      const response = await axios.get(`${API_BASE_URL}/api/wishlist/`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      const wishlistSet = new Set(response.data.map(item => item.food_id));
      setWishlistItems(wishlistSet);
    } catch (error) {
      console.error("Error fetching wishlist:", error);
    }
  };

  const fetchFoods = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await axios.get(`${API_BASE_URL}/api/search/`);
      
      const results = response.data.results || [];
      setFoods(results);
      setFilteredFoods(results);
      
      if (results.length === 0) {
        setError("No food items found. Please check back later.");
      }
    } catch (error) {
      console.error("Error fetching foods:", error);
      setError("Failed to load menu. Please refresh the page.");
      setFoods([]);
      setFilteredFoods([]);
    } finally {
      setLoading(false);
    }
  };

  // ========== HELPER FUNCTIONS ==========
  
  const getCategoryDisplayName = (categoryValue) => {
    const category = categories.find(cat => cat.value === categoryValue);
    return category ? category.displayName : categoryValue;
  };

  const showToast = (message, type = "success") => {
    setToast({ show: true, message, type });
  };

  // ✅ FIXED: Correct image URL function
  const getImageUrl = (food) => {
    if (imageErrors[food.id]) {
      return FALLBACK_IMAGE;
    }
    
    if (food.image) {
      if (food.image.startsWith('http')) {
        // Replace localhost with production URL if needed
        return food.image.replace('http://localhost:8000', MEDIA_BASE_URL);
      }
      if (food.image.startsWith('/media/')) {
        return `${MEDIA_BASE_URL}${food.image}`;
      }
      return `${MEDIA_BASE_URL}/media/${food.image}`;
    }
    
    if (food.image_url && food.image_url !== 'https://via.placeholder.com/300') {
      return food.image_url;
    }
    
    return FALLBACK_IMAGE;
  };

  const handleImageError = (foodId) => {
    setImageErrors(prev => ({ ...prev, [foodId]: true }));
  };

  const clearSearch = () => {
    setSearchTerm("");
  };

  const closeModal = () => {
    setShowLoginModal(false);
    setPendingItem(null);
    setPendingAction(null);
  };

  const getFoodsByCategory = (categoryValue) => {
    return filteredFoods.filter(food => food.category === categoryValue && food.is_available !== false);
  };

  // ========== CART FUNCTIONS ==========
  
  const addToCart = async (foodId, foodName) => {
    const token = localStorage.getItem("access_token");
    const user = localStorage.getItem("user");
    
    if (!token || !user) {
      setPendingItem({ id: foodId, name: foodName });
      setPendingAction("cart");
      setShowLoginModal(true);
      return;
    }

    setAddingToCart(prev => ({ ...prev, [foodId]: true }));
    try {
      await axios.post(`${API_BASE_URL}/api/cart/`, 
        { food_id: foodId, quantity: 1 },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      showToast(`"${foodName}" added to cart successfully!`, "success");
      
      window.dispatchEvent(new Event('refreshCart'));
      window.dispatchEvent(new CustomEvent('cartUpdated'));
      
    } catch (error) {
      console.error("Error adding to cart:", error);
      if (error.response?.status === 401) {
        localStorage.clear();
        showToast("Session expired. Please login again.", "error");
        setTimeout(() => navigate("/login"), 2000);
      } else {
        showToast("Failed to add to cart. Please try again.", "error");
      }
    } finally {
      setAddingToCart(prev => ({ ...prev, [foodId]: false }));
    }
  };

  // ========== WISHLIST FUNCTIONS ==========
  
  const toggleWishlist = async (foodId, foodName) => {
    const token = localStorage.getItem("access_token");
    const user = localStorage.getItem("user");
    
    if (!token || !user) {
      setPendingItem({ id: foodId, name: foodName });
      setPendingAction("wishlist");
      setShowLoginModal(true);
      return;
    }

    setAddingToWishlist(prev => ({ ...prev, [foodId]: true }));
    
    const isInWishlist = wishlistItems.has(foodId);
    
    try {
      if (isInWishlist) {
        await axios.delete(`${API_BASE_URL}/api/wishlist/${foodId}/`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        setWishlistItems(prev => {
          const newSet = new Set(prev);
          newSet.delete(foodId);
          return newSet;
        });
        showToast(`"${foodName}" removed from wishlist`, "info");
        window.dispatchEvent(new Event('refreshWishlist'));
      } else {
        await axios.post(`${API_BASE_URL}/api/wishlist/`, 
          { food_id: foodId }, 
          { headers: { Authorization: `Bearer ${token}` } }
        );
        setWishlistItems(prev => new Set(prev).add(foodId));
        showToast(`"${foodName}" added to wishlist!`, "success");
        window.dispatchEvent(new Event('refreshWishlist'));
      }
    } catch (error) {
      console.error("Error updating wishlist:", error);
      if (error.response?.status === 401) {
        localStorage.clear();
        showToast("Session expired. Please login again.", "error");
        setTimeout(() => navigate("/login"), 2000);
      } else {
        showToast("Failed to update wishlist. Please try again.", "error");
      }
    } finally {
      setAddingToWishlist(prev => ({ ...prev, [foodId]: false }));
    }
  };

  // ========== RENDER FUNCTIONS ==========
  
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

  const renderToast = () => {
    if (!toast.show) return null;
    return (
      <div className={`toast-notification ${toast.type}`}>
        <div className="toast-content">
          <i className={`fas ${toast.type === "success" ? "fa-check-circle" : toast.type === "info" ? "fa-info-circle" : "fa-exclamation-circle"} me-2`}></i>
          {toast.message}
        </div>
      </div>
    );
  };

  const renderLoginModal = () => {
    if (!showLoginModal) return null;
    return (
      <div className="login-modal-overlay" onClick={closeModal}>
        <div className="login-modal" onClick={(e) => e.stopPropagation()} ref={modalRef}>
          <div className="login-modal-header">
            <div className="d-flex align-items-center">
              <i className="fas fa-lock"></i>
              <h4 className="mb-0 ms-2">Login Required</h4>
            </div>
            <button className="close-btn" onClick={closeModal}>&times;</button>
          </div>
          <div className="login-modal-body">
            <i className="fas fa-shopping-cart fa-3x text-primary mb-3"></i>
            <p>Please login to <strong>{pendingAction === "cart" ? "add" : "save"} "{pendingItem?.name}"</strong> to your {pendingAction === "cart" ? "cart" : "wishlist"}.</p>
            <div className="login-modal-buttons">
              <Link to="/login" className="btn btn-primary" onClick={closeModal}>
                <i className="fas fa-sign-in-alt me-2"></i> Login
              </Link>
              <Link to="/register" className="btn btn-outline-secondary" onClick={closeModal}>
                <i className="fas fa-user-plus me-2"></i> Register
              </Link>
            </div>
            <button className="btn btn-link text-muted mt-3" onClick={closeModal}>
              Continue Browsing
            </button>
          </div>
        </div>
      </div>
    );
  };

  const renderHeader = () => (
    <div className="text-center mb-5">
      <h1 className="display-4 fw-bold">Our Menu</h1>
      <p className="lead text-muted">Discover our delicious dishes prepared by expert chefs</p>
      <div className="divider mx-auto" style={{ width: "80px", height: "3px", background: "#dc3545" }}></div>
    </div>
  );

  const renderSearchBar = () => (
    <div className="search-container mb-5">
      <div className="search-box">
        <i className="fas fa-search search-icon"></i>
        <input
          type="text"
          className="search-input"
          placeholder="Search by dish name or category (e.g., Italian, Pizza, Dessert)..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
        {searchTerm && (
          <button className="search-clear" onClick={clearSearch}>
            <i className="fas fa-times"></i>
          </button>
        )}
      </div>
      {searchTerm && (
        <div className="search-results-count">
          Found {filteredFoods.length} {filteredFoods.length === 1 ? 'item' : 'items'} for "{searchTerm}"
        </div>
      )}
    </div>
  );

  const renderFoodCard = (food) => (
    <div className="col-md-6 col-lg-3" key={food.id}>
      <div className="food-card">
        <div className="food-image-wrapper">
          <button
            className="wishlist-btn"
            onClick={() => toggleWishlist(food.id, food.name)}
            disabled={addingToWishlist[food.id]}
          >
            {addingToWishlist[food.id] ? (
              <div className="spinner-border spinner-border-sm" role="status">
                <span className="visually-hidden">Loading...</span>
              </div>
            ) : (
              <i className={`${wishlistItems.has(food.id) ? 'fas' : 'far'} fa-heart ${wishlistItems.has(food.id) ? 'wishlisted' : ''}`}></i>
            )}
          </button>
          <img
            src={getImageUrl(food)}
            className="food-image"
            alt={food.name}
            onError={() => handleImageError(food.id)}
          />
        </div>
        <div className="food-info">
          <div className="food-name-price">
            <h5 className="food-name">{food.name}</h5>
            <span className="food-price">₹{parseFloat(food.price).toFixed(2)}</span>
          </div>
          <div className="food-rating">
            {renderStars(food.rating || 4.5)}
            <span className="rating-value">({food.rating || 4.5})</span>
          </div>
          <button
            className="add-to-cart-btn"
            onClick={() => addToCart(food.id, food.name)}
            disabled={addingToCart[food.id]}
          >
            {addingToCart[food.id] ? (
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
  );

  const renderCategorySection = (category) => {
    const categoryFoods = getFoodsByCategory(category.value);
    const displayFoods = categoryFoods.slice(0, 4);
    
    return (
      <div key={category.value} className="category-section mb-5">
        <div className="category-header mb-4">
          <h2 className="category-title">
            <span className="title-text">{category.displayName}</span>
            <span className="title-badge">{categoryFoods.length} items</span>
          </h2>
          <div className="category-underline"></div>
        </div>
        
        <div className="row g-4">
          {displayFoods.map(food => renderFoodCard(food))}
        </div>
        
        {categoryFoods.length > 4 && (
          <div className="text-center mt-3">
            <small className="text-muted">+ {categoryFoods.length - 4} more items available</small>
          </div>
        )}
      </div>
    );
  };

  const renderEmptyState = () => (
    <div className="text-center py-5">
      <i className="fas fa-search fa-4x text-muted mb-3"></i>
      <h5>No items found</h5>
      <p className="text-muted">No dishes match your search "{searchTerm}".</p>
      <button className="btn btn-primary mt-3" onClick={clearSearch}>
        Clear Search
      </button>
    </div>
  );

  // ========== MAIN RENDER ==========
  
  if (loading) {
    return (
      <div className="container mt-5">
        <div className="text-center py-5">
          <div className="spinner-border text-primary" role="status">
            <span className="visually-hidden">Loading...</span>
          </div>
          <p className="mt-3">Loading delicious menu...</p>
        </div>
      </div>
    );
  }

  const activeCategories = categories.filter(category => 
    getFoodsByCategory(category.value).length > 0
  );

  return (
    <div className="container mt-4 mb-5">
      {renderToast()}
      {renderLoginModal()}
      {renderHeader()}
      {renderSearchBar()}
      
      {activeCategories.length === 0 ? renderEmptyState() : (
        activeCategories.map(category => renderCategorySection(category))
      )}

      {/* Styles - unchanged */}
      <style>{`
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
        
        .login-modal-overlay {
          position: fixed;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          background-color: rgba(0,0,0,0.5);
          display: flex;
          align-items: center;
          justify-content: center;
          z-index: 10000;
        }
        
        .login-modal {
          background: white;
          border-radius: 12px;
          width: 90%;
          max-width: 400px;
          overflow: hidden;
          animation: slideUp 0.3s ease;
        }
        
        .login-modal-header {
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          color: white;
          padding: 20px;
          display: flex;
          align-items: center;
          justify-content: space-between;
        }
        
        .login-modal-header i {
          font-size: 24px;
        }
        
        .login-modal-header h4 {
          margin: 0;
        }
        
        .close-btn {
          background: none;
          border: none;
          color: white;
          font-size: 28px;
          cursor: pointer;
          line-height: 1;
          opacity: 0.8;
        }
        
        .close-btn:hover {
          opacity: 1;
        }
        
        .login-modal-body {
          padding: 30px;
          text-align: center;
        }
        
        .login-modal-body p {
          margin-bottom: 25px;
          font-size: 16px;
          color: #333;
        }
        
        .login-modal-buttons {
          display: flex;
          gap: 15px;
          justify-content: center;
        }
        
        .login-modal-buttons .btn {
          padding: 10px 25px;
        }
        
        .search-container {
          max-width: 600px;
          margin: 0 auto;
        }
        
        .search-box {
          position: relative;
          width: 100%;
        }
        
        .search-icon {
          position: absolute;
          left: 15px;
          top: 50%;
          transform: translateY(-50%);
          color: #999;
        }
        
        .search-input {
          width: 100%;
          padding: 14px 45px 14px 45px;
          font-size: 16px;
          border: 2px solid #e0e0e0;
          border-radius: 50px;
          transition: all 0.3s ease;
          outline: none;
        }
        
        .search-input:focus {
          border-color: #dc3545;
          box-shadow: 0 0 0 3px rgba(220, 53, 69, 0.1);
        }
        
        .search-clear {
          position: absolute;
          right: 15px;
          top: 50%;
          transform: translateY(-50%);
          background: none;
          border: none;
          color: #999;
          cursor: pointer;
          font-size: 16px;
        }
        
        .search-clear:hover {
          color: #dc3545;
        }
        
        .search-results-count {
          text-align: center;
          margin-top: 10px;
          font-size: 14px;
          color: #666;
        }
        
        .category-section {
          animation: fadeInUp 0.5s ease;
        }
        
        .category-header {
          position: relative;
        }
        
        .category-title {
          font-size: 28px;
          font-weight: 600;
          color: #333;
          display: flex;
          align-items: center;
          gap: 15px;
          flex-wrap: wrap;
        }
        
        .title-text {
          position: relative;
        }
        
        .title-badge {
          font-size: 14px;
          background: #f8f9fa;
          padding: 4px 12px;
          border-radius: 20px;
          color: #dc3545;
          font-weight: 500;
        }
        
        .category-underline {
          width: 60px;
          height: 3px;
          background: #dc3545;
          margin-top: 8px;
        }
        
        .food-card {
          background: white;
          border-radius: 16px;
          overflow: hidden;
          box-shadow: 0 2px 10px rgba(0,0,0,0.08);
          transition: transform 0.3s ease, box-shadow 0.3s ease;
          height: 100%;
          display: flex;
          flex-direction: column;
          position: relative;
        }
        
        .food-card:hover {
          transform: translateY(-5px);
          box-shadow: 0 10px 30px rgba(0,0,0,0.15);
        }
        
        .food-image-wrapper {
          position: relative;
          overflow: hidden;
          background: #f8f9fa;
        }
        
        .wishlist-btn {
          position: absolute;
          top: 10px;
          right: 10px;
          background: white;
          border: none;
          border-radius: 50%;
          width: 36px;
          height: 36px;
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          z-index: 10;
          transition: all 0.3s ease;
          box-shadow: 0 2px 8px rgba(0,0,0,0.15);
        }
        
        .wishlist-btn:hover {
          transform: scale(1.1);
        }
        
        .wishlist-btn i {
          font-size: 18px;
          color: #dc3545;
          transition: all 0.3s ease;
        }
        
        .wishlist-btn i.wishlisted {
          color: #dc3545;
        }
        
        .wishlist-btn:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }
        
        .food-image {
          width: 100%;
          height: 200px;
          object-fit: cover;
          transition: transform 0.3s ease;
        }
        
        .food-card:hover .food-image {
          transform: scale(1.05);
        }
        
        .food-info {
          padding: 15px;
          flex: 1;
          display: flex;
          flex-direction: column;
          gap: 10px;
        }
        
        .food-name-price {
          display: flex;
          justify-content: space-between;
          align-items: center;
        }
        
        .food-name {
          font-size: 16px;
          font-weight: 600;
          color: #333;
          margin: 0;
        }
        
        .food-price {
          font-size: 18px;
          font-weight: 700;
          color: #dc3545;
        }
        
        .food-rating {
          display: flex;
          align-items: center;
          gap: 8px;
        }
        
        .stars {
          display: flex;
          gap: 2px;
        }
        
        .rating-value {
          font-size: 13px;
          color: #666;
        }
        
        .add-to-cart-btn {
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          color: white;
          border: none;
          padding: 10px;
          border-radius: 8px;
          font-weight: 500;
          cursor: pointer;
          transition: all 0.3s ease;
          margin-top: 5px;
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
        
        @keyframes slideUp {
          from {
            transform: translateY(50px);
            opacity: 0;
          }
          to {
            transform: translateY(0);
            opacity: 1;
          }
        }
        
        @keyframes fadeInUp {
          from {
            opacity: 0;
            transform: translateY(20px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        
        @media (max-width: 768px) {
          .category-title {
            font-size: 22px;
          }
          
          .food-name {
            font-size: 14px;
          }
          
          .food-price {
            font-size: 16px;
          }
          
          .search-input {
            font-size: 14px;
            padding: 12px 40px 12px 40px;
          }
          
          .wishlist-btn {
            width: 32px;
            height: 32px;
          }
          
          .wishlist-btn i {
            font-size: 16px;
          }
        }
      `}</style>
    </div>
  );
}

export default Menu;  