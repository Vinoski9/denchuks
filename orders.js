// ── ORDERS.JS ──
import { db, auth } from '/js/firebase.js';
import { collection, query, where, orderBy, getDocs } from "https://www.gstatic.com/firebasejs/11.1.0/firebase-firestore.js";
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/11.1.0/firebase-auth.js";

function formatPrice(amount) {
  return '₦' + amount.toLocaleString('en-NG');
}

function formatDate(isoString) {
  return new Date(isoString).toLocaleDateString('en-NG', {
    year: 'numeric', month: 'short', day: 'numeric',
    hour: '2-digit', minute: '2-digit'
  });
}

function getStatusClass(status) {
  switch (status?.toLowerCase()) {
    case 'delivered': return 'status--delivered';
    case 'processing': return 'status--processing';
    case 'shipped': return 'status--shipped';
    case 'cancelled': return 'status--cancelled';
    default: return 'status--pending';
  }
}

async function loadOrders(user) {
  const container = document.getElementById('orders-container');

  try {
    const q = query(
      collection(db, 'orders'),
      where('userId', '==', user.uid)
    );
    const snapshot = await getDocs(q);
    const orders = [];
    snapshot.forEach(doc => orders.push({ id: doc.id, ...doc.data() }));

    if (orders.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <span class="material-symbols-outlined" style="font-size:3rem;color:var(--color-text-muted)">receipt_long</span>
          <p>You haven't placed any orders yet.</p>
          <a href="catalog.html" class="btn btn--primary">Start Shopping</a>
        </div>
      `;
      return;
    }

    // Sort by date newest first
    orders.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    container.innerHTML = orders.map(order => `
      <div class="order-card">
        <div class="order-card__header">
          <div>
            <p class="order-card__id">Order ID: <strong>${order.orderId}</strong></p>
            <p class="order-card__date">${formatDate(order.createdAt)}</p>
          </div>
          <span class="status-badge ${getStatusClass(order.status)}">${order.status || 'Pending'}</span>
        </div>
        <div class="order-card__items">
          ${order.cart.map(item => `
            <div class="order-card__item">
              <span>${item.name} x${item.quantity}</span>
              <span>${formatPrice(item.price * item.quantity)}</span>
            </div>
          `).join('')}
        </div>
        <div class="order-card__footer">
          <span class="order-card__total">Total: <strong>${formatPrice(order.total)}</strong></span>
         <a href="tracker.html?id=${order.orderId}" class="btn btn--outline btn--sm">Track Order</a>
<a href="receipt.html?id=${order.orderId}" class="btn btn--outline btn--sm">View Receipt</a>
        </div>
      </div>
    `).join('');

  } catch (err) {
    console.error(err);
    container.innerHTML = '<p class="loading-text">Failed to load orders.</p>';
  }
}

onAuthStateChanged(auth, (user) => {
  const container = document.getElementById('orders-container');
  if (user) {
    loadOrders(user);
  } else {
    container.innerHTML = `
      <div class="empty-state">
        <span class="material-symbols-outlined" style="font-size:3rem;color:var(--color-text-muted)">lock</span>
        <p>Please sign in to view your orders.</p>
      </div>
    `;
  }
});