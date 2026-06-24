// ── UI.JS — Side Nav + Modals (Light Theme Only) ──
import { auth, db } from '/js/firebase.js';
import { 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  sendPasswordResetEmail, 
  signOut, 
  onAuthStateChanged 
} from "https://www.gstatic.com/firebasejs/11.1.0/firebase-auth.js";
import { doc, setDoc, getDoc } from "https://www.gstatic.com/firebasejs/11.1.0/firebase-firestore.js";

// ── SIDE NAV ──
const hamburger = document.getElementById('hamburger-btn');
const sidenav = document.getElementById('sidenav');
const sidenavOverlay = document.getElementById('sidenav-overlay');
const sidenavClose = document.getElementById('sidenav-close');
const sidenavSignin = document.getElementById('sidenav-signin-btn');

function openSideNav() {
  if (sidenav) sidenav.classList.add('open');
  if (sidenavOverlay) sidenavOverlay.classList.add('open');
  document.body.style.overflow = 'hidden';
}

function closeSideNav() {
  if (sidenav) sidenav.classList.remove('open');
  if (sidenavOverlay) sidenavOverlay.classList.remove('open');
  document.body.style.overflow = '';
}

if (hamburger) hamburger.addEventListener('click', openSideNav);
if (sidenavClose) sidenavClose.addEventListener('click', closeSideNav);
if (sidenavOverlay) sidenavOverlay.addEventListener('click', closeSideNav);

if (sidenavSignin) {
  sidenavSignin.addEventListener('click', () => {
    closeSideNav();
    setTimeout(() => openModal('signin-modal'), 300);
  });
}

// ── MODALS ──
const modalOverlay = document.getElementById('modal-overlay');

function openModal(id) {
  closeAllModals();
  const modal = document.getElementById(id);
  if (modal) modal.classList.add('open');
  if (modalOverlay) modalOverlay.classList.add('open');
  document.body.style.overflow = 'hidden';
}

function closeAllModals() {
  ['signin-modal', 'signup-modal', 'forgot-modal'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.classList.remove('open');
  });
  if (modalOverlay) modalOverlay.classList.remove('open');
  document.body.style.overflow = '';
}

// Close buttons
const closeSignin = document.getElementById('close-signin');
const closeSignup = document.getElementById('close-signup');
const closeForgot = document.getElementById('close-forgot');

if (closeSignin) closeSignin.addEventListener('click', closeAllModals);
if (closeSignup) closeSignup.addEventListener('click', closeAllModals);
if (closeForgot) closeForgot.addEventListener('click', closeAllModals);
if (modalOverlay) modalOverlay.addEventListener('click', closeAllModals);

// Switch between modals
const goToSignup = document.getElementById('go-to-signup');
const goToSignin = document.getElementById('go-to-signin');
const forgotLink = document.getElementById('forgot-password-link');
const goToSigninFromForgot = document.getElementById('go-to-signin-from-forgot');

if (goToSignup) goToSignup.addEventListener('click', (e) => { e.preventDefault(); openModal('signup-modal'); });
if (goToSignin) goToSignin.addEventListener('click', (e) => { e.preventDefault(); openModal('signin-modal'); });
if (forgotLink) forgotLink.addEventListener('click', (e) => { e.preventDefault(); openModal('forgot-modal'); });
if (goToSigninFromForgot) goToSigninFromForgot.addEventListener('click', (e) => { e.preventDefault(); openModal('signin-modal'); });

// ── AUTH BUTTONS ──
const signinBtn = document.getElementById('signin-btn');
const signupBtn = document.getElementById('signup-btn');
const forgotBtn = document.getElementById('forgot-btn');

if (signinBtn) {
  signinBtn.addEventListener('click', async () => {
    const email = document.getElementById('signin-email').value.trim();
    const password = document.getElementById('signin-password').value;
    const error = document.getElementById('signin-error');
    if (!email || !password) { error.textContent = 'Please fill in all fields.'; return; }
    try {
      await signInWithEmailAndPassword(auth, email, password);
      closeAllModals();
    } catch (err) {
      error.textContent = 'Invalid email or password.';
    }
  });
}

if (signupBtn) {
  signupBtn.addEventListener('click', async () => {
    const name = document.getElementById('signup-name').value.trim();
    const email = document.getElementById('signup-email').value.trim();
    const phone = document.getElementById('signup-phone').value.trim();
    const password = document.getElementById('signup-password').value;
    const error = document.getElementById('signup-error');
    if (!name || !email || !phone || !password) { error.textContent = 'Please fill in all fields.'; return; }
    try {
      const cred = await createUserWithEmailAndPassword(auth, email, password);
      await setDoc(doc(db, 'users', cred.user.uid), {
        name, email, phone,
        role: 'client', // 👈 NEW: Default role for new users
        createdAt: new Date().toISOString()
      });
      closeAllModals();
    } catch (err) {
      error.textContent = err.message;
    }
  });
}

