import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { db, ref, onValue } from '../firebase';
import Layout from '../components/Layout';
import Timer from '../components/Timer';
import BettingPanel from '../components/BettingPanel';
import ResultHistory from '../components/ResultHistory';
import WinPopup from '../components/WinPopup';

export default function HomePage() {
  const { user, reloadUser } = useAuth();
  const [currentPeriod, setCurrentPeriod] = useState('');
  const [bettingBlocked, setBettingBlocked] = useState(false);
  const [winAmount, setWinAmount] = useState(null);
  const [balance, setBalance] = useState(0);

  useEffect(() => {
    if (!user) return;
    const balRef = ref(db, `Users/${user.firebaseKey}/walletBalance`);
    const unsub = onValue(balRef, (snap) => {
      setBalance(snap.val() || 0);
    });
    return () => unsub();
  }, [user]);

  function handleResultRelease(period, result) {
    setTimeout(() => {
      reloadUser().then(() => {
        checkUserWin(period);
      });
    }, 1500);
  }

  async function checkUserWin(period) {
    if (!user) return;
    const betsRef = ref(db, 'Bets');

    const unsub = onValue(betsRef, (snap) => {
      if (!snap.exists()) return;
      const bets = snap.val();
      let totalWin = 0;
      for (const id in bets) {
        const bet = bets[id];
        if (bet.userUid === user.uid && bet.periodId === period && bet.status === 'Win') {
          totalWin += bet.payoutAmount;
        }
      }
      if (totalWin > 0) {
        setWinAmount(totalWin);
      }
      unsub();
    }, { onlyOnce: true });
  }

  return (
    <Layout>
      <div className="home-page">
        <div className="wallet-bar">
          <div className="wallet-info">
            <span className="wallet-label">Balance</span>
            <span className="wallet-amount">₹{balance.toFixed(2)}</span>
          </div>
          <div className="wallet-uid">
            UID: {user?.uid}
          </div>
        </div>

        <Timer
          onPeriodChange={setCurrentPeriod}
          onBettingBlocked={setBettingBlocked}
          onResultRelease={handleResultRelease}
        />

        <BettingPanel
          periodId={currentPeriod}
          blocked={bettingBlocked}
          onBetPlaced={() => reloadUser()}
        />

        <ResultHistory />

        {winAmount && (
          <WinPopup
            amount={winAmount}
            onClose={() => setWinAmount(null)}
          />
        )}
      </div>
    </Layout>
  );
}
