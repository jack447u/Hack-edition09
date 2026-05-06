const functions = require('firebase-functions');
const admin = require('firebase-admin');
admin.initializeApp();

const db = admin.database();

const FALLBACK_SEQUENCE = [1, 2, 9, 4, 3, 7, 6, 5, 0, 8];

const NUMBER_COLORS = {
  0: ['red', 'violet'],
  1: ['green'],
  2: ['red'],
  3: ['green'],
  4: ['red'],
  5: ['green', 'violet'],
  6: ['red'],
  7: ['green'],
  8: ['red'],
  9: ['green'],
};

const PAYOUTS = {
  color: 1.96,
  bigSmall: 1.96,
  number: 9,
};

function generatePeriodId(date) {
  const d = date || new Date();
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  const h = String(d.getUTCHours()).padStart(2, '0');
  const min = String(d.getUTCMinutes()).padStart(2, '0');
  return `${y}${m}${day}${h}${min}`;
}

function getBigSmallForNumber(num) {
  return num >= 5 ? 'big' : 'small';
}

// Scheduled function: runs every minute to process results
exports.processGameResult = functions.pubsub
  .schedule('every 1 minutes')
  .onRun(async () => {
    const now = new Date();
    // Process the previous minute's period
    const prevMinute = new Date(now.getTime() - 60000);
    const periodId = generatePeriodId(prevMinute);

    // Check if result already exists
    const existingResult = await db.ref(`Results/${periodId}`).get();
    if (existingResult.exists()) return null;

    // Check admin predicted result
    const adminSnap = await db.ref(`AdminPredictedResults/${periodId}`).get();

    let resultNumber, resultColor, resultBigSmall;

    if (adminSnap.exists()) {
      const adminResult = adminSnap.val();
      resultNumber = adminResult.number;
      resultColor = adminResult.color;
      resultBigSmall = adminResult.bigSmall;
      await db.ref(`AdminPredictedResults/${periodId}`).remove();
    } else {
      // Fallback sequence
      const counterSnap = await db.ref('FallbackCounter').get();
      let counter = counterSnap.exists() ? counterSnap.val() : { index: 0, reverse: false };

      const seq = FALLBACK_SEQUENCE;
      const idx = counter.index % seq.length;

      if (counter.reverse) {
        resultNumber = seq[seq.length - 1 - idx];
      } else {
        resultNumber = seq[idx];
      }

      let newIndex = counter.index + 1;
      let newReverse = counter.reverse;
      if (newIndex >= seq.length) {
        newIndex = 0;
        newReverse = !newReverse;
      }
      await db.ref('FallbackCounter').set({ index: newIndex, reverse: newReverse });

      const colors = NUMBER_COLORS[resultNumber];
      resultColor = colors[0];
      resultBigSmall = getBigSmallForNumber(resultNumber);
    }

    const resultData = {
      number: resultNumber,
      color: resultColor,
      bigSmall: resultBigSmall,
      timestamp: admin.database.ServerValue.TIMESTAMP,
    };

    await db.ref(`Results/${periodId}`).set(resultData);

    // Process payouts
    const betsSnap = await db.ref('Bets')
      .orderByChild('periodId')
      .equalTo(periodId)
      .get();

    if (!betsSnap.exists()) return null;

    const bets = betsSnap.val();
    const updates = {};
    const userWinnings = {};

    for (const betId in bets) {
      const bet = bets[betId];
      if (bet.status !== 'Pending') continue;

      let won = false;
      let multiplier = 1;

      if (bet.selectionType === 'number') {
        won = bet.selectionValue === resultNumber;
        multiplier = PAYOUTS.number;
      } else if (bet.selectionType === 'color') {
        const numColors = NUMBER_COLORS[resultNumber];
        won = numColors.includes(bet.selectionValue);
        multiplier = won && numColors.length > 1
          ? PAYOUTS.color / numColors.length
          : PAYOUTS.color;
      } else if (bet.selectionType === 'bigSmall') {
        won = bet.selectionValue === resultBigSmall;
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

    // Update user balances
    for (const uid in userWinnings) {
      const userKey = `user_${uid}`;
      const balSnap = await db.ref(`Users/${userKey}/walletBalance`).get();
      if (balSnap.exists()) {
        const newBal = Math.round((balSnap.val() + userWinnings[uid]) * 100) / 100;
        updates[`Users/${userKey}/walletBalance`] = newBal;
      }
    }

    if (Object.keys(updates).length > 0) {
      await db.ref().update(updates);
    }

    return null;
  });

// Update current period info
exports.updateCurrentPeriod = functions.pubsub
  .schedule('every 1 minutes')
  .onRun(async () => {
    const now = new Date();
    const periodId = generatePeriodId(now);
    const startTimestamp = new Date(
      now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(),
      now.getUTCHours(), now.getUTCMinutes(), 0
    ).getTime();

    await db.ref('CurrentPeriod').set({
      periodId,
      startTimestamp,
      endTimestamp: startTimestamp + 60000,
      status: 'running',
    });

    return null;
  });
