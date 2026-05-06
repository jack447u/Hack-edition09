import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { db, ref, push, set, onValue } from '../firebase';
import { UPI_ID, DEPOSIT_MIN, DEPOSIT_MAX } from '../utils/constants';
import Layout from '../components/Layout';

export default function DepositPage() {
  const { user } = useAuth();
  const [amount, setAmount] = useState('');
  const [utr, setUtr] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [deposits, setDeposits] = useState([]);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!user) return;
    const depRef = ref(db, 'DepositRequests');
    const unsub = onValue(depRef, (snap) => {
      if (!snap.exists()) {
        setDeposits([]);
        return;
      }
      const data = snap.val();
      const userDeps = Object.entries(data)
        .filter(([, d]) => d.userUid === user.uid)
        .map(([id, d]) => ({ id, ...d }))
        .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
      setDeposits(userDeps);
    });
    return () => unsub();
  }, [user]);

  function copyUPI() {
    navigator.clipboard.writeText(UPI_ID);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const amt = parseInt(amount);
    if (!amt || amt < DEPOSIT_MIN || amt > DEPOSIT_MAX) {
      alert(`Amount must be between ₹${DEPOSIT_MIN} and ₹${DEPOSIT_MAX.toLocaleString()}`);
      return;
    }
    if (!utr || utr.length !== 12 || !/^\d{12}$/.test(utr)) {
      alert('Enter a valid 12-digit UTR number');
      return;
    }

    setLoading(true);
    try {
      const depData = {
        userUid: user.uid,
        amount: amt,
        utr,
        status: 'Pending',
        createdAt: Date.now(),
      };
      const depRef = push(ref(db, 'DepositRequests'));
      await set(depRef, depData);
      setSuccess(true);
      setAmount('');
      setUtr('');
      setTimeout(() => setSuccess(false), 2000);
    } catch (e) {
      alert('Failed to submit deposit request');
    } finally {
      setLoading(false);
    }
  }

  function getStatusStyle(status) {
    switch (status) {
      case 'Success': return { color: '#4CAF50', bg: '#E8F5E9' };
      case 'Pending': return { color: '#FF9800', bg: '#FFF3E0' };
      case 'Rejected': return { color: '#F44336', bg: '#FFEBEE' };
      default: return { color: '#999', bg: '#F5F5F5' };
    }
  }

  return (
    <Layout>
      <div className="deposit-page">
        <h2 className="page-title">Deposit</h2>

        <div className="upi-card">
          <div className="upi-label">Send payment to UPI ID:</div>
          <div className="upi-id-row">
            <span className="upi-id">{UPI_ID}</span>
            <button className="copy-btn" onClick={copyUPI}>
              {copied ? 'Copied!' : 'Copy'}
            </button>
          </div>
        </div>

        {success && (
          <div className="deposit-success">
            Deposit request submitted! Admin will verify shortly.
          </div>
        )}

        <form onSubmit={handleSubmit} className="deposit-form">
          <div className="form-group">
            <label>Amount (₹{DEPOSIT_MIN} - ₹{DEPOSIT_MAX.toLocaleString()})</label>
            <input
              type="number"
              placeholder="Enter amount"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              min={DEPOSIT_MIN}
              max={DEPOSIT_MAX}
            />
          </div>
          <div className="form-group">
            <label>12-digit UTR Number</label>
            <input
              type="text"
              placeholder="Enter UTR from payment"
              value={utr}
              onChange={(e) => setUtr(e.target.value.replace(/\D/g, '').slice(0, 12))}
              maxLength={12}
            />
          </div>
          <button type="submit" className="auth-btn" disabled={loading}>
            {loading ? 'Submitting...' : 'Submit Deposit'}
          </button>
        </form>

        <h3 className="section-title" style={{ marginTop: 24 }}>Deposit History</h3>
        <div className="deposit-list">
          {deposits.length === 0 ? (
            <div className="empty-state">No deposits yet</div>
          ) : (
            deposits.map((dep) => {
              const st = getStatusStyle(dep.status);
              return (
                <div key={dep.id} className="deposit-card">
                  <div className="deposit-row">
                    <span>₹{dep.amount}</span>
                    <span className="deposit-status" style={{ color: st.color, backgroundColor: st.bg }}>
                      {dep.status}
                    </span>
                  </div>
                  <div className="deposit-meta">
                    UTR: {dep.utr} | {new Date(dep.createdAt).toLocaleString()}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </Layout>
  );
}
