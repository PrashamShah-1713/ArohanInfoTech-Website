import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import SEOTags from '../Components/SEOTags.jsx';
import Notification from '../Components/Notification.jsx';
import styles from '../Styles/login.module.css';
import { api } from '../api.js';

const ForgotPassword = () => {
  const navigate = useNavigate();
  const [username, setUsername] = useState('');
  const [otp, setOtp] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState(1);
  const [message, setMessage] = useState('');
  const [notification, setNotification] = useState({ message: '', type: 'info' });

  const handleSendOtp = async (e) => {
    e.preventDefault();

    const normalizedUsername = username.trim();
    if (!normalizedUsername) {
      setNotification({ message: 'Username or email is required', type: 'error' });
      return;
    }

    try {
      setLoading(true);
      const response = await api.post('/api/Users/send-otp', { username: normalizedUsername });
      setMessage(response.data.message || 'OTP sent successfully');
      if (response.data.success) {
        setUsername(normalizedUsername);
        setStep(2);
      }
    } catch (error) {
      setNotification({ message: error.response?.data?.message || 'Unable to send OTP', type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const handleResendOtp = async () => {
    try {
      setLoading(true);
      const response = await api.post('/api/Users/send-otp', { username: username.trim() });
      setMessage(response.data.message || 'OTP sent successfully');
    } catch (error) {
      setNotification({ message: error.response?.data?.message || 'Unable to send OTP', type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();

    if (!otp) {
      setNotification({ message: 'OTP is required', type: 'error' });
      return;
    }

    try {
      setLoading(true);
      const response = await api.post('/api/Users/verify-otp', { username: username.trim(), otp });
      setMessage(response.data.message || 'OTP verified successfully');
      if (response.data.success) {
        setResetToken(response.data.resetToken);
        setStep(3);
      }
    } catch (error) {
      setNotification({ message: error.response?.data?.message || 'Unable to verify OTP', type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!username || !newPassword || !confirmPassword || !resetToken) {
      setNotification({ message: 'All fields are required', type: 'error' });
      return;
    }

    if (newPassword !== confirmPassword) {
      setNotification({ message: 'Passwords do not match', type: 'error' });
      return;
    }

    try {
      setLoading(true);
      const response = await api.post('/api/Users/forgot-password', {
        username: username.trim(),
        newPassword,
        confirmPassword,
        resetToken,
      });

      setNotification({ message: response.data.message || 'Password updated successfully', type: 'success' });
      if (response.data.success) {
        navigate('/login');
      }
    } catch (error) {
      setNotification({ message: error.response?.data?.message || 'Unable to reset password', type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={styles.loginPage}>
      <SEOTags page="forgotPassword" />
      <div className={styles.loginCard}>
        <Notification
          message={notification.message}
          type={notification.type}
          onClose={() => setNotification({ message: '', type: 'info' })}
        />

        <h1>Reset Password</h1>
        <h2>Verify your account</h2>
        <p>{step === 1 ? 'Enter your username or email to receive an OTP.' : step === 2 ? 'Enter the 6-digit OTP sent to your email.' : 'Set your new password.'}</p>

        {message && <p style={{ color: '#0f766e', marginBottom: '12px' }}>{message}</p>}

        {step === 1 && (
          <form className={styles.loginDetails} onSubmit={handleSendOtp}>
            <label htmlFor="reset-username">Username or email</label>
            <input
              id="reset-username"
              type="text"
              autoComplete="username"
              placeholder="Enter your username or email"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
            />

            <button className={styles.loginBtn} type="submit" disabled={loading}>
              {loading ? 'Sending...' : 'Send OTP'}
            </button>
          </form>
        )}

        {step === 2 && (
          <form className={styles.loginDetails} onSubmit={handleVerifyOtp}>
            <label htmlFor="reset-otp">6-digit OTP</label>
            <input
              id="reset-otp"
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              placeholder="Enter 6-digit OTP"
              value={otp}
              onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
              pattern="\d{6}"
              maxLength={6}
              required
            />

            <button className={styles.loginBtn} type="submit" disabled={loading}>
              {loading ? 'Verifying...' : 'Verify OTP'}
            </button>
            <button className={styles.linkButton} type="button" onClick={handleResendOtp} disabled={loading}>
              {loading ? 'Sending...' : 'Send a new OTP'}
            </button>
          </form>
        )}

        {step === 3 && (
          <form className={styles.loginDetails} onSubmit={handleSubmit}>
            <label htmlFor="reset-new-password">New Password</label>
            <input
              id="reset-new-password"
              type="password"
              placeholder="Enter new password"
              autoComplete="new-password"
              minLength={8}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              required
            />

            <label htmlFor="reset-confirm-password">Confirm New Password</label>
            <input
              id="reset-confirm-password"
              type="password"
              placeholder="Confirm new password"
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
            />

            <button className={styles.loginBtn} type="submit" disabled={loading}>
              {loading ? 'Updating...' : 'Update Password'}
            </button>
          </form>
        )}

        <div className={styles.signupText} style={{ marginTop: '18px' }}>
          <span>Remembered your password?</span>
          <span className={styles.signupLink} onClick={() => navigate('/login')}>Login</span>
        </div>
      </div>
    </div>
  );
};

export default ForgotPassword;
