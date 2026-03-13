import { initializeApp, getApps, getApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyDxc_-1eUqr-otWjmDn8K6FDvkCLXtvQIg",
  authDomain: "sheltr-38fc7.firebaseapp.com",
  projectId: "sheltr-38fc7",
  storageBucket: "sheltr-38fc7.firebasestorage.app",
  messagingSenderId: "773319486629",
  appId: "1:773319486629:web:13e454846da65f4001f14c"
};

// サーバーサイドでの二重初期化を防ぐ設定
const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();
const db = getFirestore(app);

export { db };