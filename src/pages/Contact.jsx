function Contact() {
  return (
    <div className="container mt-5">
      <h2 className="text-center mb-5">Contact Us</h2>

      <div className="row">
        {/* Contact Details */}
        <div className="col-md-6">
          <h4>Get in Touch</h4>
          <p><strong>Address:</strong><br />
            Grand Chola Restaurant<br />
            123 Main Street, Pallavaram,<br />
            Chennai - 600044, Tamil Nadu, India
          </p>
          <p><strong>Phone:</strong> +1 234 567 8900</p>
          <p><strong>Email:</strong> info@grandchola.com</p>
          <p><strong>Business Hours:</strong><br />
            Mon - Sun: 10:00 AM – 10:00 PM
          </p>
        </div>

        {/* Google Map Embed */}
        <div className="col-md-6">
          <h4>Location Map</h4>
          <div className="map-container">
            <iframe
              title="Grand Chola Restaurant Location"
              src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3886.587577471888!2d80.2461218!3d13.0620416!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3a5266f2c8e7b2b1%3A0x2b5e5e5e5e5e5e5e!2sChennai!5e0!3m2!1sen!2sin!4v1610000000000!5m2!1sen!2sin"
              width="100%"
              height="300"
              style={{ border: 0 }}
              allowFullScreen=""
              loading="lazy"
            ></iframe>
          </div>
          <p className="mt-2 text-muted small">
            *Replace this map URL with your actual Google Maps location
          </p>
        </div>
      </div>
    </div>
  );
}

export default Contact;