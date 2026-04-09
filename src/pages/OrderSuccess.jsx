import { useState, useEffect } from "react";
import { useNavigate, Link, useLocation } from "react-router-dom";
import axios from "axios";

function OrderSuccess() {
  const navigate = useNavigate();
  const location = useLocation();
  const [orderDetails, setOrderDetails] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [imageErrors, setImageErrors] = useState({});

  useEffect(() => {
    // Get order data from location state or localStorage
    const orderData = location.state?.orderData;
    const savedOrder = localStorage.getItem("lastOrder");
    
    if (orderData) {
      setOrderDetails(orderData);
      setLoading(false);
      // Save to localStorage for backup
      localStorage.setItem("lastOrder", JSON.stringify(orderData));
    } else if (savedOrder) {
      const parsedOrder = JSON.parse(savedOrder);
      setOrderDetails(parsedOrder);
      setLoading(false);
    } else {
      // If no order data, fetch from API
      fetchLastOrder();
    }
  }, [location, navigate]);

  const fetchLastOrder = async () => {
    try {
      const token = localStorage.getItem("access_token");
      const response = await axios.get("/api/orders/", {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      if (response.data && response.data.length > 0) {
        const lastOrder = response.data[0];
        setOrderDetails(lastOrder);
        localStorage.setItem("lastOrder", JSON.stringify(lastOrder));
      } else {
        setTimeout(() => {
          navigate("/my-orders");
        }, 3000);
        setError("No order found. Redirecting to orders...");
      }
    } catch (error) {
      console.error("Error fetching order:", error);
      setTimeout(() => {
        navigate("/my-orders");
      }, 3000);
      setError("Could not load order details. Redirecting to orders...");
    } finally {
      setLoading(false);
    }
  };

  const getImageUrl = (foodItem) => {
    if (imageErrors[foodItem?.id]) {
      return "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='60' height='60' viewBox='0 0 60 60'%3E%3Crect width='60' height='60' fill='%23f0f0f0'/%3E%3Ctext x='50%25' y='50%25' text-anchor='middle' dy='.3em' fill='%23999' font-size='12'%3E🍕%3C/text%3E%3C/svg%3E";
    }
    
    // Check multiple possible image fields
    const imagePath = foodItem?.image || foodItem?.image_url || foodItem?.image_path;
    
    if (!imagePath) {
      return "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='60' height='60' viewBox='0 0 60 60'%3E%3Crect width='60' height='60' fill='%23f0f0f0'/%3E%3Ctext x='50%25' y='50%25' text-anchor='middle' dy='.3em' fill='%23999' font-size='12'%3E🍕%3C/text%3E%3C/svg%3E";
    }
    
    // Handle absolute URLs
    if (imagePath.startsWith('http://') || imagePath.startsWith('https://')) {
      return imagePath;
    }
    
    // Handle relative paths
    if (imagePath.startsWith('/media/')) {
      return `http://localhost:8000${imagePath}`;
    }
    
    if (imagePath.startsWith('/')) {
      return `http://localhost:8000${imagePath}`;
    }
    
    // Default case
    return `http://localhost:8000/media/${imagePath}`;
  };

  const handleImageError = (foodId) => {
    setImageErrors(prev => ({ ...prev, [foodId]: true }));
  };

  const formatDate = (dateString) => {
    if (!dateString) return "N/A";
    const date = new Date(dateString);
    return date.toLocaleString('en-IN', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    });
  };

  const getStatusBadge = (status) => {
    const statusConfig = {
      'pending': { class: 'badge-warning', icon: 'fa-clock', text: 'Pending' },
      'confirmed': { class: 'badge-info', icon: 'fa-check-circle', text: 'Confirmed' },
      'preparing': { class: 'badge-primary', icon: 'fa-utensils', text: 'Preparing' },
      'packed': { class: 'badge-secondary', icon: 'fa-box', text: 'Packed' },
      'out_for_delivery': { class: 'badge-info', icon: 'fa-truck', text: 'Out for Delivery' },
      'delivered': { class: 'badge-success', icon: 'fa-check-double', text: 'Delivered' },
      'cancelled': { class: 'badge-danger', icon: 'fa-times-circle', text: 'Cancelled' }
    };
    
    const config = statusConfig[status] || statusConfig['pending'];
    return (
      <span className={`badge ${config.class}`}>
        <i className={`fas ${config.icon} me-1`}></i>
        {config.text}
      </span>
    );
  };

  const getPaymentMethodIcon = (method) => {
    switch(method) {
      case 'cod':
        return <i className="fas fa-money-bill-wave me-2"></i>;
      case 'razorpay':
        return <i className="fas fa-credit-card me-2"></i>;
      default:
        return <i className="fas fa-wallet me-2"></i>;
    }
  };

  const getPaymentMethodText = (method) => {
    switch(method) {
      case 'cod':
        return 'Cash on Delivery';
      case 'razorpay':
        return 'Card / UPI / NetBanking';
      default:
        return method;
    }
  };

  // Helper function to get order items (handles different data structures)
  const getOrderItems = () => {
    if (!orderDetails) return [];
    
    // Try different possible structures
    if (orderDetails.order_items && Array.isArray(orderDetails.order_items)) {
      return orderDetails.order_items;
    }
    if (orderDetails.items && Array.isArray(orderDetails.items)) {
      return orderDetails.items;
    }
    if (orderDetails.cart_items && Array.isArray(orderDetails.cart_items)) {
      return orderDetails.cart_items;
    }
    
    return [];
  };

  // Helper function to get food item from order item
  const getFoodItem = (item) => {
    return item.food_item || item.food || item;
  };

  // Helper function to get quantity
  const getQuantity = (item) => {
    return item.quantity || 1;
  };

  // Helper function to get price
  const getPrice = (item) => {
    const foodItem = getFoodItem(item);
    return item.price || foodItem?.price || 0;
  };

  // Helper function to get subtotal
  const getSubtotal = (item) => {
    return item.subtotal || (getPrice(item) * getQuantity(item)) || 0;
  };

  if (loading) {
    return (
      <div className="container mt-5">
        <div className="text-center py-5">
          <div className="spinner-border text-primary" role="status">
            <span className="visually-hidden">Loading...</span>
          </div>
          <p className="mt-3">Loading order details...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container mt-5">
        <div className="text-center py-5">
          <i className="fas fa-exclamation-triangle fa-4x text-warning mb-3"></i>
          <h3>{error}</h3>
          <Link to="/my-orders" className="btn btn-primary mt-3">
            View My Orders
          </Link>
        </div>
      </div>
    );
  }

  const orderItems = getOrderItems();

  return (
    <div className="order-success-container">
      <div className="container my-5">
        {/* Success Header */}
        <div className="success-header text-center">
          <div className="success-icon">
            <i className="fas fa-check-circle"></i>
          </div>
          <h1 className="success-title">Order Placed Successfully!</h1>
          <p className="success-message">
            Thank you for your order! Your food will be delivered soon.
          </p>
        </div>

        {/* Order ID Card */}
        <div className="order-id-card">
          <div className="order-id-header">
            <i className="fas fa-receipt"></i>
            <span>ORDER ID</span>
          </div>
          <div className="order-id-value">{orderDetails?.order_id}</div>
          <div className="order-id-date">
            <i className="far fa-calendar-alt me-2"></i>
            {formatDate(orderDetails?.created_at)}
          </div>
        </div>

        <div className="row">
          {/* Order Details */}
          <div className="col-lg-8">
            <div className="order-details-card">
              <h4 className="card-title">
                <i className="fas fa-shopping-bag me-2"></i>
                Order Items
              </h4>
              
              <div className="order-items-list">
                {orderItems.length === 0 ? (
                  <div className="text-center py-4">
                    <i className="fas fa-box-open fa-3x text-muted mb-3"></i>
                    <p>No items found</p>
                  </div>
                ) : (
                  orderItems.map((item, index) => {
                    const foodItem = getFoodItem(item);
                    const quantity = getQuantity(item);
                    const price = getPrice(item);
                    const subtotal = getSubtotal(item);
                    
                    return (
                      <div key={index} className="order-item">
                        <div className="order-item-image">
                          <img 
                            src={getImageUrl(foodItem)} 
                            alt={foodItem?.name || "Food Item"}
                            onError={() => handleImageError(foodItem?.id)}
                          />
                        </div>
                        <div className="order-item-details">
                          <h6 className="order-item-name">{foodItem?.name || "Food Item"}</h6>
                          <p className="order-item-price">₹{parseFloat(price).toFixed(2)}</p>
                        </div>
                        <div className="order-item-quantity">
                          <span className="quantity-badge">x {quantity}</span>
                        </div>
                        <div className="order-item-total">
                          <strong>₹{parseFloat(subtotal).toFixed(2)}</strong>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {/* Delivery Address */}
              <div className="delivery-address">
                <h5>
                  <i className="fas fa-location-dot me-2"></i>
                  Delivery Address
                </h5>
                <p>
                  <strong>{orderDetails?.customer_name}</strong><br />
                  {orderDetails?.customer_phone}<br />
                  {orderDetails?.shipping_address}
                </p>
              </div>
            </div>
          </div>

          {/* Order Summary */}
          <div className="col-lg-4">
            <div className="summary-card">
              <h4 className="card-title">
                <i className="fas fa-chart-line me-2"></i>
                Order Summary
              </h4>
              
              <div className="summary-details">
                <div className="summary-row">
                  <span>Subtotal:</span>
                  <span>₹{parseFloat(orderDetails?.subtotal || 0).toFixed(2)}</span>
                </div>
                
                <div className="summary-row">
                  <span>CGST (2.5%):</span>
                  <span>₹{parseFloat(orderDetails?.cgst || 0).toFixed(2)}</span>
                </div>
                
                <div className="summary-row">
                  <span>SGST (2.5%):</span>
                  <span>₹{parseFloat(orderDetails?.sgst || 0).toFixed(2)}</span>
                </div>
                
                <div className="summary-divider"></div>
                
                <div className="summary-row total">
                  <span>Total Amount:</span>
                  <span>₹{parseFloat(orderDetails?.total_amount || 0).toFixed(2)}</span>
                </div>
              </div>
              
              <div className="payment-info">
                <h6>Payment Information</h6>
                <div className="payment-method">
                  {getPaymentMethodIcon(orderDetails?.payment_method)}
                  {getPaymentMethodText(orderDetails?.payment_method)}
                </div>
                <div className="payment-status">
                  <span>Status: </span>
                  <span className={`payment-badge ${orderDetails?.payment_status === 'paid' ? 'badge-success' : 'badge-warning'}`}>
                    {orderDetails?.payment_status?.toUpperCase() || 'PENDING'}
                  </span>
                </div>
              </div>
            </div>

            {/* Order Status */}
            <div className="status-card">
              <h4 className="card-title">
                <i className="fas fa-truck me-2"></i>
                Order Status
              </h4>
              
              <div className="status-timeline">
                <div className={`status-step ${orderDetails?.order_status === 'pending' ? 'active' : orderDetails?.order_status === 'confirmed' || orderDetails?.order_status === 'preparing' || orderDetails?.order_status === 'packed' || orderDetails?.order_status === 'out_for_delivery' || orderDetails?.order_status === 'delivered' ? 'completed' : ''}`}>
                  <div className="status-icon">
                    <i className="fas fa-clock"></i>
                  </div>
                  <div className="status-content">
                    <strong>Order Placed</strong>
                    <small>Order received</small>
                  </div>
                </div>
                
                <div className={`status-step ${orderDetails?.order_status === 'confirmed' ? 'active' : orderDetails?.order_status === 'preparing' || orderDetails?.order_status === 'packed' || orderDetails?.order_status === 'out_for_delivery' || orderDetails?.order_status === 'delivered' ? 'completed' : ''}`}>
                  <div className="status-icon">
                    <i className="fas fa-check-circle"></i>
                  </div>
                  <div className="status-content">
                    <strong>Order Confirmed</strong>
                    <small>Restaurant accepted order</small>
                  </div>
                </div>
                
                <div className={`status-step ${orderDetails?.order_status === 'preparing' ? 'active' : orderDetails?.order_status === 'packed' || orderDetails?.order_status === 'out_for_delivery' || orderDetails?.order_status === 'delivered' ? 'completed' : ''}`}>
                  <div className="status-icon">
                    <i className="fas fa-utensils"></i>
                  </div>
                  <div className="status-content">
                    <strong>Preparing</strong>
                    <small>Chef is preparing your food</small>
                  </div>
                </div>
                
                <div className={`status-step ${orderDetails?.order_status === 'packed' ? 'active' : orderDetails?.order_status === 'out_for_delivery' || orderDetails?.order_status === 'delivered' ? 'completed' : ''}`}>
                  <div className="status-icon">
                    <i className="fas fa-box"></i>
                  </div>
                  <div className="status-content">
                    <strong>Packed</strong>
                    <small>Order is ready for delivery</small>
                  </div>
                </div>
                
                <div className={`status-step ${orderDetails?.order_status === 'out_for_delivery' ? 'active' : orderDetails?.order_status === 'delivered' ? 'completed' : ''}`}>
                  <div className="status-icon">
                    <i className="fas fa-truck"></i>
                  </div>
                  <div className="status-content">
                    <strong>Out for Delivery</strong>
                    <small>Delivery partner on the way</small>
                  </div>
                </div>
                
                <div className={`status-step ${orderDetails?.order_status === 'delivered' ? 'active completed' : ''}`}>
                  <div className="status-icon">
                    <i className="fas fa-home"></i>
                  </div>
                  <div className="status-content">
                    <strong>Delivered</strong>
                    <small>Enjoy your meal!</small>
                  </div>
                </div>
              </div>
              
              <div className="current-status">
                Current Status: {getStatusBadge(orderDetails?.order_status)}
              </div>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="action-buttons">
          <Link to="/menu" className="btn btn-primary btn-lg">
            <i className="fas fa-utensils me-2"></i>
            Order More Food
          </Link>
          <Link to="/my-orders" className="btn btn-outline-primary btn-lg">
            <i className="fas fa-list me-2"></i>
            View All Orders
          </Link>
        </div>
      </div>

      <style>{`
        /* Your existing styles remain the same */
        .order-success-container {
          min-height: 100vh;
          background: linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%);
          padding: 40px 0;
        }
        
        .success-header {
          margin-bottom: 40px;
          animation: fadeInDown 0.5s ease;
        }
        
        .success-icon {
          width: 80px;
          height: 80px;
          background: #28a745;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          margin: 0 auto 20px;
          animation: scaleIn 0.5s ease;
        }
        
        .success-icon i {
          font-size: 50px;
          color: white;
        }
        
        .success-title {
          font-size: 32px;
          font-weight: 700;
          color: #28a745;
          margin-bottom: 10px;
        }
        
        .success-message {
          font-size: 16px;
          color: #666;
        }
        
        .order-id-card {
          background: white;
          border-radius: 16px;
          padding: 25px;
          text-align: center;
          margin-bottom: 30px;
          box-shadow: 0 4px 20px rgba(0,0,0,0.1);
          animation: fadeInUp 0.5s ease;
        }
        
        .order-id-header {
          font-size: 14px;
          color: #666;
          letter-spacing: 2px;
          margin-bottom: 10px;
        }
        
        .order-id-value {
          font-size: 32px;
          font-weight: 700;
          color: #dc3545;
          font-family: monospace;
          letter-spacing: 2px;
          margin-bottom: 10px;
        }
        
        .order-id-date {
          font-size: 14px;
          color: #999;
        }
        
        .order-details-card, .summary-card, .status-card {
          background: white;
          border-radius: 16px;
          padding: 25px;
          margin-bottom: 25px;
          box-shadow: 0 2px 12px rgba(0,0,0,0.08);
        }
        
        .card-title {
          font-size: 20px;
          font-weight: 600;
          color: #333;
          margin-bottom: 20px;
          padding-bottom: 10px;
          border-bottom: 2px solid #f0f0f0;
        }
        
        .order-items-list {
          max-height: 400px;
          overflow-y: auto;
        }
        
        .order-item {
          display: flex;
          align-items: center;
          gap: 15px;
          padding: 15px;
          border-bottom: 1px solid #f0f0f0;
          transition: background 0.3s ease;
        }
        
        .order-item:hover {
          background: #f8f9fa;
        }
        
        .order-item-image {
          width: 60px;
          height: 60px;
          border-radius: 8px;
          overflow: hidden;
          flex-shrink: 0;
          background: #f8f9fa;
        }
        
        .order-item-image img {
          width: 100%;
          height: 100%;
          object-fit: cover;
        }
        
        .order-item-details {
          flex: 2;
        }
        
        .order-item-name {
          font-size: 16px;
          font-weight: 600;
          color: #333;
          margin: 0 0 5px;
        }
        
        .order-item-price {
          font-size: 14px;
          color: #666;
          margin: 0;
        }
        
        .order-item-quantity {
          flex-shrink: 0;
        }
        
        .quantity-badge {
          display: inline-block;
          padding: 5px 10px;
          background: #f0f0f0;
          border-radius: 20px;
          font-size: 14px;
          font-weight: 600;
          color: #666;
        }
        
        .order-item-total {
          flex-shrink: 0;
          min-width: 100px;
          text-align: right;
        }
        
        .order-item-total strong {
          font-size: 16px;
          color: #dc3545;
        }
        
        .delivery-address {
          margin-top: 20px;
          padding-top: 20px;
          border-top: 2px solid #f0f0f0;
        }
        
        .delivery-address h5 {
          font-size: 16px;
          font-weight: 600;
          color: #333;
          margin-bottom: 15px;
        }
        
        .delivery-address p {
          margin: 0;
          line-height: 1.6;
          color: #666;
        }
        
        .summary-details {
          margin-bottom: 20px;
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
          margin: 10px 0;
        }
        
        .payment-info {
          padding-top: 20px;
          border-top: 2px solid #f0f0f0;
        }
        
        .payment-info h6 {
          font-size: 14px;
          font-weight: 600;
          color: #666;
          margin-bottom: 10px;
        }
        
        .payment-method {
          padding: 10px;
          background: #f8f9fa;
          border-radius: 8px;
          margin-bottom: 10px;
        }
        
        .payment-status {
          display: flex;
          justify-content: space-between;
          align-items: center;
        }
        
        .payment-badge {
          padding: 5px 12px;
          border-radius: 20px;
          font-size: 12px;
          font-weight: 600;
        }
        
        .badge-success {
          background: #d4edda;
          color: #155724;
        }
        
        .badge-warning {
          background: #fff3cd;
          color: #856404;
        }
        
        .badge-info {
          background: #d1ecf1;
          color: #0c5460;
        }
        
        .badge-primary {
          background: #cce5ff;
          color: #004085;
        }
        
        .badge-secondary {
          background: #e2e3e5;
          color: #383d41;
        }
        
        .badge-danger {
          background: #f8d7da;
          color: #721c24;
        }
        
        .status-timeline {
          margin-bottom: 20px;
        }
        
        .status-step {
          display: flex;
          gap: 15px;
          padding: 15px 0;
          position: relative;
          opacity: 0.4;
        }
        
        .status-step.active {
          opacity: 1;
        }
        
        .status-step.completed {
          opacity: 1;
        }
        
        .status-step.completed .status-icon {
          background: #28a745;
          color: white;
        }
        
        .status-step:not(:last-child):before {
          content: '';
          position: absolute;
          left: 22px;
          top: 50px;
          bottom: -15px;
          width: 2px;
          background: #e0e0e0;
        }
        
        .status-step.active:not(:last-child):before,
        .status-step.completed:not(:last-child):before {
          background: #28a745;
        }
        
        .status-icon {
          width: 45px;
          height: 45px;
          background: #f0f0f0;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
          z-index: 1;
        }
        
        .status-icon i {
          font-size: 20px;
          color: #666;
        }
        
        .status-step.active .status-icon {
          background: #dc3545;
        }
        
        .status-step.active .status-icon i {
          color: white;
        }
        
        .status-content {
          flex: 1;
        }
        
        .status-content strong {
          display: block;
          font-size: 14px;
          color: #333;
          margin-bottom: 5px;
        }
        
        .status-content small {
          font-size: 12px;
          color: #666;
        }
        
        .current-status {
          padding: 15px;
          background: #f8f9fa;
          border-radius: 8px;
          text-align: center;
        }
        
        .action-buttons {
          display: flex;
          gap: 20px;
          justify-content: center;
          margin-top: 30px;
          flex-wrap: wrap;
        }
        
        .action-buttons .btn {
          padding: 12px 30px;
          border-radius: 50px;
        }
        
        @keyframes fadeInDown {
          from {
            opacity: 0;
            transform: translateY(-20px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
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
        
        @keyframes scaleIn {
          from {
            transform: scale(0);
          }
          to {
            transform: scale(1);
          }
        }
        
        @media (max-width: 768px) {
          .order-item {
            flex-wrap: wrap;
          }
          
          .order-item-total {
            width: 100%;
            text-align: left;
            margin-top: 10px;
          }
          
          .action-buttons {
            flex-direction: column;
          }
          
          .action-buttons .btn {
            width: 100%;
          }
          
          .success-title {
            font-size: 24px;
          }
          
          .order-id-value {
            font-size: 20px;
          }
        }
      `}</style>
    </div>
  );
}

export default OrderSuccess;