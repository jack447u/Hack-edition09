import { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import { TELEGRAM_SUPPORT } from '../utils/constants';
import Layout from '../components/Layout';

export default function ProfilePage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [copiedUid, setCopiedUid] = useState(false);
  const [copiedInvite, setCopiedInvite] = useState(false);

  function copyUID() {
    navigator.clipboard.writeText(String(user?.uid));
    setCopiedUid(true);
    setTimeout(() => setCopiedUid(false), 1500);
  }

  function copyInviteLink() {
    const link = `${window.location.origin}/register?invite=${user?.invitationCode}`;
    navigator.clipboard.writeText(link);
    setCopiedInvite(true);
    setTimeout(() => setCopiedInvite(false), 1500);
  }

  function handleLogout() {
    logout();
    navigate('/login');
  }

  return (
    <Layout>
      <div className="profile-page">
        <div className="profile-header">
          <div className="profile-avatar">
            <span>{user?.phone?.slice(-2) || '??'}</span>
          </div>
          <div className="profile-info">
            <div className="profile-phone">{user?.phone}</div>
          </div>
        </div>

        <div className="profile-card">
          <div className="profile-row">
            <span className="profile-label">UID</span>
            <div className="profile-value-row">
              <span className="profile-value">{user?.uid}</span>
              <button className="copy-btn small" onClick={copyUID}>
                {copiedUid ? 'Copied!' : 'Copy'}
              </button>
            </div>
          </div>
          <div className="profile-row">
            <span className="profile-label">Invitation Code</span>
            <div className="profile-value-row">
              <span className="profile-value">{user?.invitationCode}</span>
              <button className="copy-btn small" onClick={copyInviteLink}>
                {copiedInvite ? 'Copied!' : 'Copy Link'}
              </button>
            </div>
          </div>
          <div className="profile-row">
            <span className="profile-label">Wallet Balance</span>
            <span className="profile-value balance">₹{(user?.walletBalance || 0).toFixed(2)}</span>
          </div>
        </div>

        <div className="profile-actions">
          <button className="action-btn withdraw-btn" onClick={() => navigate('/withdraw')}>
            Withdraw
          </button>
          <a
            href={`https://t.me/${TELEGRAM_SUPPORT.replace('@', '')}`}
            target="_blank"
            rel="noopener noreferrer"
            className="action-btn telegram-btn"
          >
            <svg className="telegram-icon" viewBox="0 0 24 24" width="20" height="20" fill="currentColor">
              <path d="M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z"/>
            </svg>
            Customer Support
          </a>
        </div>

        <button className="logout-btn" onClick={handleLogout}>
          Logout
        </button>
      </div>
    </Layout>
  );
}
