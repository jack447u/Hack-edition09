import { createContext, useContext, useState, useEffect } from 'react';
import { db, ref, get, set, update, runTransaction } from '../firebase';
import CryptoJS from 'crypto-js';
import { REGISTRATION_BONUS } from '../utils/constants';

const AuthContext = createContext(null);

export function useAuth() {
  return useContext(AuthContext);
}

function hashPassword(password) {
  return CryptoJS.SHA256(password).toString();
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const saved = localStorage.getItem('goldwin_user');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        refreshUser(parsed.firebaseKey).then((u) => {
          if (u) {
            setUser(u);
          } else {
            localStorage.removeItem('goldwin_user');
          }
          setLoading(false);
        });
      } catch {
        localStorage.removeItem('goldwin_user');
        setLoading(false);
      }
    } else {
      setLoading(false);
    }
  }, []);

  async function refreshUser(firebaseKey) {
    try {
      const snap = await get(ref(db, `Users/${firebaseKey}`));
      if (snap.exists()) {
        return { ...snap.val(), firebaseKey };
      }
    } catch (e) {
      console.error('Error refreshing user:', e);
    }
    return null;
  }

  async function register(phone, password, invitationCode) {
    const usersRef = ref(db, 'Users');
    const usersSnap = await get(usersRef);
    if (usersSnap.exists()) {
      const users = usersSnap.val();
      for (const key in users) {
        if (users[key].phone === phone) {
          throw new Error('Phone number already registered');
        }
      }
    }

    let validInvite = false;
    if (invitationCode && invitationCode.trim()) {
      if (usersSnap.exists()) {
        const users = usersSnap.val();
        for (const key in users) {
          if (users[key].invitationCode === invitationCode.trim()) {
            validInvite = true;
            break;
          }
        }
      }
      if (!validInvite) {
        throw new Error('Invalid invitation code');
      }
    }

    const counterRef = ref(db, 'uidCounter');
    let newUid;

    await runTransaction(counterRef, (current) => {
      newUid = current || 1000;
      return newUid + 1;
    });

    const ownInviteCode = 'GW' + newUid + Math.random().toString(36).substring(2, 6).toUpperCase();

    const userData = {
      phone,
      passwordHash: hashPassword(password),
      uid: newUid,
      invitationCode: ownInviteCode,
      walletBalance: validInvite ? REGISTRATION_BONUS : 0,
      bankDetailsSaved: false,
      bankDetails: { name: '', account: '', ifsc: '' },
      createdAt: Date.now(),
    };

    const newUserRef = ref(db, `Users/user_${newUid}`);
    await set(newUserRef, userData);

    return { ...userData, firebaseKey: `user_${newUid}` };
  }

  async function login(phone, password) {
    const usersSnap = await get(ref(db, 'Users'));
    if (!usersSnap.exists()) throw new Error('Invalid credentials');

    const users = usersSnap.val();
    const hashed = hashPassword(password);

    for (const key in users) {
      if (users[key].phone === phone && users[key].passwordHash === hashed) {
        const userData = { ...users[key], firebaseKey: key };
        setUser(userData);
        localStorage.setItem('goldwin_user', JSON.stringify(userData));
        return userData;
      }
    }
    throw new Error('Invalid phone number or password');
  }

  async function resetPassword(phone, oldPassword, newPassword) {
    const usersSnap = await get(ref(db, 'Users'));
    if (!usersSnap.exists()) throw new Error('User not found');

    const users = usersSnap.val();
    const oldHash = hashPassword(oldPassword);

    for (const key in users) {
      if (users[key].phone === phone && users[key].passwordHash === oldHash) {
        await update(ref(db, `Users/${key}`), {
          passwordHash: hashPassword(newPassword),
        });
        return true;
      }
    }
    throw new Error('Invalid phone number or old password');
  }

  function logout() {
    setUser(null);
    localStorage.removeItem('goldwin_user');
  }

  async function reloadUser() {
    if (user?.firebaseKey) {
      const u = await refreshUser(user.firebaseKey);
      if (u) {
        setUser(u);
        localStorage.setItem('goldwin_user', JSON.stringify(u));
      }
    }
  }

  const value = {
    user,
    loading,
    register,
    login,
    logout,
    resetPassword,
    reloadUser,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
