import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

export default function LoginPage() {
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [showReset, setShowReset] = useState(false);
  const [error, setError] = useState('');
  const { login, resetPassword } = useAuth();
  const navigate = useNavigate();

  const [resetPhone, setResetPhone] = useState('');
  const [oldPass, setOldPass] = useState('');
  const [newPass, setNewPass] = useState('');
  const [confirmNewPass, setConfirmNewPass] = useState('');
  const [resetError, setResetError] = useState('');
  const [resetSuccess, setResetSuccess] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    if (phone.length !== 10) {
      setError('Enter a valid 10-digit phone number');
      return;
    }

    setLoading(true);
    try {
      await login(phone, password);
      setShowSuccess(true);
      setTimeout(() => {
        navigate('/home');
      }, 500);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleReset(e) {
    e.preventDefault();
    setResetError('');

    if (newPass.length < 6) {
      setResetError('New password must be at least 6 characters');
      return;
    }
    if (newPass !== confirmNewPass) {
      setResetError('Passwords do not match');
      return;
    }

    try {
      await resetPassword(resetPhone, oldPass, newPass);
      setResetSuccess(true);
      setTimeout(() => {
        setShowReset(false);
        setResetSuccess(false);
      }, 1500);
    } catch (err) {
      setResetError(err.message);
    }
  }

  return (
    <div className="auth-container">
      {showSuccess && (
        <div className="auth-popup">
          <div className="popup-content success">Login successfully</div>
        </div>
      )}

      {showReset && (
        <div className="modal-overlay" onClick={() => setShowReset(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <h3>Reset Password</h3>
            {resetError && <div className="auth-error">{resetError}</div>}
            {resetSuccess && <div className="auth-success">Password updated!</div>}
            <form onSubmit={handleReset} className="auth-form">
              <div className="form-group">
                <label>Phone Number</label>
                <input
                  type="tel"
                  placeholder="10-digit phone"
                  value={resetPhone}
                  onChange={(e) => setResetPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                />
              </div>
              <div className="form-group">
                <label>Old Password</label>
                <input
                  type="password"
                  value={oldPass}
                  onChange={(e) => setOldPass(e.target.value)}
                />
              </div>
              <div className="form-group">
                <label>New Password</label>
                <input
                  type="password"
                  value={newPass}
                  onChange={(e) => setNewPass(e.target.value)}
                />
              </div>
              <div className="form-group">
                <label>Confirm New Password</label>
                <input
                  type="password"
                  value={confirmNewPass}
                  onChange={(e) => setConfirmNewPass(e.target.value)}
                />
              </div>
              <button type="submit" className="auth-btn">Update Password</button>
              <button type="button" className="auth-btn secondary" onClick={() => setShowReset(false)}>Cancel</button>
            </form>
          </div>
        </div>
      )}

      <div className="auth-card">
        <div className="auth-logo">
          <h1 className="brand-title">GOLD WIN</h1>
          <p className="brand-subtitle">PLATFORM NO.1</p>
        </div>
        <h2 className="auth-heading">Login</h2>
        {error && <div className="auth-error">{error}</div>}
        <form onSubmit={handleSubmit} className="auth-form">
          <div className="form-group">
            <label>Phone Number</label>
            <input
              type="tel"
              placeholder="10-digit phone number"
              value={phone}
              onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
              maxLength={10}
            />
          </div>
          <div className="form-group">
            <label>Password</label>
            <input
              type="password"
              placeholder="Enter password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
          <button type="submit" className="auth-btn" disabled={loading}>
            {loading ? 'Logging in...' : 'Login'}
          </button>
        </form>
        <button className="forgot-btn" onClick={() => setShowReset(true)}>
          Forgot Password? Reset here
        </button>
        <p className="auth-link">
          New here? <Link to="/register">Create Account</Link>
        </p>
      </div>
    </div>
  );
}
