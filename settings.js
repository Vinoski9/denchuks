// ── SETTINGS.JS ──
import { db, auth } from '/js/firebase.js';
import { doc, getDoc, setDoc } from "https://www.gstatic.com/firebasejs/11.1.0/firebase-firestore.js";
import { onAuthStateChanged, updatePassword, updateEmail, reauthenticateWithCredential, EmailAuthProvider } from "https://www.gstatic.com/firebasejs/11.1.0/firebase-auth.js";

function renderSettings(user, profile) {
  const container = document.getElementById('settings-container');
  container.innerHTML = `
    <div class="settings-card">
      <h3>Profile Information</h3>
      <div class="form-group">
        <label>Full Name</label>
        <input type="text" id="settings-name" value="${profile?.name || ''}" placeholder="Your full name" />
      </div>
      <div class="form-group">
        <label>Phone Number</label>
        <input type="tel" id="settings-phone" value="${profile?.phone || ''}" placeholder="e.g. 08012345678" />
      </div>
      <div class="form-group">
        <label>Email Address</label>
        <input type="email" id="settings-email" value="${user.email || ''}" placeholder="your@email.com" />
      </div>
      <p class="settings__msg" id="profile-msg"></p>
      <button class="btn btn--primary" id="save-profile-btn">Save Changes</button>
    </div>

    <div class="settings-card">
      <h3>Change Password</h3>
      <div class="form-group">
        <label>Current Password</label>
        <input type="password" id="current-password" placeholder="Your current password" />
      </div>
      <div class="form-group">
        <label>New Password</label>
        <input type="password" id="new-password" placeholder="New password" />
      </div>
      <div class="form-group">
        <label>Confirm New Password</label>
        <input type="password" id="confirm-password" placeholder="Confirm new password" />
      </div>
      <p class="settings__msg" id="password-msg"></p>
      <button class="btn btn--primary" id="save-password-btn">Update Password</button>
    </div>
  `;

  // Save profile
  document.getElementById('save-profile-btn').addEventListener('click', async () => {
    const name = document.getElementById('settings-name').value.trim();
    const phone = document.getElementById('settings-phone').value.trim();
    const email = document.getElementById('settings-email').value.trim();
    const msg = document.getElementById('profile-msg');

    try {
      await setDoc(doc(db, 'users', user.uid), { name, phone, email }, { merge: true });
      msg.style.color = 'green';
      msg.textContent = 'Profile updated successfully.';
    } catch (err) {
      msg.style.color = 'red';
      msg.textContent = 'Failed to update profile.';
    }
  });

  // Change password
  document.getElementById('save-password-btn').addEventListener('click', async () => {
    const current = document.getElementById('current-password').value;
    const newPass = document.getElementById('new-password').value;
    const confirm = document.getElementById('confirm-password').value;
    const msg = document.getElementById('password-msg');

    if (!current || !newPass || !confirm) { msg.style.color = 'red'; msg.textContent = 'Please fill in all fields.'; return; }
    if (newPass !== confirm) { msg.style.color = 'red'; msg.textContent = 'Passwords do not match.'; return; }
    if (newPass.length < 6) { msg.style.color = 'red'; msg.textContent = 'Password must be at least 6 characters.'; return; }

    try {
      const credential = EmailAuthProvider.credential(user.email, current);
      await reauthenticateWithCredential(user, credential);
      await updatePassword(user, newPass);
      msg.style.color = 'green';
      msg.textContent = 'Password updated successfully.';
      document.getElementById('current-password').value = '';
      document.getElementById('new-password').value = '';
      document.getElementById('confirm-password').value = '';
    } catch (err) {
      msg.style.color = 'red';
      msg.textContent = 'Current password is incorrect.';
    }
  });
}

onAuthStateChanged(auth, async (user) => {
  const container = document.getElementById('settings-container');
  if (user) {
    renderSettings(user, {});
    try {
      const docSnap = await getDoc(doc(db, 'users', user.uid));
      const profile = docSnap.exists() ? docSnap.data() : {};
      if (profile.name) document.getElementById('settings-name').value = profile.name;
      if (profile.phone) document.getElementById('settings-phone').value = profile.phone;
    } catch (err) {
      console.error(err);
    }
  } else {
    container.innerHTML = `
      <div class="empty-state">
        <span class="material-symbols-outlined" style="font-size:3rem;color:var(--color-text-muted)">lock</span>
        <p>Please sign in to access settings.</p>
      </div>
    `;
  }
});