import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";

function Dashboard() {
  const navigate = useNavigate();
  const [dashboardData, setDashboardData] = useState(null);
  const [lastOrder, setLastOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState(null);
  const [cancelling, setCancelling] = useState(false);
  const [trackingProgress, setTrackingProgress] = useState(0);

  useEffect(() => {
    const userData = localStorage.getItem("user");
    if (userData) {
      setUser(JSON.parse(userData));
    }
    fetchDashboardData();
    fetchLastOrder();
  }, []);

  const fetchDashboardData = async () => {
    try {
      const response = await axios.get("/api/dashboard/");
      setDashboardData(response.data);
    } catch (error) {
      console.error("Error fetching dashboard:", error);
    }
  };

  const fetchLastOrder = async () => {
    try {
      const response = await axios.get("/api/orders/");
      const orders = response.data;
      if (orders && orders.length > 0) {
        const last = orders[0];
        setLastOrder(last);
        
        // Calculate tracking progress based on order status
        calculateTrackingProgress(last.order_status);
      }
    } catch (error) {
      console.error("Error fetching last order:", error);
    } finally {
      setLoading(false);
    }
  };

  const calculateTrackingProgress = (status) => {
    const progressMap = {
      'pending': 10,
      'confirmed': 25,
      'preparing': 40,
      'shipped': 60,
      'out_for_delivery': 80,
      'delivered': 100,
      'cancelled': 0
    };
    setTrackingProgress(progressMap[status] || 0);
  };

  const cancelOrder = async () => {
    if (!window.confirm("Are you sure you want to cancel this order?")) {
      return;
    }

    setCancelling(true);
    try {
      const response = await axios.post(`/api/order/${lastOrder.order_id}/cancel/`);
      if (response.data.success) {
        alert(response.data.message);
        fetchLastOrder(); // Refresh order
      }
    } catch (error) {
      alert(error.response?.data?.error || "Failed to cancel order");
    } finally {
      setCancelling(false);
    }
  };

  const getStatusIcon = (status) => {
    const icons = {
      'pending': '⏳',
      'confirmed': '✅',
      'preparing': '👨‍🍳',
      'shipped': '📦',
      'out_for_delivery': '🚚',
      'delivered': '🎉',
      'cancelled': '❌'
    };
    return icons[status] || '📋';
  };

  const getStatusColor = (status) => {
    const colors = {
      'pending': '#ffc107',
      'confirmed': '#17a2b8',
      'preparing': '#fd7e14',
      'shipped': '#007bff',
      'out_for_delivery': '#6f42c1',
      'delivered': '#28a745',
      'cancelled': '#dc3545'
    };
    return colors[status] || '#6c757d';
  };

  const getEstimatedDelivery = () => {
    if (!lastOrder) return "N/A";
    if (lastOrder.order_status === 'delivered') return "Delivered";
    if (lastOrder.order_status === 'out_for_delivery') return "Today (30-45 min)";
    if (lastOrder.order_status === 'shipped') return "Today (1-2 hours)";
    if (lastOrder.order_status === 'confirmed') return "Today (2-3 hours)";
    return "Processing";
  };

  if (loading) {
    return (
      <div className="d-flex justify-content-center align-items-center" style={{ height: "60vh" }}>
        <div className="spinner-border text-primary" role="status">
          <span className="visually-hidden">Loading...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="container mt-4 mb-5">
      <div className="row">
        <div className="col-md-12">
          {/* Welcome Card */}
          <div className="card shadow mb-4">
            <div className="card-header bg-gradient-primary text-white" style={{ background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)' }}>
              <div className="d-flex justify-content-between align-items-center">
                <div>
                  <h3 className="mb-0">
                    <i className="fas fa-user-circle me-2"></i>
                    Welcome back, {user?.first_name || user?.username}!
                  </h3>
                  <p className="mb-0 mt-2 opacity-75">
                    <i className="fas fa-calendar-alt me-1"></i>
                    {new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
                  </p>
                </div>
                <div className="text-end">
                  <div className="bg-white rounded-circle p-3 d-inline-block">
                    <i className="fas fa-utensils text-primary fa-2x"></i>
                  </div>
                </div>
              </div>
            </div>
            <div className="card-body">
              <div className="row">
                <div className="col-md-4 mb-3">
                  <div className="card bg-light">
                    <div className="card-body text-center">
                      <i className="fas fa-shopping-bag fa-2x text-primary mb-2"></i>
                      <h5>Total Orders</h5>
                      <h2 className="text-primary">{dashboardData?.recent_orders?.length || 0}</h2>
                    </div>
                  </div>
                </div>
                <div className="col-md-4 mb-3">
                  <div className="card bg-light">
                    <div className="card-body text-center">
                      <i className="fas fa-star fa-2x text-warning mb-2"></i>
                      <h5>Total Spent</h5>
                      <h2 className="text-success">
                        ₹{dashboardData?.recent_orders?.reduce((sum, order) => sum + parseFloat(order.total_amount), 0).toFixed(2) || 0}
                      </h2>
                    </div>
                  </div>
                </div>
                <div className="col-md-4 mb-3">
                  <div className="card bg-light">
                    <div className="card-body text-center">
                      <i className="fas fa-robot fa-2x text-info mb-2"></i>
                      <h5>Chat Sessions</h5>
                      <h2 className="text-info">{dashboardData?.chat_history_count || 0}</h2>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Last Order Section */}
          {lastOrder && (
            <div className="card shadow mb-4">
              <div className="card-header bg-white border-bottom">
                <h4 className="mb-0">
                  <i className="fas fa-shopping-cart text-primary me-2"></i>
                  Last Order #{lastOrder.order_id}
                </h4>
              </div>
              <div className="card-body">
                {/* Order Status Header */}
                <div className="d-flex justify-content-between align-items-center mb-4">
                  <div>
                    <span className="badge bg-secondary me-2">
                      <i className="far fa-calendar-alt me-1"></i>
                      {new Date(lastOrder.created_at).toLocaleString()}
                    </span>
                    <span className="badge bg-info">
                      <i className="fas fa-tag me-1"></i>
                      {lastOrder.payment_method.toUpperCase()}
                    </span>
                  </div>
                  <div className="text-end">
                    <span className="fw-bold">Total: </span>
                    <span className="h5 text-primary">₹{lastOrder.total_amount}</span>
                  </div>
                </div>

                {/* Order Items */}
                <div className="mb-4">
                  <h6 className="fw-bold">
                    <i className="fas fa-list-ul me-2"></i>
                    Order Items
                  </h6>
                  <div className="table-responsive">
                    <table className="table table-sm">
                      <thead>
                        <tr>
                          <th>Item</th>
                          <th>Quantity</th>
                          <th>Price</th>
                          <th>Subtotal</th>
                        </tr>
                      </thead>
                      <tbody>
                        {lastOrder.order_items?.map((item, idx) => (
                          <tr key={idx}>
                            <td>{item.food_item?.name}</td>
                            <td>{item.quantity}</td>
                            <td>₹{item.price}</td>
                            <td>₹{item.subtotal}</td>
                          </tr>
                        ))}
                      </tbody>
                      <tfoot>
                        <tr>
                          <td colSpan="3" className="text-end fw-bold">Subtotal:</td>
                          <td>₹{lastOrder.subtotal}</td>
                        </tr>
                        <tr>
                          <td colSpan="3" className="text-end">CGST (2.5%):</td>
                          <td>₹{lastOrder.cgst}</td>
                        </tr>
                        <tr>
                          <td colSpan="3" className="text-end">SGST (2.5%):</td>
                          <td>₹{lastOrder.sgst}</td>
                        </tr>
                        <tr className="table-active">
                          <td colSpan="3" className="text-end fw-bold">Total:</td>
                          <td className="fw-bold text-primary">₹{lastOrder.total_amount}</td>
                        </tr>
                      </tfoot>
                    </table>
                  </div>
                </div>

                {/* Delivery Address */}
                <div className="mb-4 p-3 bg-light rounded">
                  <h6 className="fw-bold">
                    <i className="fas fa-map-marker-alt me-2 text-danger"></i>
                    Delivery Address
                  </h6>
                  <p className="mb-0">{lastOrder.shipping_address}</p>
                  <small className="text-muted">
                    <i className="fas fa-phone me-1"></i>
                    {lastOrder.customer_phone}
                  </small>
                </div>

                {/* Tracking Section */}
                <div className="tracking-section p-3 bg-white rounded border">
                  <h5 className="mb-3">
                    <i className="fas fa-map-marked-alt me-2 text-primary"></i>
                    Order Tracking
                  </h5>

                  {/* Current Status Banner */}
                  <div className="alert alert-info mb-3">
                    <div className="d-flex align-items-center">
                      <div className="me-3">
                        <span style={{ fontSize: '2rem' }}>{getStatusIcon(lastOrder.order_status)}</span>
                      </div>
                      <div>
                        <strong>Current Status:</strong> {lastOrder.order_status.replace(/_/g, ' ').toUpperCase()}
                        <br />
                        <small>
                          {lastOrder.order_status === 'delivered' 
                            ? 'Your order has been delivered successfully! 🎉' 
                            : lastOrder.order_status === 'out_for_delivery'
                            ? 'Your order is out for delivery! Our delivery partner will reach you shortly.'
                            : lastOrder.order_status === 'cancelled'
                            ? 'This order has been cancelled.'
                            : `Estimated delivery: ${getEstimatedDelivery()}`}
                        </small>
                      </div>
                    </div>
                  </div>

                  {/* Progress Bar */}
                  {lastOrder.order_status !== 'cancelled' && (
                    <div className="mb-4">
                      <div className="progress" style={{ height: '10px' }}>
                        <div
                          className="progress-bar progress-bar-striped progress-bar-animated"
                          style={{ 
                            width: `${trackingProgress}%`,
                            backgroundColor: getStatusColor(lastOrder.order_status)
                          }}
                        ></div>
                      </div>
                      <div className="d-flex justify-content-between mt-2 small text-muted">
                        <span>Order Placed</span>
                        <span>Confirmed</span>
                        <span>Preparing</span>
                        <span>Shipped</span>
                        <span>Out for Delivery</span>
                        <span>Delivered</span>
                      </div>
                    </div>
                  )}

                  {/* Tracking Timeline */}
                  <div className="timeline mt-4">
                    <h6 className="fw-bold mb-3">Order Timeline</h6>
                    <div className="position-relative">
                      {/* Timeline Item 1 */}
                      <div className="d-flex mb-3">
                        <div className="flex-shrink-0">
                          <div className="rounded-circle bg-success p-2" style={{ width: '40px', height: '40px', textAlign: 'center' }}>
                            <i className="fas fa-check text-white"></i>
                          </div>
                        </div>
                        <div className="flex-grow-1 ms-3">
                          <h6 className="mb-0">Order Placed</h6>
                          <small className="text-muted">{new Date(lastOrder.created_at).toLocaleString()}</small>
                        </div>
                      </div>

                      {/* Timeline Item 2 */}
                      {lastOrder.order_status !== 'pending' && (
                        <div className="d-flex mb-3">
                          <div className="flex-shrink-0">
                            <div className={`rounded-circle p-2 ${lastOrder.order_status !== 'pending' ? 'bg-success' : 'bg-secondary'}`} style={{ width: '40px', height: '40px', textAlign: 'center' }}>
                              <i className="fas fa-check text-white"></i>
                            </div>
                          </div>
                          <div className="flex-grow-1 ms-3">
                            <h6 className="mb-0">Order Confirmed</h6>
                            <small className="text-muted">Restaurant has accepted your order</small>
                          </div>
                        </div>
                      )}

                      {/* Timeline Item 3 */}
                      {['preparing', 'shipped', 'out_for_delivery', 'delivered'].includes(lastOrder.order_status) && (
                        <div className="d-flex mb-3">
                          <div className="flex-shrink-0">
                            <div className="rounded-circle bg-warning p-2" style={{ width: '40px', height: '40px', textAlign: 'center' }}>
                              <i className="fas fa-utensils text-white"></i>
                            </div>
                          </div>
                          <div className="flex-grow-1 ms-3">
                            <h6 className="mb-0">Preparing Your Food</h6>
                            <small className="text-muted">Our chef is preparing your delicious meal</small>
                          </div>
                        </div>
                      )}

                      {/* Timeline Item 4 */}
                      {['shipped', 'out_for_delivery', 'delivered'].includes(lastOrder.order_status) && (
                        <div className="d-flex mb-3">
                          <div className="flex-shrink-0">
                            <div className="rounded-circle bg-info p-2" style={{ width: '40px', height: '40px', textAlign: 'center' }}>
                              <i className="fas fa-shipping-fast text-white"></i>
                            </div>
                          </div>
                          <div className="flex-grow-1 ms-3">
                            <h6 className="mb-0">Out for Delivery</h6>
                            <small className="text-muted">Your order is on the way!</small>
                          </div>
                        </div>
                      )}

                      {/* Timeline Item 5 */}
                      {lastOrder.order_status === 'delivered' && (
                        <div className="d-flex mb-3">
                          <div className="flex-shrink-0">
                            <div className="rounded-circle bg-success p-2" style={{ width: '40px', height: '40px', textAlign: 'center' }}>
                              <i className="fas fa-gift text-white"></i>
                            </div>
                          </div>
                          <div className="flex-grow-1 ms-3">
                            <h6 className="mb-0">Delivered</h6>
                            <small className="text-muted">Enjoy your meal! Thank you for ordering with us.</small>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Cancel Order Button */}
                  {lastOrder.order_status !== 'delivered' && 
                   lastOrder.order_status !== 'cancelled' && (
                    <div className="mt-4">
                      <button
                        className="btn btn-danger"
                        onClick={cancelOrder}
                        disabled={cancelling}
                      >
                        {cancelling ? (
                          <>
                            <span className="spinner-border spinner-border-sm me-2"></span>
                            Cancelling...
                          </>
                        ) : (
                          <>
                            <i className="fas fa-times-circle me-2"></i>
                            Cancel Order
                          </>
                        )}
                      </button>
                      <small className="text-muted ms-3">
                        <i className="fas fa-info-circle me-1"></i>
                        Orders can only be cancelled before they are delivered
                      </small>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* No Order Message */}
          {!lastOrder && !loading && (
            <div className="card shadow">
              <div className="card-body text-center py-5">
                <i className="fas fa-shopping-bag fa-4x text-muted mb-3"></i>
                <h5>No Orders Yet</h5>
                <p className="text-muted">You haven't placed any orders yet.</p>
                <a href="/menu" className="btn btn-primary">
                  <i className="fas fa-utensils me-2"></i>
                  Browse Menu
                </a>
              </div>
            </div>
          )}

          {/* Quick Actions */}
          <div className="row mt-4">
            <div className="col-md-12">
              <div className="card shadow">
                <div className="card-header bg-white">
                  <h5 className="mb-0">
                    <i className="fas fa-bolt me-2 text-warning"></i>
                    Quick Actions
                  </h5>
                </div>
                <div className="card-body">
                  <div className="d-flex gap-3 flex-wrap justify-content-center">
                    <button
                      className="btn btn-outline-primary"
                      onClick={() => navigate("/menu")}
                    >
                      <i className="fas fa-utensils me-2"></i>
                      Order More Food
                    </button>
                    <button
                      className="btn btn-outline-success"
                      onClick={() => navigate("/my-orders")}
                    >
                      <i className="fas fa-receipt me-2"></i>
                      View All Orders
                    </button>
                    <button
                      className="btn btn-outline-info"
                      onClick={() => navigate("/profile")}
                    >
                      <i className="fas fa-user me-2"></i>
                      Update Profile
                    </button>
                    <button
                      className="btn btn-outline-warning"
                      onClick={() => navigate("/chatbot")}
                    >
                      <i className="fas fa-robot me-2"></i>
                      Chat with AI Assistant
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Custom CSS for Dashboard */}
      <style jsx>{`
        .bg-gradient-primary {
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
        }
        
        .timeline {
          position: relative;
        }
        
        .timeline:before {
          content: '';
          position: absolute;
          left: 20px;
          top: 0;
          bottom: 0;
          width: 2px;
          background: #e0e0e0;
        }
        
        .progress-bar {
          transition: width 0.5s ease;
        }
        
        .card {
          transition: transform 0.3s ease, box-shadow 0.3s ease;
        }
        
        .card:hover {
          transform: translateY(-5px);
          box-shadow: 0 10px 30px rgba(0,0,0,0.1);
        }
        
        @keyframes pulse {
          0% { transform: scale(1); }
          50% { transform: scale(1.05); }
          100% { transform: scale(1); }
        }
        
        .bg-warning {
          animation: pulse 2s infinite;
        }
      `}</style>
    </div>
  );
}

export default Dashboard;