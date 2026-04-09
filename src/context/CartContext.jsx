// CartContext.jsx - Fixed version with correct URL
import React, { createContext, useState, useContext, useEffect, useCallback, useRef } from 'react';
import axios from 'axios';

// Set the base URL for all axios requests
const API_BASE_URL = 'http://localhost:8000';

const CartContext = createContext();

export const useCart = () => {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used within CartProvider');
  }
  return context;
};

export const CartProvider = ({ children }) => {
  const [cartCount, setCartCount] = useState(0);
  const [cartItems, setCartItems] = useState([]);
  const [cartSummary, setCartSummary] = useState({
    subtotal: 0,
    cgst: 0,
    sgst: 0,
    total: 0
  });
  const [loading, setLoading] = useState(false);
  const hasFetchedCart = useRef(false);
  const isMounted = useRef(true);

  // Cleanup on unmount
  useEffect(() => {
    isMounted.current = true;
    return () => {
      isMounted.current = false;
    };
  }, []);

  // Fetch cart from API
  const fetchCart = useCallback(async () => {
    const token = localStorage.getItem("access_token");
    if (!token) {
      if (isMounted.current) {
        setCartCount(0);
        setCartItems([]);
        setCartSummary({ subtotal: 0, cgst: 0, sgst: 0, total: 0 });
      }
      return;
    }

    setLoading(true);
    try {
      // ✅ Use full URL with port 8000
      const response = await axios.get(`${API_BASE_URL}/api/cart/`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      if (isMounted.current) {
        const items = response.data.cart_items || [];
        setCartItems(items);
        
        // Calculate total items count
        const totalItems = items.reduce((sum, item) => sum + (item.quantity || 0), 0);
        setCartCount(totalItems);
        
        setCartSummary({
          subtotal: response.data.subtotal || 0,
          cgst: response.data.cgst || 0,
          sgst: response.data.sgst || 0,
          total: response.data.total_amount || 0
        });
      }
    } catch (error) {
      // Only log if not 403 (which is expected for non-logged in users)
      if (error.response?.status !== 403) {
        console.error("Error fetching cart:", error);
      }
      if (isMounted.current) {
        setCartCount(0);
        setCartItems([]);
      }
    } finally {
      if (isMounted.current) {
        setLoading(false);
      }
    }
  }, []);

  // Add to cart with immediate UI update
  const addToCart = async (foodId, quantity = 1) => {
    const token = localStorage.getItem("access_token");
    if (!token) {
      return { success: false, message: "Please login to add to cart" };
    }

    // Optimistic update - immediately update UI
    setCartCount(prevCount => prevCount + quantity);
    
    try {
      // ✅ Use full URL with port 8000
      const response = await axios.post(`${API_BASE_URL}/api/cart/`, 
        { food_id: foodId, quantity: quantity },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      // Fetch fresh cart data to ensure consistency
      await fetchCart();
      
      // Dispatch custom event for navbar to hear
      window.dispatchEvent(new CustomEvent('cartUpdated', { detail: { count: cartCount + quantity } }));
      
      return { success: true, message: "Item added to cart!" };
    } catch (error) {
      console.error("Error adding to cart:", error);
      // Revert optimistic update on error
      setCartCount(prevCount => prevCount - quantity);
      await fetchCart(); // Refresh to get correct state
      return { success: false, message: "Failed to add to cart" };
    }
  };

  // Update quantity with immediate UI update
  const updateQuantity = async (itemId, newQuantity) => {
    const token = localStorage.getItem("access_token");
    if (!token) return { success: false };

    // Find current item to calculate difference
    const currentItem = cartItems.find(item => item.id === itemId);
    const oldQuantity = currentItem?.quantity || 0;
    const quantityDiff = newQuantity - oldQuantity;
    
    // Optimistic update
    setCartCount(prevCount => prevCount + quantityDiff);
    
    // Update local cart items immediately
    setCartItems(prevItems => 
      prevItems.map(item => 
        item.id === itemId 
          ? { ...item, quantity: newQuantity, subtotal: (item.food_item?.price || 0) * newQuantity }
          : item
      )
    );

    try {
      // ✅ Use full URL with port 8000
      const response = await axios.put(`${API_BASE_URL}/api/cart/${itemId}/`, 
        { quantity: newQuantity },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      // Fetch fresh cart data to ensure consistency
      await fetchCart();
      
      window.dispatchEvent(new CustomEvent('cartUpdated', { detail: { count: cartCount + quantityDiff } }));
      
      return { success: true, data: response.data };
    } catch (error) {
      console.error("Error updating quantity:", error);
      // Revert optimistic update on error
      setCartCount(prevCount => prevCount - quantityDiff);
      await fetchCart(); // Refresh to get correct state
      return { success: false };
    }
  };

  // Remove from cart with immediate UI update
  const removeFromCart = async (itemId) => {
    const token = localStorage.getItem("access_token");
    if (!token) return { success: false };

    // Find item to get its quantity for optimistic update
    const itemToRemove = cartItems.find(item => item.id === itemId);
    const quantityToRemove = itemToRemove?.quantity || 0;
    
    // Optimistic update - remove from UI immediately
    setCartCount(prevCount => prevCount - quantityToRemove);
    setCartItems(prevItems => prevItems.filter(item => item.id !== itemId));

    try {
      // ✅ Use full URL with port 8000
      const response = await axios.delete(`${API_BASE_URL}/api/cart/${itemId}/`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      // Refresh cart to ensure consistency
      await fetchCart();
      
      window.dispatchEvent(new CustomEvent('cartUpdated', { detail: { count: cartCount - quantityToRemove } }));
      
      return { success: true, data: response.data };
    } catch (error) {
      console.error("Error removing from cart:", error);
      // Revert optimistic update on error
      await fetchCart(); // Refresh to get correct state
      return { success: false };
    }
  };

  // Clear cart with immediate UI update
  const clearCart = async () => {
    const token = localStorage.getItem("access_token");
    if (!token) return { success: false };

    // Optimistic update - clear UI immediately
    setCartCount(0);
    setCartItems([]);
    setCartSummary({ subtotal: 0, cgst: 0, sgst: 0, total: 0 });

    try {
      // ✅ Use full URL with port 8000
      const response = await axios.delete(`${API_BASE_URL}/api/cart/clear/`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      // Refresh cart to ensure consistency
      await fetchCart();
      
      window.dispatchEvent(new CustomEvent('cartUpdated', { detail: { count: 0 } }));
      
      return { success: true, data: response.data };
    } catch (error) {
      console.error("Error clearing cart:", error);
      // Revert optimistic update on error
      await fetchCart(); // Refresh to get correct state
      return { success: false };
    }
  };

  // Initial fetch when user is logged in
  useEffect(() => {
    const token = localStorage.getItem("access_token");
    if (token && !hasFetchedCart.current) {
      fetchCart();
      hasFetchedCart.current = true;
    }
  }, [fetchCart]);

  // Listen for login/logout events
  useEffect(() => {
    const handleStorageChange = () => {
      const token = localStorage.getItem("access_token");
      if (token) {
        fetchCart();
      } else {
        setCartCount(0);
        setCartItems([]);
        setCartSummary({ subtotal: 0, cgst: 0, sgst: 0, total: 0 });
      }
    };
    
    window.addEventListener('storage', handleStorageChange);
    
    // Listen for custom event to refresh cart
    const handleRefreshCart = () => {
      fetchCart();
    };
    
    window.addEventListener('refreshCart', handleRefreshCart);
    
    return () => {
      window.removeEventListener('storage', handleStorageChange);
      window.removeEventListener('refreshCart', handleRefreshCart);
    };
  }, [fetchCart]);

  return (
    <CartContext.Provider value={{
      cartCount,
      cartItems,
      cartSummary,
      loading,
      addToCart,
      updateQuantity,
      removeFromCart,
      clearCart,
      refreshCart: fetchCart
    }}>
      {children}
    </CartContext.Provider>
  );
};