// WishlistContext.js - Fixed version with correct URL
import React, { createContext, useState, useContext, useEffect } from 'react';
import axios from 'axios';

// Set the base URL for all axios requests
const API_BASE_URL = 'http://localhost:8000';

// Create Context
const WishlistContext = createContext();

// Custom hook to use wishlist context
export const useWishlist = () => {
  const context = useContext(WishlistContext);
  if (!context) {
    throw new Error('useWishlist must be used within WishlistProvider');
  }
  return context;
};

// Provider component
export const WishlistProvider = ({ children }) => {
  const [wishlistCount, setWishlistCount] = useState(0);
  const [wishlistItems, setWishlistItems] = useState([]);
  const [loading, setLoading] = useState(false);

  // Fetch wishlist from API
  const fetchWishlist = async () => {
    const token = localStorage.getItem("access_token");
    if (!token) {
      setWishlistCount(0);
      setWishlistItems([]);
      return;
    }

    setLoading(true);
    try {
      // ✅ Use full URL with port 8000
      const response = await axios.get(`${API_BASE_URL}/api/wishlist/`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setWishlistItems(response.data);
      setWishlistCount(response.data.length);
    } catch (error) {
      // Only log if not 403 (which is expected for non-logged in users)
      if (error.response?.status !== 403) {
        console.error("Error fetching wishlist:", error);
      }
      setWishlistCount(0);
      setWishlistItems([]);
    } finally {
      setLoading(false);
    }
  };

  // Add item to wishlist
  const addToWishlist = async (foodId, foodName) => {
    const token = localStorage.getItem("access_token");
    if (!token) {
      return { success: false, message: "Please login to add to wishlist" };
    }

    try {
      // ✅ Use full URL with port 8000
      await axios.post(`${API_BASE_URL}/api/wishlist/`, 
        { food_id: foodId }, 
        { headers: { Authorization: `Bearer ${token}` } }
      );
      await fetchWishlist(); // Refresh wishlist after adding
      return { success: true, message: `"${foodName}" added to wishlist!` };
    } catch (error) {
      console.error("Error adding to wishlist:", error);
      if (error.response?.status === 400) {
        return { success: false, message: "Item already in wishlist" };
      }
      return { success: false, message: "Failed to add to wishlist" };
    }
  };

  // Remove item from wishlist
  const removeFromWishlist = async (foodId, foodName) => {
    const token = localStorage.getItem("access_token");
    if (!token) {
      return { success: false, message: "Please login to remove from wishlist" };
    }

    try {
      // ✅ Use full URL with port 8000
      await axios.delete(`${API_BASE_URL}/api/wishlist/${foodId}/`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      await fetchWishlist(); // Refresh wishlist after removing
      return { success: true, message: `"${foodName}" removed from wishlist` };
    } catch (error) {
      console.error("Error removing from wishlist:", error);
      return { success: false, message: "Failed to remove from wishlist" };
    }
  };

  // Check if an item is in wishlist
  const isInWishlist = (foodId) => {
    return wishlistItems.some(item => item.food_id === foodId);
  };

  // Clear entire wishlist
  const clearWishlist = async () => {
    const token = localStorage.getItem("access_token");
    if (!token) return { success: false };

    try {
      // Delete each item individually
      for (const item of wishlistItems) {
        await axios.delete(`${API_BASE_URL}/api/wishlist/${item.food_id}/`, {
          headers: { Authorization: `Bearer ${token}` }
        });
      }
      await fetchWishlist(); // Refresh after clearing
      return { success: true, message: "Wishlist cleared successfully" };
    } catch (error) {
      console.error("Error clearing wishlist:", error);
      return { success: false, message: "Failed to clear wishlist" };
    }
  };

  // Fetch wishlist when user logs in or component mounts
  useEffect(() => {
    fetchWishlist();

    // Listen for storage events (when user logs in/out in another tab)
    const handleStorageChange = () => {
      const token = localStorage.getItem("access_token");
      if (token) {
        fetchWishlist();
      } else {
        setWishlistCount(0);
        setWishlistItems([]);
      }
    };
    
    window.addEventListener('storage', handleStorageChange);
    
    // Listen for custom event to refresh wishlist
    const handleRefreshWishlist = () => {
      fetchWishlist();
    };
    
    window.addEventListener('refreshWishlist', handleRefreshWishlist);
    
    return () => {
      window.removeEventListener('storage', handleStorageChange);
      window.removeEventListener('refreshWishlist', handleRefreshWishlist);
    };
  }, []);

  // Return the provider with children
  return React.createElement(
    WishlistContext.Provider,
    {
      value: {
        wishlistCount,
        wishlistItems,
        loading,
        addToWishlist,
        removeFromWishlist,
        isInWishlist,
        clearWishlist,
        refreshWishlist: fetchWishlist
      }
    },
    children
  );
};