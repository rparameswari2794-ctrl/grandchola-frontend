import { Link } from "react-router-dom";

function Footer() {
  return (
    <footer className="bg-dark text-white mt-5 pt-5 pb-3">
      <div className="container">
        <div className="row">
          {/* About Section */}
          <div className="col-lg-4 col-md-6 col-sm-12 mb-4">
            <h5 className="text-uppercase mb-3">Grand Chola</h5>
            <p className="text-secondary">
              Experience the finest authentic cuisine in town. We serve delicious 
              meals made with fresh ingredients and love.
            </p>
          </div>

          {/* Quick Links */}
          <div className="col-lg-3 col-md-6 col-sm-12 mb-4">
            <h5 className="text-uppercase mb-3">Quick Links</h5>
            <ul className="list-unstyled">
              <li className="mb-2">
                <Link to="/" className="text-secondary text-decoration-none hover-link">Home</Link>
              </li>
              <li className="mb-2">
                <Link to="/menu" className="text-secondary text-decoration-none hover-link">Menu</Link>
              </li>
              <li className="mb-2">
                <Link to="/about" className="text-secondary text-decoration-none hover-link">About Us</Link>
              </li>
              <li className="mb-2">
                <Link to="/contact" className="text-secondary text-decoration-none hover-link">Contact</Link>
              </li>
            </ul>
          </div>

          {/* Contact Info */}
          <div className="col-lg-3 col-md-6 col-sm-12 mb-4">
            <h5 className="text-uppercase mb-3">Contact Info</h5>
            <ul className="list-unstyled">
              <li className="mb-2 text-secondary">
                <i className="fas fa-map-marker-alt me-2"></i> 123 Main Street, Chennai 
              </li>
              <li className="mb-2 text-secondary">
                <i className="fas fa-phone me-2"></i> +1 234 567 8900
              </li>
              <li className="mb-2 text-secondary">
                <i className="fas fa-envelope me-2"></i> info@grandchola.com
              </li>
              <li className="mb-2 text-secondary">
                <i className="fas fa-clock me-2"></i> Mon-Sun: 10AM - 10PM
              </li>
            </ul>
          </div>

          {/* Social Media Section */}
          <div className="col-lg-2 col-md-6 col-sm-12 mb-4">
            <h5 className="text-uppercase mb-3">Follow Us</h5>
            <div className="d-flex gap-3 mt-3">
              <a 
                href="https://www.facebook.com" 
                className="social-icon facebook"
                target="_blank"
                rel="noopener noreferrer"
              >
                <i className="fab fa-facebook-f"></i>
              </a>
              <a 
                href="https://www.instagram.com/?hl=en" 
                className="social-icon instagram"
                target="_blank"
                rel="noopener noreferrer"
              >
                <i className="fab fa-instagram"></i>
              </a>
              <a 
                href="https://x.com/" 
                className="social-icon twitter"
                target="_blank"
                rel="noopener noreferrer"
              >
                <i className="fab fa-twitter"></i>
              </a>
              <a 
                href="https://www.youtube.com" 
                className="social-icon youtube"
                target="_blank"
                rel="noopener noreferrer"
              >
                <i className="fab fa-youtube"></i>
              </a>
            </div>
          </div>
        </div>

        {/* Copyright Bar */}
        <div className="row mt-3 pt-3 border-top border-secondary">
          <div className="col-12 text-center">
            <p className="text-secondary mb-0">
              © 2026 Grand Chola Restaurant. All rights reserved. 
              <Link to="/privacy" className="text-secondary text-decoration-none ms-2">Privacy Policy</Link>
              <span className="mx-2 text-secondary">|</span>
              <Link to="/terms" className="text-secondary text-decoration-none">Terms of Service</Link>
            </p>
          </div>
        </div>
      </div>

      {/* Regular style tag - removed 'jsx' attribute */}
      <style>{`
        .hover-link:hover {
          color: #ff6b6b !important;
          transition: color 0.3s ease;
          padding-left: 5px;
        }
        
        .social-icon {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          width: 40px;
          height: 40px;
          border-radius: 50%;
          transition: all 0.3s ease;
          text-decoration: none;
          font-size: 20px;
        }
        
        .social-icon.facebook {
          background-color: #1877f2;
          color: white;
        }
        
        .social-icon.instagram {
          background: linear-gradient(135deg, #833ab4, #fd1d1d, #fcb045);
          color: white;
        }
        
        .social-icon.twitter {
          background-color: #1da1f2;
          color: white;
        }
        
        .social-icon.youtube {
          background-color: #ff0000;
          color: white;
        }
        
        .social-icon:hover {
          transform: translateY(-5px);
          box-shadow: 0 5px 15px rgba(0,0,0,0.3);
        }
      `}</style>
    </footer>
  );
}

export default Footer;