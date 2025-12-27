import React, { useRef, useState } from 'react';
import emailjs from '@emailjs/browser';
import Navbar from './Navbar';
import Footer from './Footer';
import './ContactUsPage.css';

const ContactUsPage = () => {
  const form = useRef();
  const [loading, setLoading] = useState(false);

  const sendEmail = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      // Get form data
      const formData = new FormData(form.current);
      const contactData = {
        name: formData.get('user_name'),
        email: formData.get('user_email'),
        message: formData.get('message'),
        subject: `Contact form message from ${formData.get('user_name')}`,
        category: 'general'
      };

      // Save to database first
      const dbResponse = await fetch('http://localhost:5000/api/contact', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(contactData)
      });

      if (dbResponse.ok) {
        console.log('Message saved to database successfully');
      } else {
        const errorData = await dbResponse.json();
        console.error('Failed to save to database:', errorData);
        alert(`Database error: ${errorData.error || 'Failed to save message'}`);
        return; // Don't proceed with email if database save failed
      }

      // Send email via EmailJS
      await emailjs.sendForm(
        'service_w271cnl',     // Replace with your actual EmailJS service ID
        'template_alayi4t',    // Replace with your actual EmailJS template ID
        form.current,
        'YL3b_bdn1-WDHWNcp'      // Replace with your actual EmailJS public key
      );

      alert('✅ Message sent successfully! We will get back to you soon.');
      form.current.reset();

    } catch (error) {
      console.error('❌ Error sending message:', error);
      alert(`Error sending message: ${error?.text || error?.message || 'Please try again later'}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <Navbar />
      <div className="contact-us-page">
        <h1>Contact Us</h1>

        {/* Introduction */}
        <p className="contact-intro">
          Need assistance? Whether it’s a query, feedback, or collaboration, our team is ready to help.
        </p>

        {/* Contact Form */}
        <div className="contact-form">
          <h2>Send Us a Message</h2>
          <form ref={form} onSubmit={sendEmail}>
            <input type="text" name="user_name" placeholder="Your Name" required />
            <input type="email" name="user_email" placeholder="Your Email" required />
            <textarea name="message" placeholder="Your Message" rows="5" required></textarea>
            <button type="submit" disabled={loading}>
              {loading ? 'Sending...' : 'Send Message'}
            </button>
          </form>
        </div>

        {/* Contact Details */}
        <div className="contact-details">
          <h2>Get in Touch</h2>
          <p>📍 <strong>Location:</strong> 123 Health Street, Rawalpindi, Pakistan</p>
          <p>📞 <strong>Phone:</strong> +92 312 345 6789</p>
          <p>📧 <strong>Email:</strong> support@arpharmacy.com</p>
        </div>

        {/* Social Media Section */}
        <div className="connect-with-us">
          <h2>Connect With Us</h2>
          <p>Follow us on social media to stay updated on new offers, health tips, and more!</p>
          <div className="social-icons">
            <a href="https://www.facebook.com/YourPage" target="_blank" rel="noopener noreferrer">
              <img src="https://upload.wikimedia.org/wikipedia/commons/5/51/Facebook_f_logo_%282019%29.svg" alt="Facebook" />
            </a>
            <a href="https://www.instagram.com/YourPage" target="_blank" rel="noopener noreferrer">
              <img src="https://upload.wikimedia.org/wikipedia/commons/a/a5/Instagram_icon.png" alt="Instagram" />
            </a>
            <a href="https://wa.me/923320004725" target="_blank" rel="noopener noreferrer">
              <img src="https://upload.wikimedia.org/wikipedia/commons/6/6b/WhatsApp.svg" alt="WhatsApp" />
            </a>
          </div>
        </div>
      </div>
      <Footer />
    </div>
  );
};

export default ContactUsPage;
