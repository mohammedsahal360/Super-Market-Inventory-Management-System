// src/firebase.js
import { initializeApp } from "firebase/app";
import {
  getAuth,
  GoogleAuthProvider,
  setPersistence,
  browserLocalPersistence,
  signInWithRedirect,
  getRedirectResult,
  signOut,
  onAuthStateChanged,
} from "firebase/auth";

const firebaseConfig = {
  apiKey: "AIzaSyBHKalTo72jIbO9ZhHrT-UiFaLSnQSZXpE",
  authDomain: "wani-s-mart-software.firebaseapp.com", 
  projectId: "wani-s-mart-software",
  storageBucket: "wani-s-mart-software.firebasestorage.app",
  messagingSenderId: "1078234780835",
  appId: "1:1078234780835:web:a2cbd478fa53aa5ecedb16",
  measurementId: "G-P36BQV4ME2"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// ✅ Auth configuration
const auth = getAuth(app);
const provider = new GoogleAuthProvider();

// ✅ Force persistent session so reload doesn’t log out
setPersistence(auth, browserLocalPersistence);

export { auth, provider, signInWithRedirect, getRedirectResult, signOut, onAuthStateChanged };
