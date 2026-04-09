import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import axios from "axios";

// Add this line - use environment variable
const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

function Register() {
  // ... rest of your code remains the same

  const handleSubmit = async (e) => {
    e.preventDefault();
    const newErrors = validateForm();

    if (Object.keys(newErrors).length === 0) {
      setLoading(true);
      setServerError("");

      try {
        // ✅ Update this line - use API_BASE_URL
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
          alert("Registration successful! Please login with your credentials.");
          navigate("/login");
        }
      } catch (error) {
        // ... error handling remains the same
      } finally {
        setLoading(false);
      }
    } else {
      setErrors(newErrors);
    }
  };

  // ... rest of your component
}

export default Register;