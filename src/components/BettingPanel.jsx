import { useState } from 'react';
import { db, ref, push, set, get, update } from '../firebase';
import { useAuth } from '../contexts/AuthContext';
import { NUMBER_COLORS, PAYOUTS } from '../utils/constants';

export default function BettingPanel({ periodId, blocked, onBetPlaced }) {
  const { user, reloadUser } = useAuth();
  const [selectedType, setSelectedType] = useState(null);
  const [selectedValue, setSelectedValue] = useState(null);
  const [amount, setAmount] = useState('');
  const [showPopup, setShowPopup] = useState(false);
  const [placing, setPlacing] = useState(false);

  const colorButtons = [
    { value: 'green', label: 'Green', color: '#4CAF50' },
    { value: 'violet', label: 'Violet', color: '#9C27B0' },
    { value: 'red', label: 'Red', color: '#F44336' },
  ];

  const bigSmallButtons = [
    { value: 'big', label: 'Big (5-9)' },
    { value: 'small', label: 'Small (0-4)' },
  ];

  function selectBet(type, value) {
    if (blocked) return;
    setSelectedType(type);
    setSelectedValue(value);
  }

  async function placeBet() {
    if (!user || !periodId || blocked || placing) return;
    const betAmount = parseInt(amount);
    if (!betAmount || betAmount < 10) {
      alert('Minimum bet is ₹10');
      return;
    }

    const balSnap = await get(ref(db, `Users/${user.firebaseKey}/walletBalance`));
    const balance = balSnap.val() || 0;
    if (betAmount > balance) {
      alert('Insufficient balance');
      return;
    }

    setPlacing(true);
    try {
      const newBal = Math.round((balance - betAmount) * 100) / 100;
      await update(ref(db, `Users/${user.firebaseKey}`), { walletBalance: newBal });

      const betData = {
        userUid: user.uid,
        periodId,
        selectionType: selectedType,
        selectionValue: selectedValue,
        amount: betAmount,
        multiplier: selectedType === 'number' ? PAYOUTS.number : PAYOUTS.color,
        status: 'Pending',
        payoutAmount: 0,
        createdAt: Date.now(),
      };

      const betRef = push(ref(db, 'Bets'));
      await set(betRef, betData);

      await reloadUser();

      setShowPopup(true);
      setTimeout(() => setShowPopup(false), 1000);

      setSelectedType(null);
      setSelectedValue(null);
      setAmount('');

      if (onBetPlaced) onBetPlaced(betData);
    } catch (e) {
      console.error('Error placing bet:', e);
      alert('Failed to place bet');
    } finally {
      setPlacing(false);
    }
  }

  const quickAmounts = [10, 50, 100, 500, 1000];

  return (
    <div className="betting-panel">
      {showPopup && (
        <div className="bet-success-popup">
          <div className="popup-content success">
            <span>Bet Successful!</span>
          </div>
        </div>
      )}

      <div className="bet-section">
        <h3 className="section-title">Select Color</h3>
        <div className="color-buttons">
          {colorButtons.map((btn) => (
            <button
              key={btn.value}
              className={`color-btn ${selectedType === 'color' && selectedValue === btn.value ? 'selected' : ''}`}
              style={{ backgroundColor: btn.color }}
              onClick={() => selectBet('color', btn.value)}
              disabled={blocked}
            >
              {btn.label}
              <span className="payout-info">{PAYOUTS.color}x</span>
            </button>
          ))}
        </div>
      </div>

      <div className="bet-section">
        <h3 className="section-title">Select Number</h3>
        <div className="number-grid">
          {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((num) => {
            const colors = NUMBER_COLORS[num];
            const bgColor = colors.length > 1
              ? `linear-gradient(135deg, ${colors[0] === 'red' ? '#F44336' : '#4CAF50'} 50%, #9C27B0 50%)`
              : colors[0] === 'red' ? '#F44336'
              : colors[0] === 'green' ? '#4CAF50'
              : '#9C27B0';
            return (
              <button
                key={num}
                className={`number-btn ${selectedType === 'number' && selectedValue === num ? 'selected' : ''}`}
                style={{ background: bgColor }}
                onClick={() => selectBet('number', num)}
                disabled={blocked}
              >
                {num}
              </button>
            );
          })}
        </div>
        <div className="payout-note">Number pays {PAYOUTS.number}x</div>
      </div>

      <div className="bet-section">
        <h3 className="section-title">Big / Small</h3>
        <div className="bigsmall-buttons">
          {bigSmallButtons.map((btn) => (
            <button
              key={btn.value}
              className={`bigsmall-btn ${selectedType === 'bigSmall' && selectedValue === btn.value ? 'selected' : ''}`}
              onClick={() => selectBet('bigSmall', btn.value)}
              disabled={blocked}
            >
              {btn.label}
              <span className="payout-info">{PAYOUTS.bigSmall}x</span>
            </button>
          ))}
        </div>
      </div>

      {selectedType && (
        <div className="bet-amount-section">
          <div className="selected-bet-info">
            Selected: <strong>{selectedType === 'number' ? `Number ${selectedValue}` : `${selectedType === 'color' ? selectedValue : selectedValue}`}</strong>
          </div>
          <div className="quick-amounts">
            {quickAmounts.map((qa) => (
              <button
                key={qa}
                className={`quick-amt-btn ${amount === String(qa) ? 'active' : ''}`}
                onClick={() => setAmount(String(qa))}
              >
                ₹{qa}
              </button>
            ))}
          </div>
          <div className="amount-input-row">
            <input
              type="number"
              className="amount-input"
              placeholder="Enter amount"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              min="10"
            />
            <button
              className="place-bet-btn"
              onClick={placeBet}
              disabled={blocked || placing || !amount}
            >
              {placing ? 'Placing...' : 'Place Bet'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
