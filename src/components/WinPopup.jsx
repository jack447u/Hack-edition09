import { useEffect } from 'react';

export default function WinPopup({ amount, onClose }) {
  useEffect(() => {
    const timer = setTimeout(() => {
      if (onClose) onClose();
    }, 3000);
    return () => clearTimeout(timer);
  }, [onClose]);

  return (
    <div className="win-popup-overlay">
      <div className="win-popup">
        <div className="win-sparkles">
          {[...Array(12)].map((_, i) => (
            <div key={i} className="sparkle" style={{
              '--delay': `${i * 0.15}s`,
              '--angle': `${i * 30}deg`,
            }} />
          ))}
        </div>
        <div className="win-content">
          <div className="win-trophy">🏆</div>
          <div className="win-title">YOU WON!</div>
          <div className="win-amount">+₹{amount}</div>
          <div className="win-subtitle">Added to your wallet</div>
        </div>
      </div>
    </div>
  );
}
