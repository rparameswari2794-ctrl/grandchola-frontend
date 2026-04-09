import { useState, useEffect } from "react";
import axios from "axios";
import { Link } from "react-router-dom";

// Use environment variable for API URL
const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

function MyOrders() {
  const [orders, setOrders] = useState([]);
  const [filteredOrders, setFilteredOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [cancelling, setCancelling] = useState(null);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [filterStatus, setFilterStatus] = useState("all");
  const [searchTerm, setSearchTerm] = useState("");
  const [reordering, setReordering] = useState(null);

  const statusOptions = [
    { value: "all", label: "All Orders", icon: "fa-list" },
    { value: "pending", label: "Pending", icon: "fa-clock" },
    { value: "confirmed", label: "Confirmed", icon: "fa-check-circle" },
    { value: "preparing", label: "Preparing", icon: "fa-utensils" },
    { value: "packed", label: "Packed", icon: "fa-shipping-fast" },
    { value: "out_for_delivery", label: "Out for Delivery", icon: "fa-truck" },
    { value: "delivered", label: "Delivered", icon: "fa-check-double" },
    { value: "cancelled", label: "Cancelled", icon: "fa-times-circle" },
  ];

  useEffect(() => {
    fetchOrders();
  }, []);

  useEffect(() => {
    filterAndSearchOrders();
  }, [orders, filterStatus, searchTerm]);

  const fetchOrders = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem("access_token");
      const response = await axios.get(`${API_BASE_URL}/api/orders/`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setOrders(response.data);
      setFilteredOrders(response.data);
    } catch (error) {
      console.error("Error fetching orders:", error);
      if (error.response?.status === 401) {
        alert("Session expired. Please login again.");
      }
    } finally {
      setLoading(false);
    }
  };

  const filterAndSearchOrders = () => {
    let filtered = [...orders];
    if (filterStatus !== "all") {
      filtered = filtered.filter((order) => order.order_status === filterStatus);
    }
    if (searchTerm) {
      filtered = filtered.filter(
        (order) =>
          order.order_id.toLowerCase().includes(searchTerm.toLowerCase()) ||
          order.customer_name.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }
    setFilteredOrders(filtered);
  };

  const cancelOrder = async (orderId) => {
    if (!window.confirm("Are you sure you want to cancel this order?")) return;
    setCancelling(orderId);
    try {
      const token = localStorage.getItem("access_token");
      const response = await axios.post(`${API_BASE_URL}/api/order/${orderId}/cancel/`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (response.data.success) {
        alert(response.data.message);
        fetchOrders();
      }
    } catch (error) {
      alert(error.response?.data?.error || "Failed to cancel order");
    } finally {
      setCancelling(null);
    }
  };

  const reorderItems = async (order) => {
    setReordering(order.order_id);
    try {
      const token = localStorage.getItem("access_token");
      for (const item of order.order_items) {
        await axios.post(`${API_BASE_URL}/api/cart/`, {
          food_id: item.food_item.id,
          quantity: item.quantity,
        }, {
          headers: { Authorization: `Bearer ${token}` }
        });
      }
      alert("Items added to cart successfully!");
      window.location.href = "/cart";
    } catch (error) {
      console.error("Error reordering:", error);
      alert("Failed to add items to cart. Please try again.");
    } finally {
      setReordering(null);
    }
  };

  const getStatusBadge = (status) => {
    const badges = {
      pending: { class: "warning", icon: "fa-clock", text: "Pending" },
      confirmed: { class: "info", icon: "fa-check-circle", text: "Confirmed" },
      preparing: { class: "primary", icon: "fa-utensils", text: "Preparing" },
      packed: { class: "primary", icon: "fa-shipping-fast", text: "Packed" },
      out_for_delivery: { class: "info", icon: "fa-truck", text: "Out for Delivery" },
      delivered: { class: "success", icon: "fa-check-double", text: "Delivered" },
      cancelled: { class: "danger", icon: "fa-times-circle", text: "Cancelled" },
    };
    const badge = badges[status] || { class: "secondary", icon: "fa-question", text: status };
    return (
      <span className={`badge bg-${badge.class} px-3 py-2`}>
        <i className={`fas ${badge.icon} me-1`}></i>
        {badge.text}
      </span>
    );
  };

  const formatDate = (dateString) => {
    const options = { year: "numeric", month: "long", day: "numeric", hour: "2-digit", minute: "2-digit" };
    return new Date(dateString).toLocaleDateString(undefined, options);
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
          <div className="d-flex justify-content-between align-items-center mb-4">
            <div>
              <h2 className="mb-0">
                <i className="fas fa-receipt text-primary me-2"></i>
                My Orders
              </h2>
              <p className="text-muted">Track and manage all your orders</p>
            </div>
            <div className="text-end">
              <span className="badge bg-primary fs-6 px-3 py-2">
                <i className="fas fa-shopping-bag me-1"></i>
                Total Orders: {orders.length}
              </span>
            </div>
          </div>

          <div className="card shadow-sm mb-4">
            <div className="card-body">
              <div className="row g-3">
                <div className="col-md-4">
                  <div className="input-group">
                    <span className="input-group-text bg-white">
                      <i className="fas fa-search text-muted"></i>
                    </span>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="Search by Order ID or Name..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                    />
                  </div>
                </div>
                <div className="col-md-8">
                  <div className="d-flex flex-wrap gap-2">
                    {statusOptions.map((status) => (
                      <button
                        key={status.value}
                        className={`btn ${filterStatus === status.value ? "btn-primary" : "btn-outline-secondary"} btn-sm`}
                        onClick={() => setFilterStatus(status.value)}
                      >
                        <i className={`fas ${status.icon} me-1`}></i>
                        {status.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {filteredOrders.length === 0 ? (
            <div className="card shadow-sm">
              <div className="card-body text-center py-5">
                <i className="fas fa-shopping-bag fa-4x text-muted mb-3"></i>
                <h5>No Orders Found</h5>
                <p className="text-muted">
                  {searchTerm || filterStatus !== "all"
                    ? "No orders match your search criteria."
                    : "You haven't placed any orders yet."}
                </p>
                {!searchTerm && filterStatus === "all" && (
                  <Link to="/menu" className="btn btn-primary">
                    <i className="fas fa-utensils me-2"></i>
                    Browse Menu
                  </Link>
                )}
              </div>
            </div>
          ) : (
            <div className="row">
              {filteredOrders.map((order) => (
                <div className="col-12 mb-4" key={order.id}>
                  <div className="card shadow-sm border-0 rounded-4 overflow-hidden">
                    <div className="card-header bg-white border-bottom py-3">
                      <div className="row align-items-center">
                        <div className="col-md-4">
                          <h6 className="mb-0">
                            <i className="fas fa-hashtag text-muted me-1"></i>
                            Order #{order.order_id}
                          </h6>
                          <small className="text-muted">
                            <i className="far fa-calendar-alt me-1"></i>
                            {formatDate(order.created_at)}
                          </small>
                        </div>
                        <div className="col-md-4 text-center">
                          {getStatusBadge(order.order_status)}
                        </div>
                        <div className="col-md-4 text-md-end">
                          <span className="fw-bold text-primary h5 mb-0">
                            ₹{parseFloat(order.total_amount).toFixed(2)}
                          </span>
                          <br />
                          <small className="text-muted">
                            <i className="fas fa-credit-card me-1"></i>
                            {order.payment_method.toUpperCase()}
                          </small>
                        </div>
                      </div>
                    </div>

                    <div className="card-body p-0">
                      <div className="row g-0">
                        <div className="col-md-8 p-3">
                          <h6 className="fw-bold mb-3">
                            <i className="fas fa-list-ul me-2 text-primary"></i>
                            Order Items
                          </h6>
                          <div className="table-responsive">
                            <table className="table table-sm">
                              <thead className="table-light">
                                <tr>
                                  <th>Item</th>
                                  <th>Quantity</th>
                                  <th>Price</th>
                                  <th>Subtotal</th>
                                </tr>
                              </thead>
                              <tbody>
                                {order.order_items?.map((item, idx) => (
                                  <tr key={idx}>
                                    <td>
                                      <strong>{item.food_item?.name}</strong>
                                      <br />
                                      <small className="text-muted">
                                        <i className="fas fa-user-chef me-1"></i>
                                        {item.food_item?.chef_name}
                                      </small>
                                    </td>
                                    <td>{item.quantity}</td>
                                    <td>₹{parseFloat(item.price).toFixed(2)}</td>
                                    <td>₹{parseFloat(item.subtotal).toFixed(2)}</td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>

                          <div className="mt-3 p-3 bg-light rounded">
                            <h6 className="fw-bold mb-2">
                              <i className="fas fa-map-marker-alt text-danger me-2"></i>
                              Delivery Address
                            </h6>
                            <p className="mb-0">{order.shipping_address}</p>
                            <small className="text-muted">
                              <i className="fas fa-phone me-1"></i>
                              {order.customer_phone}
                            </small>
                          </div>
                        </div>

                        <div className="col-md-4 bg-light p-3">
                          <h6 className="fw-bold mb-3">
                            <i className="fas fa-receipt me-2 text-primary"></i>
                            Order Summary
                          </h6>
                          <div className="d-flex justify-content-between mb-2">
                            <span>Subtotal:</span>
                            <span>₹{parseFloat(order.subtotal).toFixed(2)}</span>
                          </div>
                          <div className="d-flex justify-content-between mb-2">
                            <span>CGST (2.5%):</span>
                            <span>₹{parseFloat(order.cgst).toFixed(2)}</span>
                          </div>
                          <div className="d-flex justify-content-between mb-2">
                            <span>SGST (2.5%):</span>
                            <span>₹{parseFloat(order.sgst).toFixed(2)}</span>
                          </div>
                          <hr />
                          <div className="d-flex justify-content-between mb-2 fw-bold">
                            <span>Total Amount:</span>
                            <span className="text-primary h5 mb-0">
                              ₹{parseFloat(order.total_amount).toFixed(2)}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="card-footer bg-white border-top py-3">
                      <div className="d-flex justify-content-between align-items-center flex-wrap gap-2">
                        <div>
                          <button
                            className="btn btn-sm btn-outline-secondary me-2"
                            onClick={() => setSelectedOrder(selectedOrder === order.id ? null : order.id)}
                          >
                            <i className="fas fa-chevron-down me-1"></i>
                            {selectedOrder === order.id ? "Hide Details" : "View Details"}
                          </button>
                          {order.order_status === "delivered" && (
                            <button
                              className="btn btn-sm btn-outline-primary me-2"
                              onClick={() => reorderItems(order)}
                              disabled={reordering === order.order_id}
                            >
                              {reordering === order.order_id ? (
                                <>
                                  <span className="spinner-border spinner-border-sm me-1"></span>
                                  Adding...
                                </>
                              ) : (
                                <>
                                  <i className="fas fa-redo-alt me-1"></i>
                                  Reorder
                                </>
                              )}
                            </button>
                          )}
                        </div>
                        <div>
                          {order.order_status !== "delivered" && order.order_status !== "cancelled" && (
                            <button
                              className="btn btn-sm btn-danger"
                              onClick={() => cancelOrder(order.order_id)}
                              disabled={cancelling === order.order_id}
                            >
                              {cancelling === order.order_id ? (
                                <>
                                  <span className="spinner-border spinner-border-sm me-1"></span>
                                  Cancelling...
                                </>
                              ) : (
                                <>
                                  <i className="fas fa-times-circle me-1"></i>
                                  Cancel Order
                                </>
                              )}
                            </button>
                          )}
                        </div>
                      </div>

                      {selectedOrder === order.id && (
                        <div className="mt-3 p-3 bg-light rounded">
                          <h6 className="fw-bold mb-2">
                            <i className="fas fa-info-circle me-2 text-primary"></i>
                            Additional Information
                          </h6>
                          <div className="row">
                            <div className="col-md-6">
                              <p className="mb-1"><strong>Customer Name:</strong> {order.customer_name}</p>
                              <p className="mb-1"><strong>Customer Email:</strong> {order.customer_email}</p>
                              <p className="mb-1"><strong>Customer Phone:</strong> {order.customer_phone}</p>
                            </div>
                            <div className="col-md-6">
                              <p className="mb-1"><strong>Order Date:</strong> {formatDate(order.created_at)}</p>
                              <p className="mb-1"><strong>Last Updated:</strong> {formatDate(order.updated_at)}</p>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default MyOrders;