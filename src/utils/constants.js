export const COLORS = {
  bg: '#FFFDE7',
  bgDark: '#FFF9C4',
  gold: '#D4AF37',
  goldLight: '#FFD700',
  goldDark: '#B8860B',
  cardBg: '#FFFFFF',
  textDark: '#333333',
  textMuted: '#777777',
  green: '#4CAF50',
  red: '#F44336',
  violet: '#9C27B0',
  pending: '#FF9800',
  success: '#4CAF50',
  border: '#E0D68A',
};

export const PAYOUTS = {
  color: 1.96,
  bigSmall: 1.96,
  number: 9,
};

export const FALLBACK_SEQUENCE = [1, 2, 9, 4, 3, 7, 6, 5, 0, 8];

export const UPI_ID = 'jack8812@ibl';

export const TELEGRAM_SUPPORT = '@costomerservice447';

export const DEPOSIT_MIN = 100;
export const DEPOSIT_MAX = 100000;
export const WITHDRAW_MIN = 110;
export const WITHDRAW_MAX = 50000;
export const WITHDRAW_DAILY_LIMIT = 3;
export const REGISTRATION_BONUS = 7;
export const BET_BLOCK_SECONDS = 5;

export const NUMBER_COLORS = {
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

export function getColorForNumber(num) {
  return NUMBER_COLORS[num] || ['red'];
}

export function getBigSmallForNumber(num) {
  return num >= 5 ? 'big' : 'small';
}

export function generatePeriodId(date) {
  const d = date || new Date();
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  const h = String(d.getUTCHours()).padStart(2, '0');
  const min = String(d.getUTCMinutes()).padStart(2, '0');
  return `${y}${m}${day}${h}${min}`;
}
