import { useState, useEffect, useRef } from 'react';
import { db, ref, onValue, get, set, update } from '../firebase';
import { generatePeriodId, FALLBACK_SEQUENCE, getBigSmallForNumber, getColorForNumber, BET_BLOCK_SECONDS, PAYOUTS } from '../utils/constants';

export default function Timer({ onPeriodChange, onBettingBlocked, onResultRelease }) {
  const [timeLeft, setTimeLeft] = useState(60);
  const [periodId, setPeriodId] = useState('');
  const [serverOffset, setServerOffset] = useState(0);
  const fallbackIndexRef = useRef(0);
  const fallbackReverseRef = useRef(false);
  const processingRef = useRef(false);
  const lastProcessedRef = useRef('');

  useEffect(() => {
    const offsetRef = ref(db, '.info/serverTimeOffset');
    const unsub = onValue(offsetRef, (snap) => {
      setServerOffset(snap.val() || 0);
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    const resultsRef = ref(db, 'Results');
    const unsub = onValue(resultsRef, (snap) => {
      if (!snap.exists()) return;
      const data = snap.val();
      const keys = Object.keys(data);
      const latestPeriod = keys[keys.length - 1];
      if (latestPeriod && latestPeriod !== lastProcessedRef.current) {
        lastProcessedRef.current = latestPeriod;
        if (onResultRelease) onResultRelease(latestPeriod, data[latestPeriod]);
      }
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    const interval = setInterval(() => {
      const now = new Date(Date.now() + serverOffset);
      const secondsIntoMinute = now.getUTCSeconds();
      const remaining = 59 - secondsIntoMinute;
      setTimeLeft(remaining);

      const currentPeriod = generatePeriodId(now);
      if (currentPeriod !== periodId) {
        setPeriodId(currentPeriod);
        if (onPeriodChange) onPeriodChange(currentPeriod);
      }

      if (remaining <= BET_BLOCK_SECONDS) {
        if (onBettingBlocked) onBettingBlocked(true);
      } else {
        if (onBettingBlocked) onBettingBlocked(false);
      }

      if (remaining === 0 && currentPeriod && lastProcessedRef.current !== currentPeriod) {
        processResult(currentPeriod);
      }
    }, 200);

    return () => clearInterval(interval);
  }, [serverOffset, periodId]);

  async function processResult(period) {
    if (processingRef.current) return;
    if (lastProcessedRef.current === period) return;
    processingRef.current = true;
    lastProcessedRef.current = period;

    try {
      const existingRef = ref(db, `Results/${period}`);
      const existingSnap = await get(existingRef);
      if (existingSnap.exists()) {
        if (onResultRelease) onResultRelease(period, existingSnap.val());
        return;
      }

      const seq = FALLBACK_SEQUENCE;
      let idx = fallbackIndexRef.current;
      let resultNumber;
      if (fallbackReverseRef.current) {
        resultNumber = seq[seq.length - 1 - (idx % seq.length)];
      } else {
        resultNumber = seq[idx % seq.length];
      }
      idx++;
      if (idx >= seq.length) {
        idx = 0;
        fallbackReverseRef.current = !fallbackReverseRef.current;
      }
      fallbackIndexRef.current = idx;

      const colors = getColorForNumber(resultNumber);
      const resultColor = colors[0];
      const resultBigSmall = getBigSmallForNumber(resultNumber);

      const resultData = {
        number: resultNumber,
        color: resultColor,
        bigSmall: resultBigSmall,
        timestamp: Date.now(),
      };

      await set(existingRef, resultData);
      await processPayouts(period, resultData);

      if (onResultRelease) onResultRelease(period, resultData);
    } catch (e) {
      console.error('Error processing result:', e);
    } finally {
      processingRef.current = false;
    }
  }

  async function processPayouts(period, result) {
    try {
      const betsSnap = await get(ref(db, 'Bets'));
      if (!betsSnap.exists()) return;

      const bets = betsSnap.val();
      const updates = {};
      const userWinnings = {};

      for (const betId in bets) {
        const bet = bets[betId];
        if (bet.periodId !== period || bet.status !== 'Pending') continue;

        let won = false;
        let multiplier = 1;

        if (bet.selectionType === 'number') {
          won = bet.selectionValue === result.number;
          multiplier = PAYOUTS.number;
        } else if (bet.selectionType === 'color') {
          const numColors = getColorForNumber(result.number);
          won = numColors.includes(bet.selectionValue);
          if (won && numColors.length > 1) {
            multiplier = PAYOUTS.color / numColors.length;
          } else {
            multiplier = PAYOUTS.color;
          }
        } else if (bet.selectionType === 'bigSmall') {
          won = bet.selectionValue === result.bigSmall;
          multiplier = PAYOUTS.bigSmall;
        }

        const payout = won ? Math.floor(bet.amount * multiplier * 100) / 100 : 0;

        updates[`Bets/${betId}/status`] = won ? 'Win' : 'Lose';
        updates[`Bets/${betId}/payoutAmount`] = payout;
        updates[`Bets/${betId}/multiplier`] = multiplier;

        if (won && payout > 0) {
          if (!userWinnings[bet.userUid]) userWinnings[bet.userUid] = 0;
          userWinnings[bet.userUid] += payout;
        }
      }

      for (const uid in userWinnings) {
        const userKey = `user_${uid}`;
        const balRef = ref(db, `Users/${userKey}/walletBalance`);
        const userSnap = await get(balRef);
        if (userSnap.exists()) {
          updates[`Users/${userKey}/walletBalance`] = Math.round((userSnap.val() + userWinnings[uid]) * 100) / 100;
        }
      }

      if (Object.keys(updates).length > 0) {
        await update(ref(db), updates);
      }
    } catch (e) {
      console.error('Error processing payouts:', e);
    }
  }

  const minutes = Math.floor(timeLeft / 60);
  const seconds = timeLeft % 60;

  return (
    <div className="timer-container">
      <div className="timer-period">
        <span className="period-label">Period</span>
        <span className="period-id">{periodId}</span>
      </div>
      <div className="timer-display">
        <div className={`timer-circle ${timeLeft <= BET_BLOCK_SECONDS ? 'blocked' : ''}`}>
          <span className="timer-text">
            {String(minutes).padStart(2, '0')}:{String(seconds).padStart(2, '0')}
          </span>
        </div>
      </div>
      {timeLeft <= BET_BLOCK_SECONDS && (
        <div className="betting-closed">Betting Closed</div>
      )}
    </div>
  );
}
