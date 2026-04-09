import { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import axios from "axios";

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

function Profile() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editMode, setEditMode] = useState(false);
  const [toast, setToast] = useState({ show: false, message: "", type: "" });
  const [formData, setFormData] = useState({
    first_name: "",
    last_name: "",
    email: "",
    phone: "",
    address: ""
  });

  useEffect(() => {
    const token = localStorage.getItem("access_token");
    const userData = localStorage.getItem("user");
    
    if (!token || !userData) {
      navigate("/login");
      return;
    }
    
    fetchProfile();
    fetchOrders();
  }, [navigate]);

  const showToast = (message, type = "success") => {
    setToast({ show: true, message, type });
    setTimeout(() => setToast({ show: false, message: "", type: "" }), 3000);
  };

  const fetchProfile = async () => {
    try {
      const token = localStorage.getItem("access_token");
      const response = await axios.get(`${API_BASE_URL}/profile/`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      if (response.data.success) {
        setUser(response.data.user);
        setProfile(response.data.profile);
        setFormData({
          first_name: response.data.user.first_name || "",
          last_name: response.data.user.last_name || "",
          email: response.data.user.email || "",
          phone: response.data.profile.phone || "",
          address: response.data.profile.address || ""
        });
      }
    } catch (error) {
      console.error("Error fetching profile:", error);
      showToast("Failed to load profile", "error");
    }
  };

  const fetchOrders = async () => {
    try {
      const token = localStorage.getItem("access_token");
      const response = await axios.get(`${API_BASE_URL}/orders/`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setOrders(response.data);
    } catch (error) {
      console.error("Error fetching orders:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem("access_token");
      const response = await axios.put(`${API_BASE_URL}/profile/`, formData, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      if (response.data.success) {
        setUser(response.data.user);
        setProfile(response.data.profile);
        setEditMode(false);
        showToast("Profile updated successfully!", "success");
        
        // Update localStorage user data
        const storedUser = JSON.parse(localStorage.getItem("user"));
        storedUser.first_name = response.data.user.first_name;
        storedUser.last_name = response.data.user.last_name;
        storedUser.email = response.data.user.email;
        localStorage.setItem("user", JSON.stringify(storedUser));
      }
    } catch (error) {
      console.error("Error updating profile:", error);
      showToast("Failed to update profile", "error");
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const formatDate = (dateString) => {
    if (!dateString) return "N/A";
    return new Date(dateString).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    });
  };

  const getStatusBadge = (status) => {
    const badges = {
      pending: { class: "warning", text: "Pending" },
      confirmed: { class: "info", text: "Confirmed" },
      preparing: { class: "primary", text: "Preparing" },
      packed: { class: "secondary", text: "Packed" },
      out_for_delivery: { class: "info", text: "Out for Delivery" },
      delivered: { class: "success", text: "Delivered" },
      cancelled: { class: "danger", text: "Cancelled" }
    };
    const badge = badges[status] || { class: "secondary", text: status };
    return <span className={`badge bg-${badge.class}`}>{badge.text}</span>;
  };

  if (loading) {
    return (
      <div className="container mt-5">
        <div className="text-center py-5">
          <div className="spinner-border text-primary" role="status">
            <span className="visually-hidden">Loading...</span>
          </div>
          <p className="mt-3">Loading profile...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="profile-container">
      {/* Toast Notification */}
      {toast.show && (
        <div className={`toast-notification ${toast.type}`}>
          <div className="toast-content">
            <i className={`fas ${toast.type === "success" ? "fa-check-circle" : "fa-exclamation-circle"} me-2`}></i>
            {toast.message}
          </div>
        </div>
      )}

      <div className="container my-5">
        {/* Page Header */}
        <div className="page-header">
          <h1 className="page-title">
            <i className="fas fa-user-circle text-primary me-3"></i>
            My Profile
          </h1>
          <p className="page-subtitle">Manage your account information</p>
        </div>

        <div className="row">
          {/* Profile Info Section */}
          <div className="col-lg-4 mb-4">
            <div className="profile-card">
              <div className="profile-avatar">
                <div className="avatar-circle">
                  {user?.first_name?.charAt(0) || user?.username?.charAt(0) || 'U'}
                </div>
              </div>
              <h3 className="profile-name">{user?.first_name} {user?.last_name}</h3>
              <p className="profile-username">@{user?.username}</p>
              <div className="profile-stats">
                <div className="stat-item">
                  <span className="stat-value">{orders.length}</span>
                  <span className="stat-label">Orders</span>
                </div>
              </div>
              <button 
                className="btn btn-outline-primary w-100 mt-3"
                onClick={() => setEditMode(!editMode)}
              >
                <i className="fas fa-edit me-2"></i>
                {editMode ? "Cancel Edit" : "Edit Profile"}
              </button>
            </div>
          </div>

          {/* Profile Details Section */}
          <div className="col-lg-8">
            <div className="info-card">
              <h4 className="card-title">
                <i className="fas fa-info-circle me-2"></i>
                Account Information
              </h4>
              
              {editMode ? (
                <form onSubmit={handleEditSubmit}>
                  <div className="row">
                    <div className="col-md-6 mb-3">
                      <label className="form-label">First Name</label>
                      <input
                        type="text"
                        name="first_name"
                        className="form-control"
                        value={formData.first_name}
                        onChange={handleChange}
                        required
                      />
                    </div>
                    <div className="col-md-6 mb-3">
                      <label className="form-label">Last Name</label>
                      <input
                        type="text"
                        name="last_name"
                        className="form-control"
                        value={formData.last_name}
                        onChange={handleChange}
                        required
                      />
                    </div>
                    <div className="col-md-12 mb-3">
                      <label className="form-label">Email</label>
                      <input
                        type="email"
                        name="email"
                        className="form-control"
                        value={formData.email}
                        onChange={handleChange}
                        required
                      />
                    </div>
                    <div className="col-md-12 mb-3">
                      <label className="form-label">Phone Number</label>
                      <input
                        type="tel"
                        name="phone"
                        className="form-control"
                        value={formData.phone}
                        onChange={handleChange}
                        placeholder="10-digit mobile number"
                        maxLength="10"
                      />
                    </div>
                    <div className="col-md-12 mb-3">
                      <label className="form-label">Address</label>
                      <textarea
                        name="address"
                        className="form-control"
                        rows="3"
                        value={formData.address}
                        onChange={handleChange}
                        placeholder="Enter your complete address"
                      ></textarea>
                    </div>
                    <div className="col-12">
                      <button type="submit" className="btn btn-primary">
                        <i className="fas fa-save me-2"></i>
                        Save Changes
                      </button>
                    </div>
                  </div>
                </form>
              ) : (
                <div className="info-content">
                  <div className="info-row">
                    <span className="info-label">Username:</span>
                    <span className="info-value">{user?.username}</span>
                  </div>
                  <div className="info-row">
                    <span className="info-label">Full Name:</span>
                    <span className="info-value">{user?.first_name} {user?.last_name}</span>
                  </div>
                  <div className="info-row">
                    <span className="info-label">Email:</span>
                    <span className="info-value">{user?.email}</span>
                  </div>
                  <div className="info-row">
                    <span className="info-label">Phone:</span>
                    <span className="info-value">{profile?.phone || "Not provided"}</span>
                  </div>
                  <div className="info-row">
                    <span className="info-label">Address:</span>
                    <span className="info-value">{profile?.address || "Not provided"}</span>
                  </div>
                  <div className="info-row">
                    <span className="info-label">Member Since:</span>
                    <span className="info-value">{formatDate(user?.date_joined)}</span>
                  </div>
                </div>
              )}
            </div>

            {/* Recent Orders Section */}
            <div className="orders-card mt-4">
              <h4 className="card-title">
                <i className="fas fa-receipt me-2"></i>
                Recent Orders
              </h4>
              
              {orders.length === 0 ? (
                <div className="text-center py-4">
                  <i className="fas fa-shopping-bag fa-3x text-muted mb-3"></i>
                  <p>No orders yet</p>
                  <Link to="/menu" className="btn btn-primary btn-sm">
                    Browse Menu
                  </Link>
                </div>
              ) : (
                <div className="table-responsive">
                  <table className="table table-hover">
                    <thead>
                      <tr>
                        <th>Order ID</th>
                        <th>Date</th>
                        <th>Total</th>
                        <th>Status</th>
                        <th>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {orders.slice(0, 5).map((order) => (
                        <tr key={order.id}>
                          <td>#{order.order_id}</td>
                          <td>{formatDate(order.created_at)}</td>
                          <td>₹{parseFloat(order.total_amount).toFixed(2)}</td>
                          <td>{getStatusBadge(order.order_status)}</td>
                          <td>
                            <Link to="/my-orders" className="btn btn-sm btn-outline-primary">
                              View
                            </Link>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
              
              {orders.length > 0 && (
                <div className="text-center mt-3">
                  <Link to="/my-orders" className="btn btn-link">
                    View All Orders <i className="fas fa-arrow-right ms-1"></i>
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <style>{`
        .profile-container {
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
        
        .profile-card {
          background: white;
          border-radius: 16px;
          padding: 30px;
          text-align: center;
          box-shadow: 0 2px 12px rgba(0,0,0,0.08);
        }
        
        .profile-avatar {
          margin-bottom: 20px;
        }
        
        .avatar-circle {
          width: 100px;
          height: 100px;
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          margin: 0 auto;
          color: white;
          font-size: 48px;
          font-weight: bold;
        }
        
        .profile-name {
          font-size: 22px;
          font-weight: 600;
          color: #333;
          margin-bottom: 5px;
        }
        
        .profile-username {
          color: #666;
          margin-bottom: 20px;
        }
        
        .profile-stats {
          display: flex;
          justify-content: center;
          gap: 30px;
          padding: 15px 0;
          border-top: 1px solid #e0e0e0;
          border-bottom: 1px solid #e0e0e0;
        }
        
        .stat-item {
          text-align: center;
        }
        
        .stat-value {
          display: block;
          font-size: 24px;
          font-weight: 700;
          color: #dc3545;
        }
        
        .stat-label {
          font-size: 12px;
          color: #666;
        }
        
        .info-card, .orders-card {
          background: white;
          border-radius: 16px;
          padding: 25px;
          box-shadow: 0 2px 12px rgba(0,0,0,0.08);
        }
        
        .card-title {
          font-size: 18px;
          font-weight: 600;
          color: #333;
          margin-bottom: 20px;
          padding-bottom: 10px;
          border-bottom: 2px solid #f0f0f0;
        }
        
        .info-content {
          display: flex;
          flex-direction: column;
          gap: 15px;
        }
        
        .info-row {
          display: flex;
          padding: 8px 0;
          border-bottom: 1px solid #f5f5f5;
        }
        
        .info-label {
          width: 130px;
          font-weight: 600;
          color: #555;
        }
        
        .info-value {
          flex: 1;
          color: #333;
        }
        
        .table {
          margin-bottom: 0;
        }
        
        .table th {
          font-weight: 600;
          color: #555;
          border-bottom: 2px solid #e0e0e0;
        }
        
        .badge {
          padding: 5px 10px;
          border-radius: 20px;
          font-size: 12px;
        }
        
        .bg-warning { background-color: #ffc107; color: #333; }
        .bg-info { background-color: #17a2b8; color: white; }
        .bg-primary { background-color: #007bff; color: white; }
        .bg-secondary { background-color: #6c757d; color: white; }
        .bg-success { background-color: #28a745; color: white; }
        .bg-danger { background-color: #dc3545; color: white; }
        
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
          .info-row {
            flex-direction: column;
          }
          
          .info-label {
            width: 100%;
            margin-bottom: 5px;
          }
          
          .page-title {
            font-size: 1.5rem;
          }
        }
      `}</style>
    </div>
  );
}

export default Profile;