import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, browserLocalPersistence, initializeAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';
import { Capacitor } from '@capacitor/core';

// ============================================
// FEATURE FLAG: Set to false for local testing
// ============================================
const USE_FIREBASE = true;

const firebaseConfig = {
    apiKey: "AIzaSyBnMmwDRvSPxPs_oEODnDrC-heP117ugW8",
    authDomain: "vehicle-management-50e0a.firebaseapp.com",
    projectId: "vehicle-management-50e0a",
    storageBucket: "vehicle-management-50e0a.firebasestorage.app",
    messagingSenderId: "528446435084",
    appId: "1:528446435084:web:1629b23885d2e864eaa329"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize services - Standard Pattern
export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);
export const googleProvider = new GoogleAuthProvider();

export default app;
