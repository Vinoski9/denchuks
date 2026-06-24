// ── FIREBASE.JS ──

import { initializeApp } from "https://www.gstatic.com/firebasejs/11.1.0/firebase-app.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/11.1.0/firebase-firestore.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/11.1.0/firebase-auth.js";

const firebaseConfig = {
  apiKey: "AIzaSyC1nRU-AeD9ectmnj2e2zXAxa_YrGBx-uM",
  authDomain: "denchuks-enterprise.firebaseapp.com",
  projectId: "denchuks-enterprise",
  storageBucket: "denchuks-enterprise.firebasestorage.app",
  messagingSenderId: "686008936789",
  appId: "1:686008936789:web:f154d1ad6c15b79242a7dc"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize services
const db = getFirestore(app);
const auth = getAuth(app);

// Cloudinary config (replaces Firebase Storage)
const cloudinaryConfig = {
  cloudName: "daej6yvqn",
  uploadPreset: "bcjzrr14",
  apiKey: "147897174416543"
};

// Export for use in other files
export { db, auth, cloudinaryConfig };