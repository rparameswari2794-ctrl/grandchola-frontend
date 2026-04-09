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
      // ✅ Update this line - use API_BASE_URL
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
    // ... rest of your JSX remains exactly the same
    <div className="container mt-5">
      {/* ... all your existing JSX */}
    </div>
  );
}

export default Login;