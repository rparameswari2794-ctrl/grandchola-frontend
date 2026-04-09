import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import axios from "axios";

// Add this line - use environment variable
const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

function Register() {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    first_name: "",
    last_name: "",
    username: "",
    email: "",
    password: "",
    confirm_password: "",
    phone: "",
    address: "",
    agree_terms: false,
  });
  
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [serverError, setServerError] = useState("");

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData({
      ...formData,
      [name]: type === "checkbox" ? checked : value,
    });
    // Clear error when user starts typing
    if (errors[name]) {
      setErrors({ ...errors, [name]: "" });
    }
    if (serverError) setServerError("");
  };

  const validateForm = () => {
    const newErrors = {};

    // First Name validation
    if (!formData.first_name.trim()) {
      newErrors.first_name = "First name is required";
    }

    // Last Name validation
    if (!formData.last_name.trim()) {
      newErrors.last_name = "Last name is required";
    }

    // Username validation
    if (!formData.username.trim()) {
      newErrors.username = "Username is required";
    } else if (formData.username.length < 3) {
      newErrors.username = "Username must be at least 3 characters";
    }

    // Email validation
    if (!formData.email) {
      newErrors.email = "Email is required";
    } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
      newErrors.email = "Email is invalid";
    }

    // Phone validation
    if (!formData.phone) {
      newErrors.phone = "Phone number is required";
    } else if (!/^\d{10}$/.test(formData.phone)) {
      newErrors.phone = "Phone number must be 10 digits";
    }

    // Address validation
    if (!formData.address.trim()) {
      newErrors.address = "Address is required";
    } else if (formData.address.length < 10) {
      newErrors.address = "Please enter your complete address";
    }

    // Password validation
    if (!formData.password) {
      newErrors.password = "Password is required";
    } else if (formData.password.length < 6) {
      newErrors.password = "Password must be at least 6 characters";
    }

    // Confirm Password validation
    if (!formData.confirm_password) {
      newErrors.confirm_password = "Please confirm your password";
    } else if (formData.password !== formData.confirm_password) {
      newErrors.confirm_password = "Passwords do not match";
    }

    // Terms validation
    if (!formData.agree_terms) {
      newErrors.agree_terms = "You must agree to the terms and conditions";
    }

    return newErrors;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const newErrors = validateForm();

    if (Object.keys(newErrors).length === 0) {
      setLoading(true);
      setServerError("");

      try {
        // ✅ Updated to use API_BASE_URL
        const response = await axios.post(`${API_BASE_URL}/api/register/`, {
          username: formData.username,
          email: formData.email,
          password: formData.password,
          confirm_password: formData.confirm_password,
          first_name: formData.first_name,
          last_name: formData.last_name,
          phone: formData.phone,
          address: formData.address,
        });

        if (response.data.success) {
          // Show success message and redirect to login
          alert("Registration successful! Please login with your credentials.");
          navigate("/login");
        }
      } catch (error) {
        if (error.response?.data) {
          // Handle field-specific errors from backend
          if (typeof error.response.data === "object") {
            setErrors(error.response.data);
            if (error.response.data.error) {
              setServerError(error.response.data.error);
            }
          } else {
            setServerError("Registration failed. Please try again.");
          }
        } else {
          setServerError("Network error. Please check your connection.");
        }
      } finally {
        setLoading(false);
      }
    } else {
      setErrors(newErrors);
    }
  };

  return (
    <div className="container mt-4 mb-5">
      <div className="row justify-content-center">
        <div className="col-md-8 col-lg-7">
          <div className="card shadow-lg border-0">
            <div className="card-header bg-primary text-white text-center py-3">
              <h3 className="mb-0">
                <i className="fas fa-user-plus me-2"></i>
                Create Account
              </h3>
              <p className="mb-0 mt-1">Join Grand Chola Restaurant</p>
            </div>

            <div className="card-body p-4">
              {/* Server Error */}
              {serverError && (
                <div className="alert alert-danger alert-dismissible fade show">
                  <i className="fas fa-exclamation-triangle me-2"></i>
                  {serverError}
                  <button
                    type="button"
                    className="btn-close"
                    onClick={() => setServerError("")}
                  ></button>
                </div>
              )}

              <form onSubmit={handleSubmit}>
                <div className="row">
                  {/* First Name */}
                  <div className="col-md-6 mb-3">
                    <label htmlFor="first_name" className="form-label fw-bold">
                      <i className="fas fa-user me-1"></i> First Name *
                    </label>
                    <input
                      type="text"
                      className={`form-control ${
                        errors.first_name ? "is-invalid" : ""
                      }`}
                      id="first_name"
                      name="first_name"
                      value={formData.first_name}
                      onChange={handleChange}
                      placeholder="Enter first name"
                    />
                    {errors.first_name && (
                      <div className="invalid-feedback">{errors.first_name}</div>
                    )}
                  </div>

                  {/* Last Name */}
                  <div className="col-md-6 mb-3">
                    <label htmlFor="last_name" className="form-label fw-bold">
                      <i className="fas fa-user me-1"></i> Last Name *
                    </label>
                    <input
                      type="text"
                      className={`form-control ${
                        errors.last_name ? "is-invalid" : ""
                      }`}
                      id="last_name"
                      name="last_name"
                      value={formData.last_name}
                      onChange={handleChange}
                      placeholder="Enter last name"
                    />
                    {errors.last_name && (
                      <div className="invalid-feedback">{errors.last_name}</div>
                    )}
                  </div>
                </div>

                {/* Username */}
                <div className="mb-3">
                  <label htmlFor="username" className="form-label fw-bold">
                    <i className="fas fa-user-circle me-1"></i> Username *
                  </label>
                  <input
                    type="text"
                    className={`form-control ${
                      errors.username ? "is-invalid" : ""
                    }`}
                    id="username"
                    name="username"
                    value={formData.username}
                    onChange={handleChange}
                    placeholder="Choose a username"
                  />
                  {errors.username && (
                    <div className="invalid-feedback">{errors.username}</div>
                  )}
                  <small className="text-muted">
                    This will be your login username
                  </small>
                </div>

                {/* Email */}
                <div className="mb-3">
                  <label htmlFor="email" className="form-label fw-bold">
                    <i className="fas fa-envelope me-1"></i> Email Address *
                  </label>
                  <input
                    type="email"
                    className={`form-control ${errors.email ? "is-invalid" : ""}`}
                    id="email"
                    name="email"
                    value={formData.email}
                    onChange={handleChange}
                    placeholder="Enter your email"
                  />
                  {errors.email && (
                    <div className="invalid-feedback">{errors.email}</div>
                  )}
                  <small className="text-muted">
                    We'll never share your email with anyone else.
                  </small>
                </div>

                {/* Phone Number */}
                <div className="mb-3">
                  <label htmlFor="phone" className="form-label fw-bold">
                    <i className="fas fa-phone me-1"></i> Phone Number *
                  </label>
                  <input
                    type="tel"
                    className={`form-control ${errors.phone ? "is-invalid" : ""}`}
                    id="phone"
                    name="phone"
                    value={formData.phone}
                    onChange={handleChange}
                    placeholder="Enter 10-digit mobile number"
                    maxLength="10"
                  />
                  {errors.phone && (
                    <div className="invalid-feedback">{errors.phone}</div>
                  )}
                </div>

                {/* Address */}
                <div className="mb-3">
                  <label htmlFor="address" className="form-label fw-bold">
                    <i className="fas fa-map-marker-alt me-1"></i> Address *
                  </label>
                  <textarea
                    className={`form-control ${errors.address ? "is-invalid" : ""}`}
                    id="address"
                    name="address"
                    value={formData.address}
                    onChange={handleChange}
                    rows="2"
                    placeholder="Enter your complete address"
                  ></textarea>
                  {errors.address && (
                    <div className="invalid-feedback">{errors.address}</div>
                  )}
                </div>

                {/* Password */}
                <div className="mb-3">
                  <label htmlFor="password" className="form-label fw-bold">
                    <i className="fas fa-lock me-1"></i> Password *
                  </label>
                  <div className="input-group">
                    <input
                      type={showPassword ? "text" : "password"}
                      className={`form-control ${
                        errors.password ? "is-invalid" : ""
                      }`}
                      id="password"
                      name="password"
                      value={formData.password}
                      onChange={handleChange}
                      placeholder="Create a password"
                    />
                    <button
                      type="button"
                      className="btn btn-outline-secondary"
                      onClick={() => setShowPassword(!showPassword)}
                    >
                      <i className={showPassword ? "fas fa-eye-slash" : "fas fa-eye"}></i>
                    </button>
                  </div>
                  {errors.password && (
                    <div className="invalid-feedback d-block">{errors.password}</div>
                  )}
                  <small className="text-muted">
                    Password must be at least 6 characters long.
                  </small>
                </div>

                {/* Confirm Password */}
                <div className="mb-3">
                  <label htmlFor="confirm_password" className="form-label fw-bold">
                    <i className="fas fa-check-circle me-1"></i> Confirm Password *
                  </label>
                  <div className="input-group">
                    <input
                      type={showConfirmPassword ? "text" : "password"}
                      className={`form-control ${
                        errors.confirm_password ? "is-invalid" : ""
                      }`}
                      id="confirm_password"
                      name="confirm_password"
                      value={formData.confirm_password}
                      onChange={handleChange}
                      placeholder="Confirm your password"
                    />
                    <button
                      type="button"
                      className="btn btn-outline-secondary"
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    >
                      <i className={showConfirmPassword ? "fas fa-eye-slash" : "fas fa-eye"}></i>
                    </button>
                  </div>
                  {errors.confirm_password && (
                    <div className="invalid-feedback d-block">
                      {errors.confirm_password}
                    </div>
                  )}
                </div>

                {/* Terms and Conditions */}
                <div className="mb-3 form-check">
                  <input
                    type="checkbox"
                    className={`form-check-input ${
                      errors.agree_terms ? "is-invalid" : ""
                    }`}
                    id="agree_terms"
                    name="agree_terms"
                    checked={formData.agree_terms}
                    onChange={handleChange}
                  />
                  <label className="form-check-label" htmlFor="agree_terms">
                    I agree to the{" "}
                    <Link to="/terms" className="text-primary">
                      Terms and Conditions
                    </Link>{" "}
                    *
                  </label>
                  {errors.agree_terms && (
                    <div className="invalid-feedback d-block">{errors.agree_terms}</div>
                  )}
                </div>

                {/* Submit Button */}
                <button
                  type="submit"
                  className="btn btn-primary w-100 py-2"
                  disabled={loading}
                >
                  {loading ? (
                    <>
                      <span className="spinner-border spinner-border-sm me-2"></span>
                      Creating Account...
                    </>
                  ) : (
                    <>
                      <i className="fas fa-user-plus me-2"></i>
                      Register Now
                    </>
                  )}
                </button>

                {/* Login Link */}
                <div className="text-center mt-3">
                  <p className="mb-0">
                    Already have an account?{" "}
                    <Link to="/login" className="text-primary fw-bold">
                      Login here
                    </Link>
                  </p>
                </div>
              </form>
            </div>
          </div>

          {/* Security Info */}
          <div className="alert alert-info mt-3">
            <i className="fas fa-shield-alt me-2"></i>
            <strong>Why Register?</strong>
            <ul className="mb-0 mt-2 small">
              <li>✓ Track your order history</li>
              <li>✓ Save your favorite items</li>
              <li>✓ Get exclusive offers and discounts</li>
              <li>✓ Faster checkout process</li>
              <li>✓ Secure account with JWT authentication</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Register;