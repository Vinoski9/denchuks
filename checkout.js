// ── CHECKOUT.JS ──
import { db, auth } from '/js/firebase.js';
import { collection, addDoc } from "https://www.gstatic.com/firebasejs/11.1.0/firebase-firestore.js";
import { getCart, getCartTotal, clearCart } from '/js/cart.js';
import { getWhatsAppNumber, buildWhatsAppUrl } from '/js/whatsapp.js';

// ── STATE ──
let orderData = {
  customer: {},
  cart: [],
  total: 0,
  deliveryMethod: 'pickup',
  notes: '',
  orderId: '',
};

// ── GENERATE ORDER ID ──
function generateOrderId() {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let random = '';
  for (let i = 0; i < 6; i++) {
    random += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return `DCK-${random}`;
}

// ── FORMAT PRICE ──
function formatPrice(amount) {
  return '₦' + amount.toLocaleString('en-NG');
}

// ── LOAD MINI SUMMARY ──
function loadMiniSummary() {
  const cart = getCart();
  const miniItems = document.getElementById('mini-summary-items');
  const miniTotal = document.getElementById('mini-summary-total');

  if (cart.length === 0) {
    window.location.href = 'cart.html';
    return;
  }

  miniItems.innerHTML = cart.map(item => `
    <div class="mini-summary-item">
      <div>
        <p class="mini-summary-item__name">${item.name}</p>
        <p class="mini-summary-item__qty">x${item.quantity}</p>
      </div>
      <p class="mini-summary-item__price">${formatPrice(item.price * item.quantity)}</p>
    </div>
  `).join('');

  miniTotal.textContent = formatPrice(getCartTotal());
}

// ── STEP NAVIGATION ──
function setStep(step) {
  document.getElementById('step-1').style.display = 'none';
  document.getElementById('step-2').style.display = 'none';
  document.getElementById('step-3').style.display = 'none';
  document.getElementById(`step-${step}`).style.display = step === 1 ? 'flex' : 'block';

  [1, 2, 3].forEach(n => {
    const indicator = document.getElementById(`step-${n}-indicator`);
    const line = document.querySelectorAll('.step-line')[n - 1];
    indicator.classList.remove('active', 'done');
    if (n < step) {
      indicator.classList.add('done');
      if (line) line.classList.add('done');
    } else if (n === step) {
      indicator.classList.add('active');
      if (line) line.classList.remove('done');
    } else {
      if (line) line.classList.remove('done');
    }
  });

  window.scrollTo({ top: 0, behavior: 'smooth' });
}

// ── VALIDATE STEP 1 ──
function validateStep1() {
  const name = document.getElementById('customer-name').value.trim();
  const phone = document.getElementById('customer-phone').value.trim();
  const address = document.getElementById('customer-address').value.trim();

  if (!name) { alert('Please enter your full name.'); return false; }
  if (!phone || phone.length < 10) { alert('Please enter a valid phone number.'); return false; }
  if (!address) { alert('Please enter your delivery address.'); return false; }
  return true;
}

// ── LOAD STEP 2 REVIEW ──
function loadReview() {
  const cart = getCart();
  const delivery = document.querySelector('input[name="delivery"]:checked').value;
  const notes = document.getElementById('customer-notes').value.trim();

  orderData.customer = {
    name: document.getElementById('customer-name').value.trim(),
    phone: document.getElementById('customer-phone').value.trim(),
    email: document.getElementById('customer-email').value.trim(),
    address: document.getElementById('customer-address').value.trim(),
  };
  orderData.deliveryMethod = delivery;
  orderData.notes = notes;
  orderData.cart = cart;
  orderData.total = getCartTotal();

  const c = orderData.customer;
  document.getElementById('review-customer').innerHTML = `
    <p><span>Name:</span> ${c.name}</p>
    <p><span>Phone:</span> ${c.phone}</p>
    ${c.email ? `<p><span>Email:</span> ${c.email}</p>` : ''}
    <p><span>Address:</span> ${c.address}</p>
    <p><span>Delivery:</span> ${delivery === 'delivery' ? 'Home Delivery' : 'Pickup'}</p>
    ${notes ? `<p><span>Notes:</span> ${notes}</p>` : ''}
  `;

  document.getElementById('review-items').innerHTML = cart.map(item => `
    <div class="review-item">
      <span class="review-item__name">${item.name}</span>
      <span class="review-item__qty">x${item.quantity}</span>
      <span class="review-item__price">${formatPrice(item.price * item.quantity)}</span>
    </div>
  `).join('');

  document.getElementById('review-total').textContent = formatPrice(orderData.total);
}

// ── PLACE ORDER ──
async function placeOrder() {
  const btn = document.getElementById('place-order-btn');
  btn.textContent = 'Placing Order...';
  btn.disabled = true;

  orderData.orderId = generateOrderId();
  orderData.placedAt = new Date().toISOString();

  const orderToSave = {
    ...orderData,
    status: 'Pending',
    createdAt: orderData.placedAt,
    userId: auth.currentUser ? auth.currentUser.uid : null,
    userEmail: auth.currentUser ? auth.currentUser.email : null,
  };

  try {
    await addDoc(collection(db, 'orders'), orderToSave);
  } catch (err) {
    console.error('Failed to save order:', err);
  }

  // Save to localStorage as backup
  const orders = JSON.parse(localStorage.getItem('denchuks-orders') || '[]');
  orders.push(orderToSave);
  localStorage.setItem('denchuks-orders', JSON.stringify(orders));

  clearCart();

  // Redirect to receipt page with order ID
  window.location.href = `receipt.html?id=${orderData.orderId}`;
}

// ── BUILD WHATSAPP PAYMENT MESSAGE ──
async function buildPaymentMessage(order) {
  const c = order.customer;
  let msg = `🛍️ *New Order Alert!*\n\n`;
  msg += `🧾 Order ID: *${order.orderId}*\n`;
  msg += `👤 Customer: ${c.name}\n`;
  msg += `📞 Phone: ${c.phone}\n`;
  if (c.email) msg += `📧 Email: ${c.email}\n`;
  msg += `📍 Address: ${c.address}\n`;
  msg += `🚚 Delivery: ${order.deliveryMethod === 'pickup' ? 'Pickup' : 'Home Delivery'}\n`;
  if (order.notes) msg += `📝 Notes: ${order.notes}\n`;
  msg += `\n📦 *Items:*\n`;
  order.cart.forEach((item, i) => {
    msg += `${i+1}. ${item.name} x${item.quantity} — ${formatPrice(item.price * item.quantity)}\n`;
  });
  msg += `\n💵 *Total: ${formatPrice(order.total)}*\n\n`;
  msg += `✅ Awaiting payment confirmation. Kindly confirm payment once received. Thank you!`;
  return msg;
}

// ── INIT ──
document.addEventListener('DOMContentLoaded', () => {
  loadMiniSummary();
  setStep(1);

  document.getElementById('to-step-2').addEventListener('click', () => {
    if (!validateStep1()) return;
    loadReview();
    setStep(2);
  });

  document.getElementById('back-to-step-1').addEventListener('click', () => {
    setStep(1);
  });

  document.getElementById('place-order-btn').addEventListener('click', async () => {
    await placeOrder();
  });
});