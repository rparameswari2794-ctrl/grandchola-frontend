import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../services/api"; // Import the api file

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

function Home() {
  const navigate = useNavigate();
  const [currentSlide, setCurrentSlide] = useState(0);
  const [specialDishes, setSpecialDishes] = useState([]);
  const [sliders, setSliders] = useState([]);
  const [testimonials, setTestimonials] = useState([]);
  const [loading, setLoading] = useState(true);
  const [imageErrors, setImageErrors] = useState({});
  const [isLoggedIn, setIsLoggedIn] = useState(false);

  // Default fallback data in case API fails
  const defaultSliders = [
    {
      id: 1,
      title: "Welcome to Grand Chola",
      subtitle: "Experience the finest authentic cuisine",
      image: "https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=1200&h=500&fit=crop",
      button_text: "Explore Menu",
      button_link: "/menu",
    },
    {
      id: 2,
      title: "Delicious Italian Dishes",
      subtitle: "Made with love by our expert chefs",
      image: "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=1200&h=500&fit=crop",
      button_text: "Order Now",
      button_link: "/menu",
    },
    {
      id: 3,
      title: "Special Offers Available",
      subtitle: "Get 20% off on your first order",
      image: "https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=1200&h=500&fit=crop",
      button_text: "View Offers",
      button_link: "/menu",
    },
  ];

  const defaultSpecialDishes = [
    {
      id: 1,
      name: "Margherita Pizza",
      description: "Classic Italian pizza made with tomato sauce, fresh mozzarella, and basil leaves.",
      price: 399,
      rating: 5,
      chef_name: "Paul Menon",
      image: "https://images.unsplash.com/photo-1604382355076-af4b0eb60143?w=400&h=300&fit=crop",
      is_special: true
    },
    {
      id: 2,
      name: "Truffle Risotto",
      description: "Creamy Arborio rice cooked with wild mushrooms and white truffle oil.",
      price: 599,
      rating: 5,
      chef_name: "Marco Rossi",
      image: "https://images.unsplash.com/photo-1476124369491-e7addf5db371?w=400&h=300&fit=crop",
      is_special: true
    },
    {
      id: 3,
      name: "Butter Chicken",
      description: "Tender chicken pieces in a rich, creamy tomato gravy with aromatic Indian spices.",
      price: 449,
      rating: 5,
      chef_name: "Vikram Khanna",
      image: "https://images.unsplash.com/photo-1603894584373-5ac82b2ae398?w=400&h=300&fit=crop",
      is_special: true
    },
    {
      id: 4,
      name: "Sushi Platter",
      description: "Fresh salmon, tuna, and shrimp rolls served with wasabi and ginger.",
      price: 899,
      rating: 4.5,
      chef_name: "Kenji Tanaka",
      image: "https://images.unsplash.com/photo-1579871494447-9811cf80d66c?w=400&h=300&fit=crop",
      is_special: true
    }
  ];

  const defaultTestimonials = [
    {
      id: 1,
      name: "Rahul Sharma",
      location: "Mumbai",
      rating: 5,
      comment: "Absolutely amazing food! The butter chicken is the best I've ever had.",
      image_url: "https://randomuser.me/api/portraits/men/1.jpg",
      date: "2024-01-15",
    },
    {
      id: 2,
      name: "Priya Patel",
      location: "Delhi",
      rating: 5,
      comment: "The biryani is outstanding! Perfectly cooked and full of flavor.",
      image_url: "https://randomuser.me/api/portraits/women/2.jpg",
      date: "2024-01-20",
    },
    {
      id: 3,
      name: "Amit Kumar",
      location: "Bangalore",
      rating: 4,
      comment: "Great pizza! Fresh ingredients and perfect crust.",
      image_url: "https://randomuser.me/api/portraits/men/3.jpg",
      date: "2024-01-25",
    },
    {
      id: 4,
      name: "Neha Singh",
      location: "Pune",
      rating: 5,
      comment: "Best restaurant in town! The chocolate lava cake is to die for!",
      image_url: "https://randomuser.me/api/portraits/women/4.jpg",
      date: "2024-01-28",
    },
  ];

  // Check login status
  useEffect(() => {
    const token = localStorage.getItem("access_token");
    const user = localStorage.getItem("user");
    setIsLoggedIn(!!(token && user));
  }, []);

  useEffect(() => {
    fetchSliders();
    fetchSpecialDishes();
    fetchTestimonials();
  }, []);

  // Auto slide effect
  useEffect(() => {
    if (sliders.length > 0) {
      const interval = setInterval(() => {
        setCurrentSlide((prev) => (prev + 1) % sliders.length);
      }, 5000);
      return () => clearInterval(interval);
    }
  }, [sliders.length]);

  const fetchSliders = async () => {
    try {
      // Use publicApi for public endpoints
      const response = await api.public.get('/sliders/');
      console.log("Sliders response:", response.data);
      
      if (response.data && response.data.sliders && response.data.sliders.length > 0) {
        setSliders(response.data.sliders);
      } else {
        setSliders(defaultSliders);
      }
    } catch (error) {
      console.error("Error fetching sliders:", error);
      setSliders(defaultSliders);
    }
  };

  const fetchSpecialDishes = async () => {
    try {
      // Use publicApi for public endpoints
      const response = await api.public.get('/special-dishes/');
      console.log("Special Dishes API Response:", response.data);
      
      if (response.data && response.data.special_dishes && response.data.special_dishes.length > 0) {
        setSpecialDishes(response.data.special_dishes);
      } else {
        console.log("No special dishes found in API, using defaults");
        setSpecialDishes(defaultSpecialDishes);
      }
    } catch (error) {
      console.error("Error fetching special dishes:", error);
      setSpecialDishes(defaultSpecialDishes);
    }
  };

  const fetchTestimonials = async () => {
    try {
      // Use publicApi for public endpoints
      const response = await api.public.get('/testimonials/');
      console.log("Testimonials response:", response.data);
      
      if (response.data && response.data.testimonials && response.data.testimonials.length > 0) {
        setTestimonials(response.data.testimonials);
      } else {
        setTestimonials(defaultTestimonials);
      }
    } catch (error) {
      console.error("Error fetching testimonials:", error);
      setTestimonials(defaultTestimonials);
    } finally {
      setLoading(false);
    }
  };

  const nextSlide = () => {
    setCurrentSlide((prev) => (prev + 1) % sliders.length);
  };

  const prevSlide = () => {
    setCurrentSlide((prev) => (prev - 1 + sliders.length) % sliders.length);
  };

  const goToSlide = (index) => {
    setCurrentSlide(index);
  };

  const handleChatClick = () => {
    if (isLoggedIn) {
      navigate("/chatbot");
    } else {
      navigate("/login");
    }
  };

  const renderStars = (rating) => {
    const fullStars = Math.floor(rating);
    const hasHalfStar = rating % 1 >= 0.5;
    return (
      <div className="text-warning">
        {[...Array(fullStars)].map((_, i) => (
          <i key={i} className="fas fa-star me-1"></i>
        ))}
        {hasHalfStar && <i className="fas fa-star-half-alt me-1"></i>}
        {[...Array(5 - fullStars - (hasHalfStar ? 1 : 0))].map((_, i) => (
          <i key={i} className="far fa-star me-1"></i>
        ))}
      </div>
    );
  };

  const getImageUrl = (item) => {
  if (imageErrors[item.id]) {
    return "https://via.placeholder.com/400x300?text=Image+Not+Found";
  }
  
  const imagePath = item.image || item.image_url || item.image_path;
  
  if (!imagePath) {
    return "https://via.placeholder.com/400x300?text=No+Image+Available";
  }
  
  // If it's already an absolute URL, return as is
  if (imagePath.startsWith('http://') || imagePath.startsWith('https://')) {
    // Replace localhost with production URL if needed
    return imagePath.replace('http://localhost:8000', 'https://eswari0207.pythonanywhere.com');
  }
  
  // For images, use the root domain (remove /api from VITE_API_URL if present)
  let mediaBaseUrl = import.meta.env.VITE_API_URL || 'http://localhost:8000';
  mediaBaseUrl = mediaBaseUrl.replace('/api', ''); // Remove /api for images
  
  if (imagePath.startsWith('/media/')) {
    return `${mediaBaseUrl}${imagePath}`;
  }
  
  if (imagePath.startsWith('/')) {
    return `${mediaBaseUrl}${imagePath}`;
  }
  
  return `${mediaBaseUrl}/media/${imagePath}`;
};

  const getTestimonialImageUrl = (testimonial) => {
  if (imageErrors[`testimonial_${testimonial.id}`]) {
    return "https://randomuser.me/api/portraits/men/default.jpg";
  }
  
  // For images, use the root domain (without /api)
  const mediaBaseUrl = 'https://eswari0207.pythonanywhere.com';
  
  if (testimonial.image) {
    if (testimonial.image.startsWith('http')) {
      return testimonial.image;
    }
    if (testimonial.image.startsWith('/media/')) {
      return `${mediaBaseUrl}${testimonial.image}`;
    }
    return `${mediaBaseUrl}/media/${testimonial.image}`;
  }
  if (testimonial.image_url) {
    return testimonial.image_url;
  }
  const defaultImages = {
    "Rahul Sharma": "https://randomuser.me/api/portraits/men/1.jpg",
    "Priya Patel": "https://randomuser.me/api/portraits/women/2.jpg",
    "Amit Kumar": "https://randomuser.me/api/portraits/men/3.jpg",
    "Neha Singh": "https://randomuser.me/api/portraits/women/4.jpg",
  };
  return defaultImages[testimonial.name] || "https://randomuser.me/api/portraits/men/1.jpg";
};

  const handleTestimonialImageError = (id) => {
    setImageErrors(prev => ({ ...prev, [`testimonial_${id}`]: true }));
  };

  const handleImageError = (id) => {
    setImageErrors(prev => ({ ...prev, [id]: true }));
  };

  return (
    <div>
      {/* Hero Slider Section */}
      <div id="heroSlider" className="carousel slide position-relative" data-bs-ride="carousel">
        <div className="carousel-inner">
          {sliders.map((slide, index) => (
            <div
              key={slide.id}
              className={`carousel-item ${index === currentSlide ? "active" : ""}`}
              style={{ height: "600px" }}
            >
              <img
                src={getImageUrl(slide)}
                className="d-block w-100"
                alt={slide.title}
                style={{ height: "100%", objectFit: "cover" }}
                onError={() => handleImageError(slide.id)}
              />
              <div className="carousel-caption d-flex flex-column justify-content-center align-items-center h-100 bg-dark bg-opacity-50">
                <h1 className="display-3 fw-bold mb-3">{slide.title}</h1>
                <p className="lead fs-4 mb-4">{slide.subtitle}</p>
                <Link to={slide.button_link || "/menu"} className="btn btn-danger btn-lg px-5">
                  {slide.button_text || "Explore Now"}
                </Link>
              </div>
            </div>
          ))}
        </div>

        {sliders.length > 1 && (
          <>
            <button className="carousel-control-prev" type="button" onClick={prevSlide}>
              <span className="carousel-control-prev-icon" aria-hidden="true"></span>
              <span className="visually-hidden">Previous</span>
            </button>
            <button className="carousel-control-next" type="button" onClick={nextSlide}>
              <span className="carousel-control-next-icon" aria-hidden="true"></span>
              <span className="visually-hidden">Next</span>
            </button>
            <div className="carousel-indicators">
              {sliders.map((_, index) => (
                <button
                  key={index}
                  type="button"
                  className={index === currentSlide ? "active" : ""}
                  onClick={() => goToSlide(index)}
                ></button>
              ))}
            </div>
          </>
        )}
      </div>

      {/* Special Dishes Section */}
      <div className="container my-5">
        <div className="text-center mb-5">
          <h2 className="display-4 fw-bold">
            <i className="fas fa-star text-warning me-2"></i>
            Our Special Dishes
          </h2>
          <p className="lead text-muted">Chef's special recipes crafted with love and expertise</p>
          <div className="divider mx-auto" style={{ width: "80px", height: "3px", background: "#dc3545" }}></div>
        </div>

        {loading ? (
          <div className="text-center py-5">
            <div className="spinner-border text-danger" role="status">
              <span className="visually-hidden">Loading...</span>
            </div>
          </div>
        ) : specialDishes.length === 0 ? (
          <div className="text-center py-5">
            <i className="fas fa-utensils fa-4x text-muted mb-3"></i>
            <h5>No special dishes added yet</h5>
            <p className="text-muted">Check back soon for our chef's special creations!</p>
          </div>
        ) : (
          <div className="row g-4">
            {specialDishes.slice(0, 4).map((dish) => (
              <div className="col-md-6 col-lg-3" key={dish.id}>
                <div className="card h-100 shadow-sm border-0 rounded-4 overflow-hidden position-relative">
                  <div className="chef-special-badge">
                    <i className="fas fa-crown me-1"></i>
                    Chef's Special
                  </div>
                  
                  <div className="dish-image-container">
                    <img
                      src={getImageUrl(dish)}
                      className="dish-image"
                      alt={dish.name}
                      onError={() => handleImageError(dish.id)}
                    />
                  </div>
                  
                  <div className="card-body">
                    <h5 className="card-title fw-bold">{dish.name}</h5>
                    <p className="card-text text-muted small">
                      {dish.description?.substring(0, 80)}
                      {dish.description?.length > 80 && "..."}
                    </p>
                    {renderStars(dish.rating || 4.5)}
                    <div className="d-flex justify-content-between align-items-center mt-3">
                      <div>
                        <span className="text-muted small">by</span>
                        <span className="ms-1 small fw-bold">
                          <i className="fas fa-user-chef me-1"></i>
                          {dish.chef_name || "Chef Special"}
                        </span>
                      </div>
                      <span className="h4 text-danger fw-bold mb-0">₹{dish.price}</span>
                    </div>
                  </div>
                  <div className="card-footer bg-white border-0 pb-3">
                    <Link to="/menu" className="btn btn-danger w-100 rounded-pill">
                      <i className="fas fa-shopping-cart me-2"></i>
                      Order Now
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="text-center mt-5">
          <Link to="/menu" className="btn btn-outline-danger btn-lg px-5 rounded-pill">
            View Full Menu
            <i className="fas fa-arrow-right ms-2"></i>
          </Link>
        </div>
      </div>

      {/* Features Section */}
      <div className="bg-light py-5">
        <div className="container">
          <div className="row text-center g-4">
            <div className="col-md-3">
              <div className="feature-icon bg-danger bg-gradient text-white rounded-circle d-inline-flex p-3 mb-3">
                <i className="fas fa-truck fa-2x"></i>
              </div>
              <h5>Fast Delivery</h5>
              <p className="text-muted">Free delivery on orders above ₹500</p>
            </div>
            <div className="col-md-3">
              <div className="feature-icon bg-danger bg-gradient text-white rounded-circle d-inline-flex p-3 mb-3">
                <i className="fas fa-utensils fa-2x"></i>
              </div>
              <h5>Quality Food</h5>
              <p className="text-muted">Prepared with fresh ingredients</p>
            </div>
            <div className="col-md-3">
              <div className="feature-icon bg-danger bg-gradient text-white rounded-circle d-inline-flex p-3 mb-3">
                <i className="fas fa-shield-alt fa-2x"></i>
              </div>
              <h5>Safe Packaging</h5>
              <p className="text-muted">Hygienic and eco-friendly packaging</p>
            </div>
            <div className="col-md-3">
              <div className="feature-icon bg-danger bg-gradient text-white rounded-circle d-inline-flex p-3 mb-3">
                <i className="fas fa-headset fa-2x"></i>
              </div>
              <h5>24/7 Support</h5>
              <p className="text-muted">Customer service always available</p>
            </div>
          </div>
        </div>
      </div>

      {/* Customer Testimonials Section */}
      <div className="container my-5">
        <div className="text-center mb-5">
          <h2 className="display-4 fw-bold">What Our Customers Say</h2>
          <p className="lead text-muted">Read reviews from our happy customers</p>
          <div className="divider mx-auto" style={{ width: "60px", height: "3px", background: "#dc3545" }}></div>
        </div>

        <div className="row g-4">
          {testimonials.slice(0, 4).map((testimonial) => (
            <div className="col-md-6 col-lg-3" key={testimonial.id}>
              <div className="card h-100 shadow-sm border-0 rounded-4">
                <div className="card-body p-4">
                  <div className="d-flex align-items-center mb-3">
                    <img
                      src={getTestimonialImageUrl(testimonial)}
                      alt={testimonial.name}
                      className="rounded-circle me-3"
                      style={{ width: "60px", height: "60px", objectFit: "cover" }}
                      onError={() => handleTestimonialImageError(testimonial.id)}
                    />
                    <div>
                      <h6 className="mb-0 fw-bold">{testimonial.name}</h6>
                      <small className="text-muted">
                        <i className="fas fa-map-marker-alt me-1"></i>
                        {testimonial.location}
                      </small>
                    </div>
                  </div>
                  {renderStars(testimonial.rating)}
                  <p className="mt-3 mb-0 text-muted">
                    <i className="fas fa-quote-left me-2 text-danger opacity-50"></i>
                    {testimonial.comment}
                  </p>
                  <small className="text-muted d-block mt-3">
                    <i className="far fa-calendar-alt me-1"></i>
                    {testimonial.date 
                      ? new Date(testimonial.date).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })
                      : 'Recent'}
                  </small>
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="text-center mt-5 p-4 bg-light rounded-4">
          <h3 className="mb-3">Rated 4.8/5 by 1000+ Customers</h3>
          <div className="text-warning mb-2">
            <i className="fas fa-star fa-2x"></i>
            <i className="fas fa-star fa-2x mx-1"></i>
            <i className="fas fa-star fa-2x"></i>
            <i className="fas fa-star fa-2x mx-1"></i>
            <i className="fas fa-star-half-alt fa-2x"></i>
          </div>
          <p className="text-muted">Join thousands of satisfied customers who love our food</p>
          <Link to="/menu" className="btn btn-danger rounded-pill px-4">
            Order Now
            <i className="fas fa-arrow-right ms-2"></i>
          </Link>
        </div>
      </div>

      {/* WhatsApp Style Chat Icon */}
      <div className="chat-float-icon" onClick={handleChatClick}>
        <div className="chat-icon-pulse"></div>
        <div className="chat-icon">
          <i className="fas fa-comment-dots"></i>
        </div>
        <div className="chat-tooltip">
          {isLoggedIn ? "Chat with AI Assistant" : "Login to Chat"}
        </div>
      </div>

      <style>{`
        .carousel-caption {
          background: rgba(0, 0, 0, 0.5);
          border-radius: 10px;
          padding: 2rem;
        }
        
        .feature-icon {
          width: 80px;
          height: 80px;
          display: inline-flex !important;
          align-items: center;
          justify-content: center;
          transition: transform 0.3s;
        }
        
        .feature-icon:hover {
          transform: scale(1.1);
        }
        
        .card {
          transition: transform 0.3s, box-shadow 0.3s;
          overflow: hidden;
        }
        
        .card:hover {
          transform: translateY(-5px);
          box-shadow: 0 10px 30px rgba(0,0,0,0.1) !important;
        }
        
        .dish-image-container {
          height: 250px;
          overflow: hidden;
          background: linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%);
          position: relative;
        }
        
        .dish-image {
          width: 100%;
          height: 100%;
          object-fit: cover;
          transition: transform 0.5s ease;
        }
        
        .card:hover .dish-image {
          transform: scale(1.1);
        }
        
        .chef-special-badge {
          position: absolute;
          top: 15px;
          right: 15px;
          z-index: 10;
          background: linear-gradient(135deg, #dc3545 0%, #c82333 100%);
          color: white;
          padding: 8px 16px;
          border-radius: 25px;
          font-size: 0.75rem;
          font-weight: bold;
          box-shadow: 0 4px 12px rgba(220, 53, 69, 0.3);
          backdrop-filter: blur(4px);
          letter-spacing: 0.5px;
          text-transform: uppercase;
          animation: badgePulse 2s infinite;
        }
        
        @keyframes badgePulse {
          0% {
            box-shadow: 0 4px 12px rgba(220, 53, 69, 0.3);
          }
          50% {
            box-shadow: 0 4px 20px rgba(220, 53, 69, 0.6);
          }
          100% {
            box-shadow: 0 4px 12px rgba(220, 53, 69, 0.3);
          }
        }
        
        .carousel-item {
          transition: transform 0.6s ease-in-out;
        }
        
        .btn {
          transition: all 0.3s ease;
        }
        
        .btn:hover {
          transform: translateY(-2px);
          box-shadow: 0 5px 15px rgba(0,0,0,0.2);
        }
        
        .text-warning {
          color: #ffc107 !important;
          font-size: 0.9rem;
        }
        
        img[src*="placeholder"] {
          object-fit: contain;
          background: #f0f0f0;
          padding: 20px;
        }

        .chat-float-icon {
          position: fixed;
          bottom: 30px;
          right: 30px;
          cursor: pointer;
          z-index: 1000;
        }
        
        .chat-icon {
          width: 60px;
          height: 60px;
          background: linear-gradient(135deg, #25D366 0%, #128C7E 100%);
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          box-shadow: 0 4px 15px rgba(0,0,0,0.2);
          transition: all 0.3s ease;
          animation: bounce 2s infinite;
        }
        
        .chat-icon i {
          font-size: 28px;
          color: white;
        }
        
        .chat-icon:hover {
          transform: scale(1.1);
          box-shadow: 0 6px 20px rgba(0,0,0,0.3);
        }
        
        .chat-icon-pulse {
          position: absolute;
          width: 60px;
          height: 60px;
          background: rgba(37, 211, 102, 0.4);
          border-radius: 50%;
          animation: pulse-ring 1.5s infinite;
        }
        
        @keyframes pulse-ring {
          0% {
            transform: scale(1);
            opacity: 0.8;
          }
          70% {
            transform: scale(1.3);
            opacity: 0;
          }
          100% {
            transform: scale(1.3);
            opacity: 0;
          }
        }
        
        @keyframes bounce {
          0%, 100% {
            transform: translateY(0);
          }
          50% {
            transform: translateY(-5px);
          }
        }
        
        .chat-tooltip {
          position: absolute;
          right: 70px;
          top: 50%;
          transform: translateY(-50%);
          background: #333;
          color: white;
          padding: 8px 15px;
          border-radius: 20px;
          font-size: 12px;
          white-space: nowrap;
          opacity: 0;
          visibility: hidden;
          transition: all 0.3s ease;
          pointer-events: none;
        }
        
        .chat-tooltip::after {
          content: '';
          position: absolute;
          right: -8px;
          top: 50%;
          transform: translateY(-50%);
          border-width: 5px;
          border-style: solid;
          border-color: transparent transparent transparent #333;
        }
        
        .chat-float-icon:hover .chat-tooltip {
          opacity: 1;
          visibility: visible;
          right: 75px;
        }
        
        @media (max-width: 768px) {
          .chat-float-icon {
            bottom: 20px;
            right: 20px;
          }
          
          .chat-icon {
            width: 50px;
            height: 50px;
          }
          
          .chat-icon i {
            font-size: 24px;
          }
          
          .chat-tooltip {
            display: none;
          }
          
          .chef-special-badge {
            padding: 6px 12px;
            font-size: 0.7rem;
            top: 10px;
            right: 10px;
          }
          
          .dish-image-container {
            height: 200px;
          }
        }
      `}</style>
    </div>
  );
}

export default Home;