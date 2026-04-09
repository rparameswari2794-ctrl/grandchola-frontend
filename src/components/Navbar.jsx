import { Link, NavLink, useNavigate } from "react-router-dom";
import { useState, useEffect, useRef } from "react";
import axios from "axios";
import { useWishlist } from "../context/WishlistContext";
import { useCart } from "../context/CartContext";

// Add this line - use environment variable for API URL
const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

function Navbar({ isLoggedIn }) {
  const navigate = useNavigate();
  const [username, setUsername] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchSuggestions, setSearchSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  
  // Use cart and wishlist contexts
  const { cartCount, refreshCart } = useCart();
  const { wishlistCount, refreshWishlist } = useWishlist();
  
  // Use ref to prevent multiple fetches
  const hasFetchedWishlist = useRef(false);
  const hasFetchedCart = useRef(false);

  // Get username only once when component mounts or isLoggedIn changes
  useEffect(() => {
    const storedUsername = localStorage.getItem('username');
    const userData = localStorage.getItem('user');
    
    if (storedUsername) {
      setUsername(storedUsername);
    } else if (userData) {
      try {
        const user = JSON.parse(userData);
        if (user.username) {
          setUsername(user.username);
          localStorage.setItem('username', user.username);
        }
      } catch (e) {
        console.error("Error parsing user data:", e);
      }
    }
  }, [isLoggedIn]);

  // Fetch wishlist only once when logged in
  useEffect(() => {
    if (isLoggedIn && !hasFetchedWishlist.current) {
      refreshWishlist();
      hasFetchedWishlist.current = true;
    }
  }, [isLoggedIn, refreshWishlist]);

  // Fetch cart only once when logged in
  useEffect(() => {
    if (isLoggedIn && !hasFetchedCart.current) {
      refreshCart();
      hasFetchedCart.current = true;
    }
  }, [isLoggedIn, refreshCart]);

  // Category mapping for display names
  const categoryDisplayNames = {
    'italian': 'Italian',
    'north_indian': 'North Indian',
    'south_indian': 'South Indian',
    'chinese': 'Chinese',
    'dessert': 'Dessert',
    'beverage': 'Beverage'
  };
  
  // Add this useEffect to listen for cart updates
  useEffect(() => {
    const handleCartUpdate = () => {
      refreshCart();
    };
    
    window.addEventListener('cartUpdated', handleCartUpdate);
    window.addEventListener('refreshCart', handleCartUpdate);
    
    return () => {
      window.removeEventListener('cartUpdated', handleCartUpdate);
      window.removeEventListener('refreshCart', handleCartUpdate);
    };
  }, [refreshCart]);

  // Fetch search suggestions with debounce
  useEffect(() => {
    const fetchSuggestions = async () => {
      if (searchQuery.length > 0) {
        try {
          const response = await fetch(`${API_BASE_URL}/search/?q=${encodeURIComponent(searchQuery)}`);
          const data = await response.json();
          
          const foodSuggestions = (data.results || []).slice(0, 6);
          
          const matchingCategories = [];
          const searchLower = searchQuery.toLowerCase();
          
          for (const [catValue, catDisplay] of Object.entries(categoryDisplayNames)) {
            if (catDisplay.toLowerCase().includes(searchLower) || catValue.toLowerCase().includes(searchLower)) {
              matchingCategories.push({
                id: `cat_${catValue}`,
                name: catDisplay,
                category: catValue,
                isCategory: true,
                price: null,
                rating: null,
                chef_name: null
              });
            }
          }
          
          const allSuggestions = [...matchingCategories, ...foodSuggestions];
          setSearchSuggestions(allSuggestions.slice(0, 8));
          setShowSuggestions(allSuggestions.length > 0);
        } catch (error) {
          console.error("Error fetching suggestions:", error);
        }
      } else {
        setSearchSuggestions([]);
        setShowSuggestions(false);
      }
    };

    const debounceTimer = setTimeout(fetchSuggestions, 300);
    return () => clearTimeout(debounceTimer);
  }, [searchQuery]);

  const handleSearch = (e) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/menu?search=${encodeURIComponent(searchQuery)}`);
      setSearchQuery('');
      setShowSuggestions(false);
      setIsSearchOpen(false);
    }
  };

  const handleSuggestionClick = (suggestion) => {
    navigate(`/menu?search=${encodeURIComponent(suggestion.name)}`);
    setSearchQuery('');
    setShowSuggestions(false);
    setIsSearchOpen(false);
  };

  const handleLogout = async () => {
    try {
      const token = localStorage.getItem("access_token");
      const refreshToken = localStorage.getItem("refresh_token");
      const sessionId = localStorage.getItem("session_id");
      
      if (token) {
        try {
          await axios.post(`${API_BASE_URL}/logout/`, {
            refresh: refreshToken,
            session_id: sessionId,
            logout_all: false
          }, {
            headers: { 
              'Authorization': `Bearer ${token}`,
              'Content-Type': 'application/json'
            }
          });
        } catch (apiError) {
          console.error("Logout API error:", apiError);
        }
      }
    } catch (error) {
      console.error("Logout error:", error);
    } finally {
      localStorage.removeItem('access_token');
      localStorage.removeItem('refresh_token');
      localStorage.removeItem('session_id');
      localStorage.removeItem('user');
      localStorage.removeItem('username');
      localStorage.removeItem('email');
      localStorage.removeItem('chat_session_id');
      
      delete axios.defaults.headers.common['Authorization'];
      delete axios.defaults.headers.common['X-Session-ID'];
      
      if (typeof hasFetchedCart !== 'undefined' && hasFetchedCart.current) {
        hasFetchedCart.current = false;
      }
      if (typeof hasFetchedWishlist !== 'undefined' && hasFetchedWishlist.current) {
        hasFetchedWishlist.current = false;
      }
      
      window.location.href = '/';
    }
  };

  return (
    <nav className="navbar navbar-expand-lg bg-dark navbar-dark px-3 shadow-sm sticky-top">
      <div className="container-fluid">
        {/* Brand Logo */}
        <Link className="navbar-brand fw-bold" to="/">
          <div className="text-center d-flex flex-column">
            <span style={{ fontSize: '35px', lineHeight: '1.2' }}>Grand Chola</span>
            <span style={{ fontSize: '16px', letterSpacing: '1px' }}>Restaurant</span>
          </div>
        </Link>

        {/* Mobile Toggler */}
        <div className="d-flex d-lg-none gap-2">
          <button
            className="btn btn-outline-light"
            onClick={() => setIsSearchOpen(!isSearchOpen)}
            type="button"
          >
            <i className="fas fa-search"></i>
          </button>
          <button
            className="navbar-toggler"
            type="button"
            data-bs-toggle="collapse"
            data-bs-target="#navbarContent"
            aria-controls="navbarContent"
            aria-expanded="false"
            aria-label="Toggle navigation"
          >
            <span className="navbar-toggler-icon"></span>
          </button>
        </div>

        {/* Navbar Content */}
        <div className="collapse navbar-collapse" id="navbarContent">
          <div className="navbar-nav mx-auto mb-2 mb-lg-0">
            {/* Search Form - Desktop */}
            <form onSubmit={handleSearch} className="d-none d-lg-block position-relative" style={{ position: 'relative' }}>
              <div className="input-group" style={{ width: '350px' }}>
                <input
                  type="text"
                  className="form-control"
                  placeholder="Search here..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onFocus={() => searchQuery.length > 0 && setShowSuggestions(true)}
                  onBlur={() => setTimeout(() => setShowSuggestions(false), 200)}
                  style={{ borderRadius: '25px 0 0 25px' }}
                />
                <button 
                  className="btn btn-outline-light" 
                  type="submit"
                  style={{ borderRadius: '0 25px 25px 0' }}
                >
                  <i className="fas fa-search"></i>
                </button>
              </div>
              
              {/* Search Suggestions Dropdown - Fixed Position */}
              {showSuggestions && searchSuggestions.length > 0 && (
                <div className="search-suggestions-dropdown">
                  {searchSuggestions.map((item) => (
                    <div
                      key={item.id}
                      className="suggestion-item"
                      onClick={() => handleSuggestionClick(item)}
                    >
                      {item.isCategory ? (
                        <div className="d-flex justify-content-between align-items-center">
                          <div>
                            <strong className="text-warning">
                              <i className="fas fa-tag me-2"></i>
                              {item.name} Dishes
                            </strong>
                            <br />
                            <small className="text-secondary">
                              <i className="fas fa-utensils me-1"></i>
                              Browse all {item.name} dishes
                            </small>
                          </div>
                          <i className="fas fa-arrow-right text-secondary"></i>
                        </div>
                      ) : (
                        <div className="d-flex justify-content-between align-items-center">
                          <div>
                            <strong className="text-white">{item.name}</strong>
                            <br />
                            <small className="text-secondary">
                              <i className="fas fa-tag me-1"></i>
                              {item.category?.replace('_', ' ').toUpperCase()}
                            </small>
                            <br />
                            <small className="text-secondary">
                              <i className="fas fa-user-chef me-1"></i>
                              {item.chef_name}
                            </small>
                          </div>
                          <div className="text-end">
                            <span className="text-warning fw-bold">₹{parseFloat(item.price || 0).toFixed(2)}</span>
                            <br />
                            <span className="text-warning small">
                              <i className="fas fa-star"></i> {item.rating}
                            </span>
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                  <div className="suggestion-footer">
                    <button 
                      className="btn btn-sm btn-outline-light w-100"
                      onClick={handleSearch}
                    >
                      <i className="fas fa-search me-1"></i>
                      Search for "{searchQuery}"
                    </button>
                  </div>
                </div>
              )}
            </form>
          </div>

          <div className="navbar-nav ms-auto mb-2 mb-lg-0 gap-3 align-items-center">
            <NavLink className="nav-link" to="/">
              <i className="fas fa-home me-1"></i> Home
            </NavLink>
            <NavLink className="nav-link" to="/menu">
              <i className="fas fa-utensils me-1"></i> Menu
            </NavLink>
            <NavLink className="nav-link" to="/about">
              About
            </NavLink>
            <NavLink className="nav-link" to="/contact">
              Contact
            </NavLink>

            {isLoggedIn ? (
              <>
                <NavLink className="nav-link position-relative" to="/wishlist">
                  <i className="fa-regular fa-heart"></i>
                  {wishlistCount > 0 && (
                    <span className="position-absolute top-0 start-100 translate-middle badge rounded-pill bg-danger">
                      {wishlistCount}
                      <span className="visually-hidden">wishlist items</span>
                    </span>
                  )}
                </NavLink>
                
                <NavLink className="nav-link position-relative" to="/cart">
                  <i className="fa-solid fa-cart-shopping"></i>
                  {cartCount > 0 && (
                    <span className="position-absolute top-0 start-100 translate-middle badge rounded-pill bg-danger">
                      {cartCount}
                      <span className="visually-hidden">cart items</span>
                    </span>
                  )}
                </NavLink>
                
                <li className="nav-item dropdown">
                  <Link
                    className="nav-link dropdown-toggle d-flex align-items-center gap-2"
                    to="#"
                    role="button"
                    data-bs-toggle="dropdown"
                    aria-expanded="false"
                  >
                    <div className="avatar-circle">
                      {username ? username.charAt(0).toUpperCase() : 'U'}
                    </div>
                    <span className="fw-semibold">Hi, {username || 'User'}</span>
                  </Link>
                  <ul className="dropdown-menu dropdown-menu-end shadow-sm">
                    <li className="dropdown-header text-muted">
                      <small>Signed in as</small>
                      <div className="fw-bold">{username || 'User'}</div>
                    </li>
                    <li><hr className="dropdown-divider" /></li>
                    <li>
                      <NavLink className="dropdown-item" to="/profile">
                        <i className="fa-regular fa-user me-2"></i> My Profile
                      </NavLink>
                    </li>
                    <li>
                      <NavLink className="dropdown-item" to="/my-orders">
                        <i className="fa-solid fa-receipt me-2"></i> My Orders
                      </NavLink>
                    </li>
                    <li>
                      <NavLink className="dropdown-item" to="/wishlist">
                        <i className="fa-solid fa-heart me-2"></i> Wishlist
                        {wishlistCount > 0 && (
                          <span className="badge bg-danger ms-2">{wishlistCount}</span>
                        )}
                      </NavLink>
                    </li>
                    <li><hr className="dropdown-divider" /></li>
                    <li>
                      <button 
                        className="dropdown-item text-danger"
                        onClick={handleLogout}
                      >
                        <i className="fa-solid fa-sign-out-alt me-2"></i> Logout
                      </button>
                    </li>
                  </ul>
                </li>
              </>
            ) : (
              <>
                <NavLink className="nav-link" to="/login">
                  <i className="fas fa-sign-in-alt me-1"></i> Login
                </NavLink>
                <NavLink className="nav-link" to="/register">
                  <i className="fas fa-user-plus me-1"></i> Register
                </NavLink>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Mobile Search Form */}
      {isSearchOpen && (
        <div className="d-lg-none p-3 bg-dark border-top">
          <form onSubmit={handleSearch}>
            <div className="input-group">
              <input
                type="text"
                className="form-control"
                placeholder="Search here..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                autoFocus
              />
              <button className="btn btn-outline-light" type="submit">
                <i className="fas fa-search"></i> Search
              </button>
            </div>
          </form>
          {searchQuery.length > 0 && searchSuggestions.length > 0 && (
            <div className="mobile-suggestions">
              {searchSuggestions.slice(0, 5).map((item) => (
                <div
                  key={item.id}
                  className="px-3 py-2 border-bottom border-dark"
                  onClick={() => handleSuggestionClick(item)}
                  style={{ cursor: 'pointer' }}
                >
                  {item.isCategory ? (
                    <div className="d-flex justify-content-between align-items-center">
                      <div>
                        <span className="text-warning">
                          <i className="fas fa-tag me-1"></i>
                          {item.name}
                        </span>
                        <br />
                        <small className="text-secondary">Browse all {item.name} dishes</small>
                      </div>
                      <i className="fas fa-arrow-right text-secondary"></i>
                    </div>
                  ) : (
                    <div className="d-flex justify-content-between align-items-center">
                      <div>
                        <span className="text-white">{item.name}</span>
                        <br />
                        <small className="text-secondary">{item.category?.replace('_', ' ')}</small>
                      </div>
                      <span className="text-warning">₹{parseFloat(item.price || 0).toFixed(2)}</span>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <style>{`
        .avatar-circle {
          width: 32px;
          height: 32px;
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          color: white;
          font-weight: bold;
          font-size: 14px;
        }
        
        /* Search Suggestions Dropdown Styles */
        .search-suggestions-dropdown {
          position: absolute;
          top: 100%;
          left: 0;
          right: 0;
          background: #1e1e1e;
          border-radius: 12px;
          box-shadow: 0 8px 24px rgba(0,0,0,0.3);
          z-index: 1000;
          max-height: 400px;
          overflow-y: auto;
          margin-top: 8px;
          border: 1px solid #333;
        }
        
        .suggestion-item {
          padding: 12px 16px;
          border-bottom: 1px solid #333;
          cursor: pointer;
          transition: background 0.2s ease;
        }
        
        .suggestion-item:hover {
          background-color: #2c2c2c;
        }
        
        .suggestion-footer {
          padding: 12px 16px;
          border-top: 1px solid #333;
        }
        
        .search-suggestions-dropdown::-webkit-scrollbar {
          width: 6px;
        }
        
        .search-suggestions-dropdown::-webkit-scrollbar-track {
          background: #333;
          border-radius: 3px;
        }
        
        .search-suggestions-dropdown::-webkit-scrollbar-thumb {
          background: #666;
          border-radius: 3px;
        }
        
        .search-suggestions-dropdown::-webkit-scrollbar-thumb:hover {
          background: #888;
        }
        
        .mobile-suggestions {
          margin-top: 8px;
          background: #1e1e1e;
          border-radius: 8px;
          max-height: 300px;
          overflow-y: auto;
        }
        
        @media (max-width: 992px) {
          .avatar-circle {
            width: 28px;
            height: 28px;
            font-size: 12px;
          }
        }
        
        .dropdown-menu {
          animation: fadeInDown 0.3s ease;
        }
        
        @keyframes fadeInDown {
          from {
            opacity: 0;
            transform: translateY(-10px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        
        .navbar-nav .nav-link {
          transition: all 0.3s ease;
        }
        
        .navbar-nav .nav-link:hover {
          color: #ff6b6b !important;
          transform: translateY(-2px);
        }
        
        .position-absolute {
          font-size: 10px;
          padding: 0 5px;
          transform: translate(50%, -50%);
        }
      `}</style>
    </nav>
  );
}

export default Navbar;