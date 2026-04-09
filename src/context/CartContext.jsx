// CartContext.jsx - Fixed version with environment variable
import React, { createContext, useState, useContext, useEffect, useCallback, useRef } from 'react';
import axios from 'axios';

// Set the base URL using environment variable
const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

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

  useEffect(() => {
    isMounted.current = true;
    return () => {
      isMounted.current = false;
    };
  }, []);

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
      // ✅ Added /api/ to the URL
      const response = await axios.get(`${API_BASE_URL}/api/cart/`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      if (isMounted.current) {
        const items = response.data.cart_items || [];
        setCartItems(items);
        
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

  const addToCart = async (foodId, quantity = 1) => {
    const token = localStorage.getItem("access_token");
    if (!token) {
      return { success: false, message: "Please login to add to cart" };
    }

    setCartCount(prevCount => prevCount + quantity);
    
    try {
      // ✅ Added /api/ to the URL
      await axios.post(`${API_BASE_URL}/api/cart/`, 
        { food_id: foodId, quantity: quantity },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      await fetchCart();
      window.dispatchEvent(new CustomEvent('cartUpdated', { detail: { count: cartCount + quantity } }));
      
      return { success: true, message: "Item added to cart!" };
    } catch (error) {
      console.error("Error adding to cart:", error);
      setCartCount(prevCount => prevCount - quantity);
      await fetchCart();
      return { success: false, message: "Failed to add to cart" };
    }
  };

  const updateQuantity = async (itemId, newQuantity) => {
    const token = localStorage.getItem("access_token");
    if (!token) return { success: false };

    const currentItem = cartItems.find(item => item.id === itemId);
    const oldQuantity = currentItem?.quantity || 0;
    const quantityDiff = newQuantity - oldQuantity;
    
    setCartCount(prevCount => prevCount + quantityDiff);
    
    setCartItems(prevItems => 
      prevItems.map(item => 
        item.id === itemId 
          ? { ...item, quantity: newQuantity, subtotal: (item.food_item?.price || 0) * newQuantity }
          : item
      )
    );

    try {
      // ✅ Added /api/ to the URL
      await axios.put(`${API_BASE_URL}/api/cart/${itemId}/`, 
        { quantity: newQuantity },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      await fetchCart();
      window.dispatchEvent(new CustomEvent('cartUpdated', { detail: { count: cartCount + quantityDiff } }));
      
      return { success: true };
    } catch (error) {
      console.error("Error updating quantity:", error);
      setCartCount(prevCount => prevCount - quantityDiff);
      await fetchCart();
      return { success: false };
    }
  };

  const removeFromCart = async (itemId) => {
    const token = localStorage.getItem("access_token");
    if (!token) return { success: false };

    const itemToRemove = cartItems.find(item => item.id === itemId);
    const quantityToRemove = itemToRemove?.quantity || 0;
    
    setCartCount(prevCount => prevCount - quantityToRemove);
    setCartItems(prevItems => prevItems.filter(item => item.id !== itemId));

    try {
      // ✅ Added /api/ to the URL
      await axios.delete(`${API_BASE_URL}/api/cart/${itemId}/`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      await fetchCart();
      window.dispatchEvent(new CustomEvent('cartUpdated', { detail: { count: cartCount - quantityToRemove } }));
      
      return { success: true };
    } catch (error) {
      console.error("Error removing from cart:", error);
      await fetchCart();
      return { success: false };
    }
  };

  const clearCart = async () => {
    const token = localStorage.getItem("access_token");
    if (!token) return { success: false };

    setCartCount(0);
    setCartItems([]);
    setCartSummary({ subtotal: 0, cgst: 0, sgst: 0, total: 0 });

    try {
      // ✅ Added /api/ to the URL
      await axios.delete(`${API_BASE_URL}/api/cart/clear/`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      await fetchCart();
      window.dispatchEvent(new CustomEvent('cartUpdated', { detail: { count: 0 } }));
      
      return { success: true };
    } catch (error) {
      console.error("Error clearing cart:", error);
      await fetchCart();
      return { success: false };
    }
  };

  useEffect(() => {
    const token = localStorage.getItem("access_token");
    if (token && !hasFetchedCart.current) {
      fetchCart();
      hasFetchedCart.current = true;
    }
  }, [fetchCart]);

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