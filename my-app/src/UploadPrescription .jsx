
import './UploadPrescription .css';
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Navbar from './Navbar';
import Footer from './Footer';

const UploadPrescription = () => {
  const [formData, setFormData] = useState({
    patientName: '',
    patientAge: '',
    patientGender: '',
    doctorName: '',
    doctorLicense: '',
    prescriptionDetails: '',
    additionalNotes: '',
  });

  const [prescriptionFile, setPrescriptionFile] = useState(null);
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleChange = (event) => {
    if (event.target.name === 'prescriptionFile') {
      setPrescriptionFile(event.target.files[0]);
    } else {
      setFormData({
        ...formData,
        [event.target.name]: event.target.value,
      });
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setLoading(true);
    setMessage('');

    try {
      const token = localStorage.getItem('token');
      if (!token) {
        alert('Please login to upload prescription');
        navigate('/login');
        return;
      }

      // Create FormData for file upload
      const formDataToSend = new FormData();
      formDataToSend.append('patientName', formData.patientName);
      formDataToSend.append('patientAge', formData.patientAge);
      formDataToSend.append('patientGender', formData.patientGender);
      formDataToSend.append('doctorName', formData.doctorName);
      formDataToSend.append('doctorLicense', formData.doctorLicense);
      formDataToSend.append('prescriptionDetails', formData.prescriptionDetails);
      formDataToSend.append('additionalNotes', formData.additionalNotes);

      if (prescriptionFile) {
        formDataToSend.append('prescriptionFile', prescriptionFile);
      }

      const response = await fetch('http://localhost:5000/api/prescriptions', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        },
        body: formDataToSend,
      });

      if (response.ok) {
        const data = await response.json();
        setMessage('Your prescription has been submitted successfully! Our pharmacists will review it shortly.');
        console.log('Prescription submitted:', data);

        // Reset form
        setFormData({
          patientName: '',
          patientAge: '',
          patientGender: '',
          doctorName: '',
          doctorLicense: '',
          prescriptionDetails: '',
          additionalNotes: '',
        });
        setPrescriptionFile(null);
      } else {
        const errorData = await response.json();
        setMessage(`Error: ${errorData.error || 'Failed to submit prescription'}`);
      }
    } catch (error) {
      console.error('Error submitting prescription:', error);
      setMessage('Network error. Please check your connection and try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <Navbar />
      <div className="upload-prescription">
        <h1>Submit Your Prescription</h1>
        
        {/* Introduction Section */}
        <p className="intro-text">
          Upload your prescription details and attach a PDF file if available. Our pharmacists will verify the information before processing your order.
        </p>

        {/* Upload Form Section */}
        <div className="upload-container">
          <form onSubmit={handleSubmit}>
            <div className="form-section">
              <h3>Patient Information</h3>

              <label className="form-label" htmlFor="patientName">Patient Name:</label>
              <input
                type="text"
                id="patientName"
                name="patientName"
                value={formData.patientName}
                onChange={handleChange}
                required
              />

              <label className="form-label" htmlFor="patientAge">Patient Age:</label>
              <input
                type="number"
                id="patientAge"
                name="patientAge"
                value={formData.patientAge}
                onChange={handleChange}
                min="0"
                max="150"
              />

              <label className="form-label" htmlFor="patientGender">Patient Gender:</label>
              <select
                id="patientGender"
                name="patientGender"
                value={formData.patientGender}
                onChange={handleChange}
              >
                <option value="">Select Gender</option>
                <option value="male">Male</option>
                <option value="female">Female</option>
                <option value="other">Other</option>
              </select>
            </div>

            <div className="form-section">
              <h3>Doctor Information</h3>

              <label className="form-label" htmlFor="doctorName">Doctor Name:</label>
              <input
                type="text"
                id="doctorName"
                name="doctorName"
                value={formData.doctorName}
                onChange={handleChange}
                required
              />

              <label className="form-label" htmlFor="doctorLicense">Doctor License Number (Optional):</label>
              <input
                type="text"
                id="doctorLicense"
                name="doctorLicense"
                value={formData.doctorLicense}
                onChange={handleChange}
              />
            </div>

            <div className="form-section">
              <h3>Prescription Details</h3>

              <label className="form-label" htmlFor="prescriptionDetails">Prescription Details:</label>
              <textarea
                id="prescriptionDetails"
                name="prescriptionDetails"
                value={formData.prescriptionDetails}
                onChange={handleChange}
                rows="4"
                placeholder="Enter medicine names, dosages, and instructions..."
                required
              ></textarea>

              <label className="form-label" htmlFor="additionalNotes">Additional Notes (Optional):</label>
              <textarea
                id="additionalNotes"
                name="additionalNotes"
                value={formData.additionalNotes}
                onChange={handleChange}
                rows="3"
                placeholder="Any additional information or special instructions..."
              ></textarea>

              <label className="form-label" htmlFor="prescriptionFile">Upload Prescription Image/PDF:</label>
              <input
                type="file"
                id="prescriptionFile"
                name="prescriptionFile"
                accept=".pdf,.jpg,.jpeg,.png"
                onChange={handleChange}
              />
              <small className="file-help">Accepted formats: PDF, JPG, PNG (Max 5MB)</small>
            </div>

            <button type="submit" className="submit-button" disabled={loading}>
              {loading ? 'Submitting...' : 'Submit Prescription'}
            </button>
          </form>

          {/* Display Submission Status */}
          {message && <p className="upload-message">{message}</p>}
        </div>

        {/* Contact Information */}
        <div className="contact-section">
          <h2>Need Help?</h2>
          <p>📞 Call us at <strong>+92 312 345 6789</strong></p>
          <p>📧 Email: <strong>support@arpharmacy.com</strong></p>
        </div>
      </div>
      <Footer />
    </div>
  );
};

export default UploadPrescription;
