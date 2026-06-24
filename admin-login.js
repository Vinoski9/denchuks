// ── ADMIN-LOGIN.JS ──
import { auth, db } from '../js/firebase.js';
import { doc, getDoc } from "https://www.gstatic.com/firebasejs/11.1.0/firebase-firestore.js";
import { signInWithEmailAndPassword, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/11.1.0/firebase-auth.js";

// ── CHECK IF ALREADY LOGGED IN ──
onAuthStateChanged(auth, async (user) => {
  if (user) {
    // Check if user has admin role
    try {
      const userDoc = await getDoc(doc(db, 'users', user.uid));
      const userData = userDoc.data();
      if (userData?.role === 'admin') {
        window.location.href = 'index.html';
      } else {
        // User exists but not admin — sign out
        await signOut(auth);
      }
    } catch (err) {
      console.error('Error checking admin status:', err);
    }
  }
});

// ── LOGIN BUTTON ──
document.getElementById('admin-login-btn').addEventListener('click', async () => {
  const email = document.getElementById('admin-email').value.trim();
  const password = document.getElementById('admin-password').value;
  const error = document.getElementById('admin-login-error');

  if (!email || !password) {
    error.textContent = 'Please fill in all fields.';
    return;
  }

  try {
    // Sign in the user
    const cred = await signInWithEmailAndPassword(auth, email, password);
    const user = cred.user;

    // Check if user has admin role in Firestore
    const userDoc = await getDoc(doc(db, 'users', user.uid));
    const userData = userDoc.data();

    if (userData?.role !== 'admin') {
      // User is not an admin — sign out and show error
      await signOut(auth);
      error.textContent = 'Access denied. Admin only.';
      return;
    }

    // User is admin — redirect to admin panel
    window.location.href = 'index.html';

  } catch (err) {
    error.textContent = 'Invalid email or password.';
  }
});