if (forgotBtn) {
  forgotBtn.addEventListener('click', async () => {
    const email = document.getElementById('forgot-email').value.trim();
    const error = document.getElementById('forgot-error');
    const success = document.getElementById('forgot-success');
    if (!email) { error.textContent = 'Please enter your email.'; return; }
    try {
      await sendPasswordResetEmail(auth, email);
      success.textContent = 'Reset link sent! Check your email.';
      error.textContent = '';
    } catch (err) {
      error.textContent = 'Email not found.';
    }
  });
}

// ── AUTH STATE ──
onAuthStateChanged(auth, async (user) => {
  const navbarUser = document.getElementById('navbar-user');
  const sidenavAuth = document.getElementById('sidenav-auth');
  const signedInItems = document.querySelectorAll('.sidenav__signed-in-only');
  const adminLink = document.getElementById('sidenav-admin-link');

  if (user) {
    // ── CHECK IF USER IS ADMIN ──
    let isAdmin = false;
    try {
      const userDoc = await getDoc(doc(db, 'users', user.uid));
      const userData = userDoc.data();
      isAdmin = userData?.role === 'admin';
    } catch (err) {
      console.error('Error checking user role:', err);
    }

    // ── SHOW/HIDE ADMIN LINK ──
    if (adminLink) {
      adminLink.style.display = isAdmin ? 'block' : 'none';
    }

    // ── NAVBAR USER DROPDOWN ──
    if (navbarUser) {
      navbarUser.innerHTML = `
        <div style="position:relative;display:inline-block;">
          <button id="user-menu-btn" style="display:flex;align-items:center;gap:6px;padding:6px 12px;border:1px solid #e5e3dd;border-radius:8px;background:#fff;color:#1a1a1a;font-size:0.85rem;cursor:pointer;font-family:inherit;">
            <span style="font-size:1rem;"><svg xmlns="http://www.w3.org/2000/svg" width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg></span>
            <span>${user.email.split('@')[0]}</span>
            <span style="font-size:0.7rem;">▼</span>
          </button>
          <div id="user-dropdown" style="display:none;position:absolute;right:0;top:calc(100% + 6px);background:#fff;border:1px solid #e5e3dd;border-radius:10px;min-width:180px;padding:6px 0;box-shadow:0 8px 24px rgba(0,0,0,0.1);z-index:500;">
            <p style="padding:8px 16px;font-size:0.8rem;color:#6b6b6b;word-break:break-all;">${user.email}</p>
            <hr style="border:none;border-top:1px solid #e5e3dd;margin:4px 0;">
            ${isAdmin ? `
              <a href="/admin/index.html" style="display:block;padding:8px 16px;font-size:0.85rem;color:#1a1a1a;text-decoration:none;">⚙️ Admin Panel</a>
              <hr style="border:none;border-top:1px solid #e5e3dd;margin:4px 0;">
            ` : ''}
            <button id="desktop-signout-btn" style="display:block;width:100%;padding:8px 16px;font-size:0.85rem;color:#dc2626;background:none;border:none;text-align:left;cursor:pointer;font-family:inherit;">
              <svg xmlns="http://www.w3.org/2000/svg" width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                <polyline points="16 17 21 12 16 7" />
                <line x1="21" x2="9" y1="12" y2="12" />
              </svg> Sign Out
            </button>
          </div>
        </div>
      `;

      // Toggle dropdown
      document.getElementById('user-menu-btn').addEventListener('click', (e) => {
        e.stopPropagation();
        const dd = document.getElementById('user-dropdown');
        dd.style.display = dd.style.display === 'block' ? 'none' : 'block';
      });

      // Close dropdown on click outside
      document.addEventListener('click', () => {
        const dd = document.getElementById('user-dropdown');
        if (dd) dd.style.display = 'none';
      });

      // Sign out
      document.getElementById('desktop-signout-btn').addEventListener('click', () => signOut(auth));
    }

    // ── SIDE NAV ──
    if (sidenavAuth) {
      sidenavAuth.innerHTML = `
        <p style="font-size:0.8rem;color:#6b6b6b;padding:0 0.8rem;word-break:break-all;">${user.email}</p>
        <button class="btn btn--outline" id="signout-btn" style="width:100%;margin-top:0.5rem;">Sign Out</button>
      `;
      document.getElementById('signout-btn').addEventListener('click', () => signOut(auth));
    }

    signedInItems.forEach(el => el.style.display = 'block');

  } else {
    // ── USER IS SIGNED OUT ──
    if (adminLink) adminLink.style.display = 'none';

    if (navbarUser) {
      navbarUser.innerHTML = `<button class="btn btn--outline btn--sm" id="open-signin-btn">Sign In</button>`;
      document.getElementById('open-signin-btn').addEventListener('click', () => openModal('signin-modal'));
    }

    if (sidenavAuth) {
      sidenavAuth.innerHTML = `<button class="btn btn--primary" id="sidenav-signin-btn" style="width:100%;">Sign In</button>`;
      document.getElementById('sidenav-signin-btn').addEventListener('click', () => {
        closeSideNav();
        setTimeout(() => openModal('signin-modal'), 300);
      });
    }

    signedInItems.forEach(el => el.style.display = 'none');
  }
});