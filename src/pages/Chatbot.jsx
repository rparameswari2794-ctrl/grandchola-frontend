import React, { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

function Chatbot() {
  const navigate = useNavigate();
  const [messages, setMessages] = useState([]);
  const [inputMessage, setInputMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [sessionId, setSessionId] = useState(null);
  const [isOpen, setIsOpen] = useState(true);
  const [userName, setUserName] = useState("");
  const messagesEndRef = useRef(null);

  useEffect(() => {
    // Check if user is logged in
    const token = localStorage.getItem("access_token");
    if (!token) {
      navigate("/login");
      return;
    }

    let storedSessionId = localStorage.getItem("chat_session_id");
    if (!storedSessionId) {
      storedSessionId = generateSessionId();
      localStorage.setItem("chat_session_id", storedSessionId);
    }
    setSessionId(storedSessionId);

    const userData = localStorage.getItem("user");
    if (userData) {
      const user = JSON.parse(userData);
      setUserName(user.first_name || user.username);
    }

    fetchChatHistory(storedSessionId);

    if (messages.length === 0) {
      const welcomeMessage = {
        id: Date.now(),
        text: `Hello ${userName || "Guest"}! 👋 I'm your AI assistant for Grand Chola Restaurant. I can help you with:\n\n📋 **Menu** - Browse our delicious dishes\n📦 **Orders** - View your orders\n📝 **Feedback** - Share your experience\n❓ **Help** - Get assistance\n\nWhat would you like to know today?`,
        sender: "bot",
        timestamp: new Date(),
      };
      setMessages([welcomeMessage]);
    }
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const generateSessionId = () => {
    return "session_" + Date.now() + "_" + Math.random().toString(36).substr(2, 9);
  };

  // ✅ Fixed: Added authentication header and correct /api/ path
  const fetchChatHistory = async (sessionId) => {
    try {
      const token = localStorage.getItem("access_token");
      if (!token) return;
      
      const response = await axios.get(`${API_BASE_URL}/api/chat/?session_id=${sessionId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      if (response.data && response.data.length > 0) {
        const history = response.data.map((chat) => ({
          id: chat.id,
          text: chat.message,
          sender: "user",
          timestamp: new Date(chat.timestamp),
          response: chat.response,
        }));
        
        const botResponses = response.data.map((chat) => ({
          id: chat.id + "_bot",
          text: chat.response,
          sender: "bot",
          timestamp: new Date(chat.timestamp),
        }));
        
        const allMessages = [...history, ...botResponses].sort(
          (a, b) => a.timestamp - b.timestamp
        );
        
        if (allMessages.length > 0) {
          setMessages(allMessages);
        }
      }
    } catch (error) {
      console.error("Error fetching chat history:", error);
      if (error.response?.status === 401) {
        navigate("/login");
      }
    }
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  // ✅ Fixed: Added authentication header and correct /api/ path
  const sendMessage = async () => {
    const messageToSend = inputMessage.trim();
    if (!messageToSend) return;

    const token = localStorage.getItem("access_token");
    if (!token) {
      navigate("/login");
      return;
    }

    console.log("Sending message to backend:", messageToSend);

    const userMessage = {
      id: Date.now(),
      text: messageToSend,
      sender: "user",
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setInputMessage("");
    setLoading(true);

    try {
      const response = await axios.post(`${API_BASE_URL}/api/chat/`, {
        message: messageToSend,
        session_id: sessionId,
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });

      const botMessage = {
        id: Date.now() + 1,
        text: response.data.response,
        sender: "bot",
        timestamp: new Date(),
      };

      setMessages((prev) => [...prev, botMessage]);
    } catch (error) {
      console.error("Error sending message:", error);
      if (error.response?.status === 401) {
        const errorMessage = {
          id: Date.now() + 1,
          text: "Your session has expired. Please login again.",
          sender: "bot",
          timestamp: new Date(),
        };
        setMessages((prev) => [...prev, errorMessage]);
        setTimeout(() => navigate("/login"), 2000);
      } else {
        const errorMessage = {
          id: Date.now() + 1,
          text: "Sorry, I'm having trouble connecting. Please try again later.",
          sender: "bot",
          timestamp: new Date(),
        };
        setMessages((prev) => [...prev, errorMessage]);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === "Enter" && !loading) {
      sendMessage();
    }
  };

  const quickReplies = [
    { text: "Show Menu", icon: "fa-utensils", command: "menu" },
    { text: "My Orders", icon: "fa-receipt", command: "my orders" },
    { text: "Cancel Order", icon: "fa-times-circle", command: "cancel order" },
    { text: "Give Feedback", icon: "fa-star", command: "give feedback" },
    { text: "Help", icon: "fa-question-circle", command: "help" },
  ];

  const formatTime = (timestamp) => {
    return new Date(timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  };

  const formatMessageText = (text) => {
    let formatted = text
      .replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")
      .replace(/\n/g, "<br/>")
      .replace(/•/g, "•");
    
    return formatted;
  };

  return (
    <div className="container-fluid mt-0 mb-5" style={{ height: "100%" }}>
      <div className="mb-2 mt-2">
        <button className="btn btn-outline-secondary" onClick={() => navigate(-1)}>
          <i className="fas fa-arrow-left me-2"></i>
          Back to Home
        </button>
      </div>
      <div className="row h-100">
        <div className="col-md-3 d-none d-md-block">
          <div className="card shadow-sm h-100">
            <div className="card-header bg-primary text-white">
              <h5 className="mb-0">
                <i className="fas fa-robot me-2"></i>
                AI Assistant
              </h5>
            </div>
            <div className="card-body">
              <div className="text-center mb-4">
                <i className="fas fa-comments fa-3x text-primary mb-2"></i>
                <h6>How can I help you today?</h6>
                <p className="small text-muted">
                  I can help you with menu, orders, and feedback.
                </p>
              </div>
              <hr />
              <div className="mb-3">
                <h6 className="fw-bold">
                  <i className="fas fa-lightbulb text-warning me-2"></i>
                  Quick Tips
                </h6>
                <ul className="small text-muted">
                  <li>Type "menu" to see all categories</li>
                  <li>Type "my orders" to see order history</li>
                  <li>Type "cancel order" to cancel last order</li>
                  <li>Type "give feedback" to rate your order (1-5 stars)</li>
                  <li>Type "rate 5 Amazing food!" to submit rating</li>
                  <li>Type "help" for all commands</li>
                </ul>
              </div>
              <hr />
              <div className="mb-3">
                <h6 className="fw-bold">
                  <i className="fas fa-star me-2 text-warning"></i>
                  Rating Guide
                </h6>
                <div className="small">
                  <div className="d-flex justify-content-between mb-1">
                    <span>⭐ 1 - Poor</span>
                    <span>⭐⭐ 2 - Average</span>
                  </div>
                  <div className="d-flex justify-content-between mb-1">
                    <span>⭐⭐⭐ 3 - Good</span>
                    <span>⭐⭐⭐⭐ 4 - Very Good</span>
                  </div>
                  <div className="d-flex justify-content-between mb-1">
                    <span>⭐⭐⭐⭐⭐ 5 - Excellent</span>
                  </div>
                </div>
              </div>
              <hr />
              <div className="mb-3">
                <h6 className="fw-bold">
                  <i className="fas fa-clock me-2 text-info"></i>
                  Order Status
                </h6>
                <div className="small">
                  <div className="d-flex justify-content-between mb-1">
                    <span>⏳ Pending</span>
                    <span>✅ Confirmed</span>
                  </div>
                  <div className="d-flex justify-content-between mb-1">
                    <span>👨‍🍳 Preparing</span>
                    <span>📦 Packed</span>
                  </div>
                  <div className="d-flex justify-content-between mb-1">
                    <span>🚚 Out for Delivery</span>
                    <span>🎉 Delivered</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="col-md-9">
          <div className="card shadow-sm h-100 d-flex flex-column">
            <div className="card-header bg-primary text-white d-flex justify-content-between align-items-center">
              <div>
                <i className="fas fa-robot me-2"></i>
                <strong>Grand Chola AI Assistant</strong>
                <span className="ms-2 small opacity-75">
                  <i className="fas fa-circle text-success me-1" style={{ fontSize: "8px" }}></i>
                  Online
                </span>
              </div>
              <div>
                <button
                  className="btn btn-sm btn-light"
                  onClick={() => setIsOpen(!isOpen)}
                >
                  <i className={`fas fa-${isOpen ? "minus" : "plus"}`}></i>
                </button>
              </div>
            </div>

            <div className="card-body flex-grow-1 overflow-auto" style={{ maxHeight: "calc(100vh - 300px)" }}>
              {messages.map((message) => (
                <div
                  key={message.id}
                  className={`d-flex mb-3 ${message.sender === "user" ? "justify-content-end" : "justify-content-start"}`}
                >
                  {message.sender === "bot" && (
                    <div className="flex-shrink-0 me-2">
                      <div className="rounded-circle bg-primary d-flex align-items-center justify-content-center" style={{ width: "35px", height: "35px" }}>
                        <i className="fas fa-robot text-white fa-sm"></i>
                      </div>
                    </div>
                  )}
                  <div
                    className={`message-bubble p-3 rounded-3 ${
                      message.sender === "user"
                        ? "bg-primary text-white"
                        : "bg-light border"
                    }`}
                    style={{ maxWidth: "70%" }}
                  >
                    <div
                      dangerouslySetInnerHTML={{ __html: formatMessageText(message.text) }}
                      className={message.sender === "user" ? "text-white" : ""}
                    />
                    <div
                      className={`small mt-1 ${
                        message.sender === "user" ? "text-white-50" : "text-muted"
                      }`}
                    >
                      {formatTime(message.timestamp)}
                    </div>
                  </div>
                  {message.sender === "user" && (
                    <div className="flex-shrink-0 ms-2">
                      <div className="rounded-circle bg-secondary d-flex align-items-center justify-content-center" style={{ width: "35px", height: "35px" }}>
                        <i className="fas fa-user text-white fa-sm"></i>
                      </div>
                    </div>
                  )}
                </div>
              ))}
              {loading && (
                <div className="d-flex justify-content-start mb-3">
                  <div className="flex-shrink-0 me-2">
                    <div className="rounded-circle bg-primary d-flex align-items-center justify-content-center" style={{ width: "35px", height: "35px" }}>
                      <i className="fas fa-robot text-white fa-sm"></i>
                    </div>
                  </div>
                  <div className="bg-light p-3 rounded-3">
                    <div className="typing-indicator">
                      <span></span>
                      <span></span>
                      <span></span>
                    </div>
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            <div className="border-top p-2 bg-light">
              <div className="d-flex flex-wrap gap-2 mb-2">
                {quickReplies.map((reply, index) => (
                  <button
                    key={index}
                    className="btn btn-sm btn-outline-primary"
                    onClick={() => {
                      setInputMessage(reply.command);
                      setTimeout(() => sendMessage(), 100);
                    }}
                  >
                    <i className={`fas ${reply.icon} me-1`}></i>
                    {reply.text}
                  </button>
                ))}
              </div>
            </div>

            <div className="card-footer bg-white border-top">
              <div className="input-group">
                <input
                  type="text"
                  className="form-control"
                  placeholder="Type your message here... "
                  value={inputMessage}
                  onChange={(e) => setInputMessage(e.target.value)}
                  onKeyPress={handleKeyPress}
                  disabled={loading}
                />
                <button
                  className="btn btn-primary"
                  onClick={sendMessage}
                  disabled={loading || !inputMessage.trim()}
                >
                  {loading ? (
                    <span className="spinner-border spinner-border-sm"></span>
                  ) : (
                    <i className="fas fa-paper-plane"></i>
                  )}
                </button>
              </div>
              <div className="text-center mt-2">
                <small className="text-muted">
                  <i className="fas fa-shield-alt me-1"></i>
                  Secure & Encrypted | AI Assistant
                </small>
              </div>
            </div>
          </div>
        </div>
      </div>

      <style>{`
        .message-bubble {
          word-wrap: break-word;
          white-space: pre-wrap;
        }
        
        .typing-indicator {
          display: flex;
          gap: 5px;
          padding: 5px 10px;
        }
        
        .typing-indicator span {
          width: 8px;
          height: 8px;
          background-color: #999;
          border-radius: 50%;
          animation: typing 1.4s infinite ease-in-out;
        }
        
        .typing-indicator span:nth-child(1) {
          animation-delay: 0s;
        }
        
        .typing-indicator span:nth-child(2) {
          animation-delay: 0.2s;
        }
        
        .typing-indicator span:nth-child(3) {
          animation-delay: 0.4s;
        }
        
        @keyframes typing {
          0%, 60%, 100% {
            transform: translateY(0);
            opacity: 0.4;
          }
          30% {
            transform: translateY(-10px);
            opacity: 1;
          }
        }
        
        .overflow-auto::-webkit-scrollbar {
          width: 6px;
        }
        
        .overflow-auto::-webkit-scrollbar-track {
          background: #f1f1f1;
          border-radius: 10px;
        }
        
        .overflow-auto::-webkit-scrollbar-thumb {
          background: #888;
          border-radius: 10px;
        }
        
        .overflow-auto::-webkit-scrollbar-thumb:hover {
          background: #555;
        }
      `}</style>
    </div>
  );
}

export default Chatbot;