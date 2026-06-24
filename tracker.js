// ── TRACKER.JS ──
import { db } from '/js/firebase.js';
import { collection, query, where, getDocs } from "https://www.gstatic.com/firebasejs/11.1.0/firebase-firestore.js";
import { getWhatsAppNumber, buildWhatsAppUrl } from '/js/whatsapp.js';

const STATUS_ORDER = ['Pending', 'Confirmed', 'Processing', 'Shipped', 'Delivered'];

const STATUS_TIMELINE_MAP = {
  'Pending':    'tl-pending',
  'Confirmed':  'tl-confirmed',
  'Processing': 'tl-processing',
  'Shipped':    'tl-shipped',
  'Delivered':  'tl-delivered',
};

const STATUS_BADGE_MAP = {
  'Pending':    'status--pending',
  'Confirmed':  'status--confirmed',
  'Processing': 'status--processing',
  'Shipped':    'status--shipped',
  'Delivered':  'status--delivered',
};

function formatDate(isoString) {
  return new Date(isoString).toLocaleDateString('en-NG', {
    day: 'numeric', month: 'long', year: 'numeric',
  });
}

function formatPriceTracker(amount) {
  return '₦' + amount.toLocaleString('en-NG');
}

function updateTimeline(status) {
  const currentIndex = STATUS_ORDER.indexOf(status);
  STATUS_ORDER.forEach((s, index) => {
    const stepEl = document.getElementById(STATUS_TIMELINE_MAP[s]);
    if (!stepEl) return;
    stepEl.classList.remove('active', 'done');
    if (index < currentIndex) stepEl.classList.add('done');
    else if (index === currentIndex) stepEl.classList.add('active');
  });
}

function displayOrder(order) {
  const result = document.getElementById('tracker-result');
  const c = order.customer;

  document.getElementById('result-order-id').textContent = order.orderId;
  document.getElementById('result-date').textContent = formatDate(order.createdAt);

  const badge = document.getElementById('result-status-badge');
  badge.textContent = order.status;
  badge.className = `status-badge ${STATUS_BADGE_MAP[order.status] || 'status--pending'}`;

  updateTimeline(order.status);

  document.getElementById('result-customer').innerHTML = `
    <p><span style="color:var(--color-text-muted)">Name:</span> ${c.name}</p>
    <p><span style="color:var(--color-text-muted)">Phone:</span> ${c.phone}</p>
    ${c.email ? `<p><span style="color:var(--color-text-muted)">Email:</span> ${c.email}</p>` : ''}
    <p><span style="color:var(--color-text-muted)">Address:</span> ${c.address}</p>
    <p><span style="color:var(--color-text-muted)">Delivery:</span> ${order.deliveryMethod === 'delivery' ? 'Home Delivery' : 'Pickup'}</p>
  `;

  document.getElementById('result-items').innerHTML = order.cart.map(item => `
    <div class="review-item">
      <span class="review-item__name">${item.name}</span>
      <span class="review-item__qty">x${item.quantity}</span>
      <span class="review-item__price">${formatPriceTracker(item.price * item.quantity)}</span>
    </div>
  `).join('');

  document.getElementById('result-total').textContent = formatPriceTracker(order.total);

  // ── BUILD FOLLOW-UP MESSAGE ──
  const followUpMsg = `Hello Denchuks! I'd like to follow up on my order.\n\n🧾 Order ID: *${order.orderId}*\n👤 Name: ${c.name}\n📞 Phone: ${c.phone}\n\nPlease update me on the current status. Thank you!`;

  // ── GET DYNAMIC WHATSAPP NUMBER (LOGISTICS) ──
  getWhatsAppNumber('deliveryLogistics').then(waNumber => {
    const waUrl = buildWhatsAppUrl(waNumber || '2349066000980', followUpMsg);
    const followBtn = document.getElementById('whatsapp-followup-btn');
    if (followBtn) followBtn.href = waUrl;
  }).catch(err => {
    console.error('Failed to get WhatsApp number, using fallback:', err);
    const fallbackUrl = `https://wa.me/2349066000980?text=${encodeURIComponent(followUpMsg)}`;
    const followBtn = document.getElementById('whatsapp-followup-btn');
    if (followBtn) followBtn.href = fallbackUrl;
  });

  // View receipt button
  const receiptBtn = document.getElementById('view-receipt-btn');
  if (receiptBtn) receiptBtn.href = `receipt.html?id=${order.orderId}`;
  
  result.style.display = 'flex';
  result.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

async function trackOrder() {
  const input = document.getElementById('tracker-input').value.trim();
  const error = document.getElementById('tracker-error');
  error.textContent = '';

  if (!input) { error.textContent = 'Please enter your Order ID.'; return; }
  if (!input.startsWith('DCK-') || input.length < 8) {
    error.textContent = 'Invalid Order ID format. It should look like DCK-XXXXXX.';
    return;
  }

  error.textContent = 'Searching...';

  try {
    // Try Firestore first
    const q = query(collection(db, 'orders'), where('orderId', '==', input.toUpperCase().trim()));
    const snapshot = await getDocs(q);

    if (!snapshot.empty) {
      error.textContent = '';
      const order = { id: snapshot.docs[0].id, ...snapshot.docs[0].data() };
      displayOrder(order);
      return;
    }

    // Fallback to localStorage
    const localOrders = JSON.parse(localStorage.getItem('denchuks-orders') || '[]');
    const localOrder = localOrders.find(o => o.orderId === input.toUpperCase().trim());

    if (localOrder) {
      error.textContent = '';
      displayOrder(localOrder);
      return;
    }

    error.textContent = 'No order found with that ID. Please check and try again.';
    document.getElementById('tracker-result').style.display = 'none';

  } catch (err) {
    console.error(err);
    error.textContent = 'Something went wrong. Please try again.';
  }
}

document.getElementById('track-another-btn').addEventListener('click', () => {
  document.getElementById('tracker-input').value = '';
  document.getElementById('tracker-error').textContent = '';
  document.getElementById('tracker-result').style.display = 'none';
  window.scrollTo({ top: 0, behavior: 'smooth' });
});

document.getElementById('track-btn').addEventListener('click', trackOrder);

document.getElementById('tracker-input').addEventListener('keydown', (e) => {
  if (e.key === 'Enter') trackOrder();
});

document.addEventListener('DOMContentLoaded', () => {
  const params = new URLSearchParams(window.location.search);
  const urlOrderId = params.get('id');
  if (urlOrderId) {
    document.getElementById('tracker-input').value = urlOrderId;
    trackOrder();
  }
});