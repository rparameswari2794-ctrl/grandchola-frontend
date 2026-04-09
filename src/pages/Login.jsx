import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import axios from "axios";

// Add this line - use environment variable
const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

function Login({ setIsLoggedIn }) {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    username: "",
    password: "",
    remember_me: false,
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [remainingAttempts, setRemainingAttempts] = useState(5);
  const [isLocked, setIsLocked] = useState(false);
  const [lockTimeRemaining, setLockTimeRemaining] = useState(0);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData({
      ...formData,
      [name]: type === "checkbox" ? checked : value,
    });
    setError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      // ✅ Correct API call
      const response = await axios.post(
        `${API_BASE_URL}/api/login/`,
        {
          username: formData.username,
          password: formData.password,
          remember_me: formData.remember_me,
        }
      );

      if (response.data.success) {
        // Store tokens and user data
        localStorage.setItem("access_token", response.data.access);
        localStorage.setItem("refresh_token", response.data.refresh);
        localStorage.setItem("session_id", response.data.session_id);
        localStorage.setItem("user", JSON.stringify(response.data.user));
        localStorage.setItem("username", response.data.user.username);

        // Update App component state
        if (setIsLoggedIn) {
          setIsLoggedIn(true);
        }

        // Redirect to home page
        navigate("/");
      }
    } catch (error) {
      if (error.response?.status === 423) {
        // Account locked
        setIsLocked(true);
        setError(error.response.data.error);
        setRemainingAttempts(0);

        // Start countdown timer
        const lockUntil = new Date(error.response.data.locked_until);
        const now = new Date();
        const remaining = Math.floor((lockUntil - now) / 1000);
        setLockTimeRemaining(remaining);

        const timer = setInterval(() => {
          setLockTimeRemaining((prev) => {
            if (prev <= 1) {
              clearInterval(timer);
              setIsLocked(false);
              setRemainingAttempts(5);
              return 0;
            }
            return prev - 1;
          });
        }, 1000);
      } else if (error.response?.data) {
        setError(error.response.data.error);
        if (error.response.data.remaining_attempts !== undefined) {
          setRemainingAttempts(error.response.data.remaining_attempts);
        }
      } else {
        setError("Network error. Please check your connection.");
      }
    } finally {
      setLoading(false);
    }
  };

  const formatLockTime = (seconds) => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    if (minutes > 0) {
      return `${minutes} minute${minutes > 1 ? "s" : ""} ${remainingSeconds} second${remainingSeconds > 1 ? "s" : ""}`;
    }
    return `${remainingSeconds} second${remainingSeconds > 1 ? "s" : ""}`;
  };

  return (
    <div className="container mt-5">
      <div className="row justify-content-center">
        <div className="col-md-5">
          <div className="card shadow-lg border-0">
            <div className="card-header bg-primary text-white text-center py-3">
              <h3 className="mb-0">
                <i className="fas fa-shield-alt me-2"></i>
                Smart Login System
              </h3>
              <p className="mb-0 mt-1">Secure access to your account</p>
            </div>

            <div className="card-body p-4">
              {/* Error Messages */}
              {error && (
                <div className="alert alert-danger alert-dismissible fade show">
                  <i className="fas fa-exclamation-triangle me-2"></i>
                  {error}
                  {remainingAttempts > 0 && remainingAttempts < 5 && (
                    <div className="mt-2 small">
                      <strong>Remaining attempts:</strong> {remainingAttempts}
                    </div>
                  )}
                  <button
                    type="button"
                    className="btn-close"
                    onClick={() => setError("")}
                  ></button>
                </div>
              )}

              {/* Account Locked Warning */}
              {isLocked && lockTimeRemaining > 0 && (
                <div className="alert alert-warning">
                  <i className="fas fa-lock me-2"></i>
                  <strong>Account Temporarily Locked</strong>
                  <div className="mt-2">
                    Please try again in {formatLockTime(lockTimeRemaining)}
                  </div>
                </div>
              )}

              {/* Login Attempts Warning */}
              {remainingAttempts > 0 && remainingAttempts <= 2 && !isLocked && (
                <div className="alert alert-warning">
                  <i className="fas fa-exclamation-circle me-2"></i>
                  <strong>Warning:</strong> Only {remainingAttempts} login
                  attempt{remainingAttempts > 1 ? "s" : ""} remaining!
                </div>
              )}

              <form onSubmit={handleSubmit}>
                {/* Username Field */}
                <div className="mb-3">
                  <label htmlFor="username" className="form-label fw-bold">
                    <i className="fas fa-user me-1"></i> Username
                  </label>
                  <div className="input-group">
                    <span className="input-group-text">
                      <i className="fas fa-user"></i>
                    </span>
                    <input
                      type="text"
                      className="form-control"
                      id="username"
                      name="username"
                      value={formData.username}
                      onChange={handleChange}
                      placeholder="Enter your username"
                      required
                      autoFocus
                      disabled={isLocked}
                    />
                  </div>
                </div>

                {/* Password Field */}
                <div className="mb-3">
                  <label htmlFor="password" className="form-label fw-bold">
                    <i className="fas fa-lock me-1"></i> Password
                  </label>
                  <div className="input-group">
                    <span className="input-group-text">
                      <i className="fas fa-key"></i>
                    </span>
                    <input
                      type={showPassword ? "text" : "password"}
                      className="form-control"
                      id="password"
                      name="password"
                      value={formData.password}
                      onChange={handleChange}
                      placeholder="Enter your password"
                      required
                      disabled={isLocked}
                    />
                    <button
                      type="button"
                      className="btn btn-outline-secondary"
                      onClick={() => setShowPassword(!showPassword)}
                      disabled={isLocked}
                    >
                      <i
                        className={showPassword ? "fas fa-eye-slash" : "fas fa-eye"}
                      ></i>
                    </button>
                  </div>
                </div>

                {/* Remember Me Checkbox */}
                <div className="mb-3 form-check">
                  <input
                    type="checkbox"
                    className="form-check-input"
                    id="remember_me"
                    name="remember_me"
                    checked={formData.remember_me}
                    onChange={handleChange}
                    disabled={isLocked}
                  />
                  <label className="form-check-label" htmlFor="remember_me">
                    <i className="fas fa-clock me-1"></i>
                    Remember me (Stay logged in for 7 days)
                  </label>
                </div>

                {/* Submit Button */}
                <button
                  type="submit"
                  className="btn btn-primary w-100 py-2"
                  disabled={loading || isLocked}
                >
                  {loading ? (
                    <>
                      <span className="spinner-border spinner-border-sm me-2"></span>
                      Authenticating...
                    </>
                  ) : (
                    <>
                      <i className="fas fa-sign-in-alt me-2"></i>
                      Secure Login
                    </>
                  )}
                </button>

                {/* Register Link */}
                <div className="text-center mt-3">
                  <p className="mb-0">
                    Don't have an account?{" "}
                    <Link to="/register" className="text-primary fw-bold">
                      Register here
                    </Link>
                  </p>
                </div>
              </form>
            </div>
          </div>

          {/* Security Features Info */}
          <div className="alert alert-info mt-3">
            <i className="fas fa-shield-alt me-2"></i>
            <strong>Security Features:</strong>
            <ul className="mb-0 mt-2 small">
              <li>✓ Max 5 login attempts per 15 minutes</li>
              <li>✓ Account temporarily locked after too many failures</li>
              <li>✓ Session tracking with IP and device info</li>
              <li>✓ Remember me option (7 days session)</li>
              <li>✓ Secure JWT tokens with expiry</li>
              <li>✓ Login attempt logging for security audit</li>
            </ul>
          </div>

          {/* Recent Login Info */}
          <div className="text-center">
            <small className="text-muted">
              <i className="fas fa-laptop-code me-1"></i>
              Secure connection | Protected by JWT Authentication
            </small>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Login;