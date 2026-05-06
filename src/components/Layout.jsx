import { useLocation, useNavigate } from 'react-router-dom';

const tabs = [
  { path: '/home', label: 'Home', icon: '🏠' },
  { path: '/bets', label: 'Bets', icon: '📋' },
  { path: '/deposit', label: 'Deposit', icon: '💰' },
  { path: '/profile', label: 'Profile', icon: '👤' },
];

export default function Layout({ children }) {
  const location = useLocation();
  const navigate = useNavigate();

  return (
    <div className="app-container">
      <div className="app-frame">
        <nav className="top-nav">
          {tabs.map((tab) => (
            <button
              key={tab.path}
              className={`nav-tab ${location.pathname === tab.path ? 'active' : ''}`}
              onClick={() => navigate(tab.path)}
            >
              <span className="nav-icon">{tab.icon}</span>
              <span className="nav-label">{tab.label}</span>
            </button>
          ))}
        </nav>
        <div className="page-content">
          {children}
        </div>
      </div>
    </div>
  );
}
