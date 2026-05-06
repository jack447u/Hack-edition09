import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { db, ref, onValue } from '../firebase';
import Layout from '../components/Layout';

function getStatusColor(status) {
  switch (status) {
    case 'Win': return '#4CAF50';
    case 'Lose': return '#F44336';
    case 'Pending': return '#FF9800';
    default: return '#999';
  }
}

export default function BetsPage() {
  const { user } = useAuth();
  const [bets, setBets] = useState([]);

  useEffect(() => {
    if (!user) return;
    const betsRef = ref(db, 'Bets');
    const unsub = onValue(betsRef, (snap) => {
      if (!snap.exists()) {
        setBets([]);
        return;
      }
      const data = snap.val();
      const userBets = Object.entries(data)
        .filter(([, b]) => b.userUid === user.uid)
        .map(([id, b]) => ({ id, ...b }))
        .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
      setBets(userBets);
    });
    return () => unsub();
  }, [user]);

  return (
    <Layout>
      <div className="bets-page">
        <h2 className="page-title">My Bet History</h2>
        {bets.length === 0 ? (
          <div className="empty-state">No bets placed yet</div>
        ) : (
          <div className="bets-list">
            {bets.map((bet) => (
              <div key={bet.id} className="bet-card">
                <div className="bet-card-header">
                  <span className="bet-period">Period: {bet.periodId}</span>
                  <span className="bet-status" style={{ color: getStatusColor(bet.status) }}>
                    {bet.status}
                  </span>
                </div>
                <div className="bet-card-body">
                  <div className="bet-detail">
                    <span className="bet-label">Type:</span>
                    <span className="bet-value">{bet.selectionType}</span>
                  </div>
                  <div className="bet-detail">
                    <span className="bet-label">Selection:</span>
                    <span className="bet-value">{String(bet.selectionValue)}</span>
                  </div>
                  <div className="bet-detail">
                    <span className="bet-label">Amount:</span>
                    <span className="bet-value">₹{bet.amount}</span>
                  </div>
                  {bet.status === 'Win' && (
                    <div className="bet-detail win">
                      <span className="bet-label">Won:</span>
                      <span className="bet-value win-amount">+₹{bet.payoutAmount}</span>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </Layout>
  );
}
