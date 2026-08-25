import { initializeApp, getApps, getApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

// Firebase configuration (provided). No extra integrations / storage used.
const firebaseConfig = {
  apiKey: "AIzaSyAgdYC73Uzz9J1aSgRPeQGaOrNU43HfxtY",
  authDomain: "first-project-a3657.firebaseapp.com",
  projectId: "first-project-a3657",
  storageBucket: "first-project-a3657.firebasestorage.app",
  messagingSenderId: "142333353184",
  appId: "1:142333353184:web:e4db9810da852176a80485",
  measurementId: "G-F68EK1CYH3"
};

const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();

export const auth = getAuth(app);
export const db = getFirestore(app);
export default app;
