import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { db, ref, push, set, get, update, onValue, runTransaction } from '../firebase';
import { WITHDRAW_MIN, WITHDRAW_MAX, WITHDRAW_DAILY_LIMIT } from '../utils/constants';
import Layout from '../components/Layout';

export default function WithdrawPage() {
  const { user, reloadUser } = useAuth();
  const [amount, setAmount] = useState('');
  const [bankName, setBankName] = useState('');
  const [bankAccount, setBankAccount] = useState('');
  const [bankIfsc, setBankIfsc] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [withdrawals, setWithdrawals] = useState([]);
  const [balance, setBalance] = useState(0);

  useEffect(() => {
    if (!user) return;

    if (user.bankDetailsSaved && user.bankDetails) {
      setBankName(user.bankDetails.name || '');
      setBankAccount(user.bankDetails.account || '');
      setBankIfsc(user.bankDetails.ifsc || '');
    }

    const balRef = ref(db, `Users/${user.firebaseKey}/walletBalance`);
    const unsubBal = onValue(balRef, (snap) => {
      setBalance(snap.val() || 0);
    });

    const wdRef = ref(db, 'WithdrawalRequests');
    const unsubWd = onValue(wdRef, (snap) => {
      if (!snap.exists()) {
        setWithdrawals([]);
        return;
      }
      const data = snap.val();
      const userWds = Object.entries(data)
        .filter(([, w]) => w.userUid === user.uid)
        .map(([id, w]) => ({ id, ...w }))
        .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
      setWithdrawals(userWds);
    });

    return () => { unsubBal(); unsubWd(); };
  }, [user]);

  function getTodayCount() {
    const today = new Date().toDateString();
    return withdrawals.filter((w) => new Date(w.createdAt).toDateString() === today).length;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const amt = parseInt(amount);

    if (!amt || amt < WITHDRAW_MIN || amt > WITHDRAW_MAX) {
      alert(`Amount must be between ₹${WITHDRAW_MIN} and ₹${WITHDRAW_MAX.toLocaleString()}`);
      return;
    }
    if (amt > balance) {
      alert('Insufficient balance');
      return;
    }
    if (!bankName.trim() || !bankAccount.trim() || !bankIfsc.trim()) {
      alert('Please fill all bank details');
      return;
    }
    if (getTodayCount() >= WITHDRAW_DAILY_LIMIT) {
      alert(`Daily withdrawal limit (${WITHDRAW_DAILY_LIMIT}) reached`);
      return;
    }

    setLoading(true);
    try {
      const bankDetails = {
        name: bankName.trim(),
        account: bankAccount.trim(),
        ifsc: bankIfsc.trim().toUpperCase(),
      };

      const balRef = ref(db, `Users/${user.firebaseKey}/walletBalance`);
      await runTransaction(balRef, (currentBalance) => {
        if (currentBalance === null) return 0;
        if (currentBalance < amt) return;
        return Math.round((currentBalance - amt) * 100) / 100;
      });

      await update(ref(db, `Users/${user.firebaseKey}`), {
        bankDetails,
        bankDetailsSaved: true,
      });

      const wdData = {
        userUid: user.uid,
        amount: amt,
        bankDetails,
        status: 'Pending',
        createdAt: Date.now(),
      };

      const wdRef = push(ref(db, 'WithdrawalRequests'));
      await set(wdRef, wdData);

      await reloadUser();
      setSuccess(true);
      setAmount('');
      setTimeout(() => setSuccess(false), 2000);
    } catch (e) {
      alert('Failed to submit withdrawal');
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
      <div className="withdraw-page">
        <h2 className="page-title">Withdraw</h2>
        <div className="balance-display">
          <span>Available Balance:</span>
          <span className="balance-amount">₹{balance.toFixed(2)}</span>
        </div>
        <div className="daily-limit-info">
          Today: {getTodayCount()}/{WITHDRAW_DAILY_LIMIT} withdrawals used
        </div>

        {success && (
          <div className="deposit-success">
            Withdrawal request submitted!
          </div>
        )}

        <form onSubmit={handleSubmit} className="deposit-form">
          <div className="form-group">
            <label>Amount (₹{WITHDRAW_MIN} - ₹{WITHDRAW_MAX.toLocaleString()})</label>
            <input
              type="number"
              placeholder="Enter amount"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />
          </div>
          <div className="form-group">
            <label>Account Holder Name</label>
            <input
              type="text"
              placeholder="Full name"
              value={bankName}
              onChange={(e) => setBankName(e.target.value)}
            />
          </div>
          <div className="form-group">
            <label>Account Number</label>
            <input
              type="text"
              placeholder="Bank account number"
              value={bankAccount}
              onChange={(e) => setBankAccount(e.target.value)}
            />
          </div>
          <div className="form-group">
            <label>IFSC Code</label>
            <input
              type="text"
              placeholder="IFSC code"
              value={bankIfsc}
              onChange={(e) => setBankIfsc(e.target.value.toUpperCase())}
            />
          </div>
          <button type="submit" className="auth-btn" disabled={loading || getTodayCount() >= WITHDRAW_DAILY_LIMIT}>
            {loading ? 'Submitting...' : 'Submit Withdrawal'}
          </button>
        </form>

        <h3 className="section-title" style={{ marginTop: 24 }}>Withdrawal History</h3>
        <div className="deposit-list">
          {withdrawals.length === 0 ? (
            <div className="empty-state">No withdrawals yet</div>
          ) : (
            withdrawals.map((wd) => {
              const st = getStatusStyle(wd.status);
              return (
                <div key={wd.id} className="deposit-card">
                  <div className="deposit-row">
                    <span>₹{wd.amount}</span>
                    <span className="deposit-status" style={{ color: st.color, backgroundColor: st.bg }}>
                      {wd.status}
                    </span>
                  </div>
                  <div className="deposit-meta">
                    {wd.bankDetails?.name} | {new Date(wd.createdAt).toLocaleString()}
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
