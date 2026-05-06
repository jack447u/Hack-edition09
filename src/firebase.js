import { initializeApp } from 'firebase/app';
import { getDatabase, ref, onValue, set, get, push, update, serverTimestamp, runTransaction } from 'firebase/database';

const firebaseConfig = {
  apiKey: "AIzaSyDlh18n0phVM6LqT54QvzpRKPYaJEGzw38",
  databaseURL: "https://gold-win-172c1-default-rtdb.firebaseio.com",
  projectId: "gold-win-172c1",
  storageBucket: "gold-win-172c1.firebasestorage.app",
  messagingSenderId: "120554114014",
  appId: "1:120554114014:android:79f2e7274841d700b5ab4f"
};

const app = initializeApp(firebaseConfig);
const db = getDatabase(app);

export { db, ref, onValue, set, get, push, update, serverTimestamp, runTransaction };
export default app;
