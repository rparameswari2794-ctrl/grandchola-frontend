// WishlistContext.js - Fixed version with environment variable
import React, { createContext, useState, useContext, useEffect } from 'react';
import axios from 'axios';

// Set the base URL using environment variable
const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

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
      // ✅ Added /api/ to the URL
      const response = await axios.get(`${API_BASE_URL}/api/wishlist/`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setWishlistItems(response.data);
      setWishlistCount(response.data.length);
    } catch (error) {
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
      // ✅ Added /api/ to the URL
      await axios.post(`${API_BASE_URL}/api/wishlist/`, 
        { food_id: foodId }, 
        { headers: { Authorization: `Bearer ${token}` } }
      );
      await fetchWishlist();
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
      // ✅ Added /api/ to the URL
      await axios.delete(`${API_BASE_URL}/api/wishlist/${foodId}/`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      await fetchWishlist();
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
      for (const item of wishlistItems) {
        // ✅ Added /api/ to the URL
        await axios.delete(`${API_BASE_URL}/api/wishlist/${item.food_id}/`, {
          headers: { Authorization: `Bearer ${token}` }
        });
      }
      await fetchWishlist();
      return { success: true, message: "Wishlist cleared successfully" };
    } catch (error) {
      console.error("Error clearing wishlist:", error);
      return { success: false, message: "Failed to clear wishlist" };
    }
  };

  // Fetch wishlist when user logs in or component mounts
  useEffect(() => {
    fetchWishlist();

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
    
    const handleRefreshWishlist = () => {
      fetchWishlist();
    };
    
    window.addEventListener('refreshWishlist', handleRefreshWishlist);
    
    return () => {
      window.removeEventListener('storage', handleStorageChange);
      window.removeEventListener('refreshWishlist', handleRefreshWishlist);
    };
  }, []);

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