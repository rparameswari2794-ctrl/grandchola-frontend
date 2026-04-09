import { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import axios from "axios";
import { useCart } from "../context/CartContext";

function Checkout() {
  const navigate = useNavigate();
  const { cartItems, cartSummary, refreshCart } = useCart();
  const [loading, setLoading] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [toast, setToast] = useState({ show: false, message: "", type: "" });
  
  // Form state
  const [formData, setFormData] = useState({
    customer_name: "",
    customer_email: "",
    customer_phone: "",
    shipping_address: "",
    payment_method: "cod"
  });
  
  const [errors, setErrors] = useState({});

  // Load user data on mount
  useEffect(() => {
    const token = localStorage.getItem("access_token");
    const user = localStorage.getItem("user");
    
    if (!token || !user) {
      navigate("/login");
      return;
    }
    
    // Pre-fill user data
    try {
      const userData = JSON.parse(user);
      setFormData(prev => ({
        ...prev,
        customer_name: `${userData.first_name || ""} ${userData.last_name || ""}`.trim() || userData.username,
        customer_email: userData.email || ""
      }));
    } catch (e) {
      console.error("Error parsing user data:", e);
    }
    
    // Load profile data
    loadUserProfile();
  }, [navigate]);

  // Redirect if cart is empty
  useEffect(() => {
    if (cartItems.length === 0 && !loading) {
      showToast("Your cart is empty. Please add items before checkout.", "error");
      setTimeout(() => navigate("/cart"), 2000);
    }
  }, [cartItems, loading]);

  const loadUserProfile = async () => {
    try {
      const token = localStorage.getItem("access_token");
      const response = await axios.get("/api/profile/", {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      if (response.data.success) {
        const profile = response.data.profile;
        setFormData(prev => ({
          ...prev,
          customer_phone: profile.phone || "",
          shipping_address: profile.address || ""
        }));
      }
    } catch (error) {
      console.error("Error loading profile:", error);
    }
  };

  const fetchOrderDetails = async (orderId) => {
    try {
      const token = localStorage.getItem("access_token");
      const response = await axios.get("/api/orders/", {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      console.log("All orders:", response.data);
      console.log("Looking for order ID:", orderId);
      
      // Find the order by order_id
      const order = response.data.find(o => o.order_id === orderId);
      
      if (order) {
        console.log("Found order:", order);
        return order;
      } else {
        console.error("Order not found with ID:", orderId);
        return null;
      }
    } catch (error) {
      console.error("Error fetching order details:", error);
      return null;
    }
  };

  const showToast = (message, type = "success") => {
    setToast({ show: true, message, type });
    setTimeout(() => setToast({ show: false, message: "", type: "" }), 3000);
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: "" }));
    }
  };

  const validateForm = () => {
    const newErrors = {};
    
    if (!formData.customer_name.trim()) {
      newErrors.customer_name = "Full name is required";
    }
    
    if (!formData.customer_email.trim()) {
      newErrors.customer_email = "Email is required";
    } else if (!/\S+@\S+\.\S+/.test(formData.customer_email)) {
      newErrors.customer_email = "Email is invalid";
    }
    
    if (!formData.customer_phone.trim()) {
      newErrors.customer_phone = "Phone number is required";
    } else if (!/^\d{10}$/.test(formData.customer_phone)) {
      newErrors.customer_phone = "Phone number must be 10 digits";
    }
    
    if (!formData.shipping_address.trim()) {
      newErrors.shipping_address = "Shipping address is required";
    } else if (formData.shipping_address.length < 10) {
      newErrors.shipping_address = "Please enter a complete address";
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handlePlaceOrder = async () => {
    if (!validateForm()) {
      showToast("Please fill all required fields correctly", "error");
      return;
    }

    if (cartItems.length === 0) {
      showToast("Your cart is empty", "error");
      return;
    }

    setProcessing(true);
    
    try {
      const token = localStorage.getItem("access_token");
      const response = await axios.post("/api/create-order/", formData, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      console.log("Order response:", response.data);
      
      if (response.data.success) {
        if (response.data.payment_method === "cod") {
          // Wait a bit for order to be saved in database
          await new Promise(resolve => setTimeout(resolve, 1000));
          
          // Fetch complete order details using the order_id from response
          const orderDetails = await fetchOrderDetails(response.data.order_id);
          
          if (orderDetails) {
            showToast("Order placed successfully!", "success");
            // Redirect to order success page with order details
            setTimeout(() => {
              navigate("/order-success", { state: { orderData: orderDetails } });
            }, 1500);
          } else {
            // If order details not found, still redirect to my orders
            showToast("Order placed successfully!", "success");
            setTimeout(() => {
              navigate("/my-orders");
            }, 1500);
          }
        } else if (response.data.payment_method === "razorpay") {
          initializeRazorpayPayment(response.data);
        }
      }
    } catch (error) {
      console.error("Error placing order:", error);
      showToast(error.response?.data?.error || "Failed to place order", "error");
    } finally {
      setProcessing(false);
    }
  };

  const initializeRazorpayPayment = (orderData) => {
    const options = {
      key: orderData.key,
      amount: orderData.amount,
      currency: orderData.currency,
      name: "Grand Chola Restaurant",
      description: `Order ${orderData.order_id}`,
      image: "/logo.png",
      order_id: orderData.razorpay_order_id,
      handler: async function(response) {
        await verifyPayment(response, orderData.order_id);
      },
      prefill: {
        name: formData.customer_name,
        email: formData.customer_email,
        contact: formData.customer_phone
      },
      notes: {
        address: formData.shipping_address
      },
      theme: {
        color: "#dc3545"
      },
      modal: {
        ondismiss: function() {
          setProcessing(false);
          showToast("Payment cancelled", "info");
        }
      }
    };
    
    const razorpay = new window.Razorpay(options);
    razorpay.open();
  };

  const verifyPayment = async (paymentResponse, orderId) => {
    setProcessing(true);
    
    try {
      const token = localStorage.getItem("access_token");
      const response = await axios.post("/api/verify-payment/", {
        razorpay_order_id: paymentResponse.razorpay_order_id,
        razorpay_payment_id: paymentResponse.razorpay_payment_id,
        razorpay_signature: paymentResponse.razorpay_signature
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      if (response.data.success) {
        // Wait a bit for order to be updated
        await new Promise(resolve => setTimeout(resolve, 1000));
        
        const orderDetails = await fetchOrderDetails(orderId);
        
        if (orderDetails) {
          showToast("Payment successful! Order placed.", "success");
          setTimeout(() => {
            navigate("/order-success", { state: { orderData: orderDetails } });
          }, 1500);
        } else {
          showToast("Payment successful! Order placed.", "success");
          setTimeout(() => {
            navigate("/my-orders");
          }, 1500);
        }
      }
    } catch (error) {
      console.error("Payment verification failed:", error);
      showToast("Payment verification failed. Please contact support.", "error");
    } finally {
      setProcessing(false);
    }
  };

  if (cartItems.length === 0 && !loading) {
    return (
      <div className="container mt-5">
        <div className="text-center py-5">
          <i className="fas fa-shopping-cart fa-4x text-muted mb-3"></i>
          <h3>Your cart is empty</h3>
          <p>Add some items to your cart before checkout</p>
          <Link to="/menu" className="btn btn-primary">
            <i className="fas fa-utensils me-2"></i>
            Browse Menu
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="checkout-container">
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
            <i className="fas fa-credit-card text-primary me-3"></i>
            Checkout
          </h1>
          <p className="page-subtitle">Complete your order details</p>
        </div>

        <div className="row">
          {/* Checkout Form */}
          <div className="col-lg-7">
            <div className="checkout-form">
              <h4 className="form-title">
                <i className="fas fa-user me-2"></i>
                Customer Information
              </h4>
              
              <div className="row">
                <div className="col-12 mb-3">
                  <label className="form-label">Full Name *</label>
                  <input
                    type="text"
                    name="customer_name"
                    className={`form-control ${errors.customer_name ? 'is-invalid' : ''}`}
                    value={formData.customer_name}
                    onChange={handleInputChange}
                    placeholder="Enter your full name"
                  />
                  {errors.customer_name && (
                    <div className="invalid-feedback">{errors.customer_name}</div>
                  )}
                </div>
                
                <div className="col-md-6 mb-3">
                  <label className="form-label">Email Address *</label>
                  <input
                    type="email"
                    name="customer_email"
                    className={`form-control ${errors.customer_email ? 'is-invalid' : ''}`}
                    value={formData.customer_email}
                    onChange={handleInputChange}
                    placeholder="your@email.com"
                  />
                  {errors.customer_email && (
                    <div className="invalid-feedback">{errors.customer_email}</div>
                  )}
                </div>
                
                <div className="col-md-6 mb-3">
                  <label className="form-label">Phone Number *</label>
                  <input
                    type="tel"
                    name="customer_phone"
                    className={`form-control ${errors.customer_phone ? 'is-invalid' : ''}`}
                    value={formData.customer_phone}
                    onChange={handleInputChange}
                    placeholder="10-digit mobile number"
                    maxLength="10"
                  />
                  {errors.customer_phone && (
                    <div className="invalid-feedback">{errors.customer_phone}</div>
                  )}
                </div>
                
                <div className="col-12 mb-3">
                  <label className="form-label">Shipping Address *</label>
                  <textarea
                    name="shipping_address"
                    className={`form-control ${errors.shipping_address ? 'is-invalid' : ''}`}
                    value={formData.shipping_address}
                    onChange={handleInputChange}
                    rows="3"
                    placeholder="Enter your complete delivery address"
                  ></textarea>
                  {errors.shipping_address && (
                    <div className="invalid-feedback">{errors.shipping_address}</div>
                  )}
                </div>
              </div>
              
              <h4 className="form-title mt-4">
                <i className="fas fa-credit-card me-2"></i>
                Payment Method
              </h4>
              
              <div className="payment-methods">
                <div className="payment-method">
                  <input
                    type="radio"
                    id="cod"
                    name="payment_method"
                    value="cod"
                    checked={formData.payment_method === "cod"}
                    onChange={handleInputChange}
                  />
                  <label htmlFor="cod">
                    <i className="fas fa-money-bill-wave me-2"></i>
                    Cash on Delivery
                    <small className="d-block text-muted">Pay when you receive your order</small>
                  </label>
                </div>
                
                <div className="payment-method">
                  <input
                    type="radio"
                    id="razorpay"
                    name="payment_method"
                    value="razorpay"
                    checked={formData.payment_method === "razorpay"}
                    onChange={handleInputChange}
                  />
                  <label htmlFor="razorpay">
                    <i className="fas fa-credit-card me-2"></i>
                    Card / UPI / NetBanking
                    <small className="d-block text-muted">Pay securely via Razorpay</small>
                  </label>
                </div>
              </div>
            </div>
          </div>

          {/* Order Summary */}
          <div className="col-lg-5">
            <div className="order-summary">
              <h4 className="summary-title">Order Summary</h4>
              
              <div className="order-items">
                {cartItems.map((item) => (
                  <div key={item.id} className="order-item">
                    <div className="order-item-info">
                      <span className="order-item-name">{item.food_item?.name}</span>
                      <span className="order-item-quantity">x {item.quantity}</span>
                    </div>
                    <span className="order-item-price">
                      ₹{parseFloat(item.subtotal || (item.food_item?.price * item.quantity) || 0).toFixed(2)}
                    </span>
                  </div>
                ))}
              </div>
              
              <div className="summary-divider"></div>
              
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
              
              <button
                className="place-order-btn"
                onClick={handlePlaceOrder}
                disabled={processing}
              >
                {processing ? (
                  <>
                    <span className="spinner-border spinner-border-sm me-2"></span>
                    Processing...
                  </>
                ) : (
                  <>
                    <i className="fas fa-check-circle me-2"></i>
                    Place Order (₹{parseFloat(cartSummary.total || 0).toFixed(2)})
                  </>
                )}
              </button>
              
              <Link to="/cart" className="back-to-cart">
                <i className="fas fa-arrow-left me-2"></i>
                Back to Cart
              </Link>
            </div>
          </div>
        </div>
      </div>

      <style>{`
        .checkout-container {
          min-height: 100vh;
          background: #f8f9fa;
          padding: 20px 0;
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
        
        .checkout-form {
          background: white;
          border-radius: 16px;
          padding: 30px;
          box-shadow: 0 2px 12px rgba(0,0,0,0.08);
        }
        
        .form-title {
          font-size: 18px;
          font-weight: 600;
          color: #333;
          margin-bottom: 20px;
          padding-bottom: 10px;
          border-bottom: 2px solid #f0f0f0;
        }
        
        .form-label {
          font-weight: 500;
          color: #555;
          margin-bottom: 8px;
        }
        
        .form-control {
          border: 1px solid #ddd;
          border-radius: 8px;
          padding: 10px 15px;
        }
        
        .form-control:focus {
          border-color: #dc3545;
          box-shadow: 0 0 0 0.2rem rgba(220, 53, 69, 0.25);
        }
        
        .payment-methods {
          margin-top: 15px;
        }
        
        .payment-method {
          margin-bottom: 15px;
          padding: 15px;
          border: 2px solid #e0e0e0;
          border-radius: 12px;
          transition: all 0.3s ease;
        }
        
        .payment-method:hover {
          border-color: #dc3545;
        }
        
        .payment-method input[type="radio"] {
          margin-right: 10px;
          accent-color: #dc3545;
        }
        
        .payment-method label {
          cursor: pointer;
          margin: 0;
          font-weight: 500;
        }
        
        .payment-method small {
          font-weight: normal;
          margin-top: 5px;
        }
        
        .order-summary {
          background: white;
          border-radius: 16px;
          padding: 25px;
          box-shadow: 0 2px 12px rgba(0,0,0,0.08);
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
        
        .order-items {
          max-height: 300px;
          overflow-y: auto;
          margin-bottom: 15px;
        }
        
        .order-item {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 10px 0;
          border-bottom: 1px solid #f0f0f0;
        }
        
        .order-item-info {
          flex: 1;
        }
        
        .order-item-name {
          font-size: 14px;
          font-weight: 500;
          color: #333;
        }
        
        .order-item-quantity {
          font-size: 12px;
          color: #666;
          margin-left: 8px;
        }
        
        .order-item-price {
          font-size: 14px;
          font-weight: 600;
          color: #dc3545;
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
          color: #dc3545;
        }
        
        .summary-divider {
          height: 1px;
          background: #e0e0e0;
          margin: 15px 0;
        }
        
        .place-order-btn {
          width: 100%;
          padding: 14px;
          background: linear-gradient(135deg, #28a745 0%, #1e7e34 100%);
          color: white;
          border: none;
          border-radius: 8px;
          font-size: 16px;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.3s ease;
          margin-bottom: 15px;
        }
        
        .place-order-btn:hover:not(:disabled) {
          transform: translateY(-2px);
          box-shadow: 0 4px 12px rgba(40, 167, 69, 0.4);
        }
        
        .place-order-btn:disabled {
          opacity: 0.7;
          cursor: not-allowed;
        }
        
        .back-to-cart {
          display: block;
          text-align: center;
          color: #667eea;
          text-decoration: none;
          font-size: 14px;
        }
        
        .back-to-cart:hover {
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
          .checkout-form {
            padding: 20px;
            margin-bottom: 20px;
          }
          
          .page-title {
            font-size: 1.5rem;
          }
          
          .order-summary {
            position: static;
          }
        }
      `}</style>
    </div>
  );
}

export default Checkout;