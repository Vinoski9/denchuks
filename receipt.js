// ── RECEIPT.JS ──
import { db } from '/js/firebase.js';
import { collection, query, where, getDocs } from "https://www.gstatic.com/firebasejs/11.1.0/firebase-firestore.js";
import { getWhatsAppNumber, buildWhatsAppUrl } from '/js/whatsapp.js';

function formatPrice(amount) {
  return '₦' + Number(amount).toLocaleString('en-NG');
}

function formatDate(isoString) {
  return new Date(isoString).toLocaleDateString('en-NG', {
    day: 'numeric', month: 'long', year: 'numeric',
    hour: '2-digit', minute: '2-digit'
  });
}

async function buildWhatsAppMessage(order) {
  const c = order.customer;
  let msg = `Hello Denchuks! I'd like to complete my order.\n\n`;
  msg += `🧾 *Order ID: ${order.orderId}*\n\n`;
  msg += `👤 *Customer Details:*\n`;
  msg += `• Name: ${c.name || 'Not provided'}\n`;
  msg += `• Phone: ${c.phone || 'Not provided'}\n`;
  if (c.email) msg += `• Email: ${c.email}\n`;
  msg += `• Address: ${c.address || 'Not provided'}\n`;
  msg += `• Delivery: ${order.deliveryMethod === 'pickup' ? 'Pickup' : 'Home Delivery'}\n`;
  if (order.notes) msg += `• Notes: ${order.notes}\n`;
  msg += `\n🛍️ *Items Ordered:*\n`;
  order.cart.forEach((item, i) => {
    msg += `${i + 1}. ${item.name} x${item.quantity} — ${formatPrice(item.price * item.quantity)}\n`;
  });
  msg += `\n💵 *Total: ${formatPrice(order.total)}*\n`;
  msg += `\n✅ Awaiting payment confirmation. Please confirm once payment is received. Thank you!`;
  return msg;
}

// ── DOWNLOAD RECEIPT AS IMAGE ──
async function downloadReceiptAsImage(orderId) {
  const receiptElement = document.getElementById('receipt-container');
  if (!receiptElement) return;
  
  const btn = document.getElementById('download-receipt-btn');
  if (btn) { btn.textContent = '⏳ Generating...'; btn.disabled = true; }

  receiptElement.classList.add('capture-mode');

  try {
    const html2canvas = (await import('https://cdn.jsdelivr.net/npm/html2canvas@1.4.1/dist/html2canvas.esm.js')).default;
    const canvas = await html2canvas(receiptElement, {
      scale: 2,
      backgroundColor: '#ffffff',
      allowTaint: false,
      useCORS: true,
      logging: false,
    });
    const link = document.createElement('a');
    link.download = `receipt-${orderId || 'denchuks'}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  } catch (err) {
    console.error('Failed to download receipt:', err);
    alert('Could not download receipt. Please take a screenshot instead.');
  } finally {
    receiptElement.classList.remove('capture-mode');
    if (btn) { btn.textContent = '📥 Download as Image'; btn.disabled = false; }
  }
}

async function loadReceipt() {
  const container = document.getElementById('receipt-container');
  const params = new URLSearchParams(window.location.search);
  const orderId = params.get('id');

  if (!orderId) {
    container.innerHTML = `<div style="text-align:center;padding:4rem;"><p style="color:#666;">No order ID provided.</p><a href="catalog.html" class="btn btn--primary" style="margin-top:1rem;">Continue Shopping</a></div>`;
    return;
  }

  try {
    // Try Firestore first
    const q = query(collection(db, 'orders'), where('orderId', '==', orderId.toUpperCase()));
    const snapshot = await getDocs(q);
    let order = null;

    if (!snapshot.empty) {
      order = { id: snapshot.docs[0].id, ...snapshot.docs[0].data() };
    } else {
      const local = JSON.parse(localStorage.getItem('denchuks-orders') || '[]');
      order = local.find(o => o.orderId === orderId.toUpperCase());
    }

    if (!order) {
      container.innerHTML = `<div style="text-align:center;padding:4rem;"><p style="color:#666;">Order not found.</p><a href="tracker.html" class="btn btn--primary" style="margin-top:1rem;">Track Order</a></div>`;
      return;
    }

    const c = order.customer || {};
    const waMsg = await buildWhatsAppMessage(order);
    
    let waNumber = '2349066000980';
    try {
      waNumber = await getWhatsAppNumber('paymentConfirmation');
    } catch (err) {
      console.error('Failed to get WhatsApp number, using fallback:', err);
    }
    const waUrl = buildWhatsAppUrl(waNumber, waMsg);

    container.innerHTML = `
      <div style="max-width:600px;margin:0 auto;background:#fff;border-radius:16px;padding:2rem;box-shadow:0 4px 24px rgba(0,0,0,0.06);">
        <!-- Brand -->
        <div style="text-align:center;margin-bottom:1.5rem;padding-bottom:1rem;border-bottom:2px dashed #e5e3dd;">
          <p style="font-size:1.6rem;font-weight:800;color:#C9A84C;margin:0;">Denchuks</p>
          <p style="font-size:0.8rem;color:#9a9a92;margin:0;">From Identity to Impact</p>
        </div>

        <!-- Header -->
        <div style="text-align:center;margin-bottom:1.5rem;">
          <div style="font-size:2.5rem;margin-bottom:0.3rem;">🧾</div>
          <h1 style="font-size:1.6rem;font-weight:700;color:#1a1a1a;margin:0;">Order Receipt</h1>
          <p style="color:#6b6b6b;font-size:0.9rem;margin:0;">Thank you for your order, <strong>${c.name || 'Customer'}!</strong></p>
        </div>

        <!-- Order ID -->
        <div style="background:#f5f0e8;border:2px dashed #C9A84C;border-radius:12px;padding:1.2rem;text-align:center;margin-bottom:1.2rem;">
          <p style="font-size:0.75rem;font-weight:600;color:#6b6b6b;text-transform:uppercase;letter-spacing:0.5px;margin:0 0 0.3rem;">Your Order ID</p>
          <p style="font-size:1.8rem;font-weight:800;color:#C9A84C;margin:0;letter-spacing:1px;">${order.orderId}</p>
          <button id="copy-order-id" style="margin-top:0.5rem;padding:0.3rem 1rem;border:1px solid #C9A84C;border-radius:999px;background:none;color:#C9A84C;font-size:0.8rem;cursor:pointer;">Copy ID</button>
        </div>

        <!-- Warning -->
        <div style="background:#fef9e7;border:1px solid #f59e0b;border-radius:8px;padding:0.8rem 1rem;margin-bottom:1.2rem;font-size:0.8rem;color:#856404;">
          ⚠️ <strong>Save your Order ID.</strong> You'll need it to track your order status. We cannot recover it for you.
        </div>

        <!-- Customer Details -->
        <div style="background:#f9f9f9;border:1px solid #e5e3dd;border-radius:10px;padding:1rem;margin-bottom:1rem;">
          <h4 style="font-size:0.75rem;font-weight:700;color:#6b6b6b;text-transform:uppercase;letter-spacing:0.5px;margin:0 0 0.8rem;">Customer Details</h4>
          <p style="font-size:0.85rem;color:#1a1a1a;margin:0.2rem 0;"><span style="color:#6b6b6b;">Name:</span> ${c.name || 'Not provided'}</p>
          <p style="font-size:0.85rem;color:#1a1a1a;margin:0.2rem 0;"><span style="color:#6b6b6b;">Phone:</span> ${c.phone || 'Not provided'}</p>
          ${c.email ? `<p style="font-size:0.85rem;color:#1a1a1a;margin:0.2rem 0;"><span style="color:#6b6b6b;">Email:</span> ${c.email}</p>` : ''}
          <p style="font-size:0.85rem;color:#1a1a1a;margin:0.2rem 0;"><span style="color:#6b6b6b;">Address:</span> ${c.address || 'Not provided'}</p>
          <p style="font-size:0.85rem;color:#1a1a1a;margin:0.2rem 0;"><span style="color:#6b6b6b;">Delivery:</span> ${order.deliveryMethod === 'pickup' ? 'Pickup' : 'Home Delivery'}</p>
          ${order.notes ? `<p style="font-size:0.85rem;color:#1a1a1a;margin:0.2rem 0;"><span style="color:#6b6b6b;">Notes:</span> ${order.notes}</p>` : ''}
          <p style="font-size:0.85rem;color:#1a1a1a;margin:0.2rem 0;"><span style="color:#6b6b6b;">Date:</span> ${formatDate(order.createdAt)}</p>
        </div>

        <!-- Items -->
        <div style="background:#f9f9f9;border:1px solid #e5e3dd;border-radius:10px;padding:1rem;margin-bottom:1rem;">
          <h4 style="font-size:0.75rem;font-weight:700;color:#6b6b6b;text-transform:uppercase;letter-spacing:0.5px;margin:0 0 0.8rem;">Items Ordered</h4>
          ${order.cart.map(item => `
            <div style="display:flex;justify-content:space-between;align-items:center;padding:0.4rem 0;border-bottom:1px solid #f0ece6;font-size:0.85rem;">
              <span><strong>${item.name}</strong> <span style="color:#6b6b6b;">x${item.quantity}</span></span>
              <span style="font-weight:600;color:#C9A84C;">${formatPrice(item.price * item.quantity)}</span>
            </div>
          `).join('')}
          <div style="display:flex;justify-content:space-between;padding-top:0.8rem;margin-top:0.4rem;border-top:2px solid #C9A84C;font-size:1.1rem;font-weight:700;">
            <span>Total</span>
            <span style="color:#C9A84C;">${formatPrice(order.total)}</span>
          </div>
          <p style="font-size:0.7rem;color:#9a9a92;margin:0.2rem 0 0;text-align:right;">Delivery fee confirmed on WhatsApp</p>
        </div>

        <!-- Business Details -->
        <div style="background:#f9f9f9;border:1px solid #e5e3dd;border-radius:10px;padding:1rem;margin-bottom:1.2rem;">
          <h4 style="font-size:0.75rem;font-weight:700;color:#6b6b6b;text-transform:uppercase;letter-spacing:0.5px;margin:0 0 0.8rem;">Business Details</h4>
          <p style="font-size:0.85rem;color:#1a1a1a;margin:0.2rem 0;"><span style="color:#6b6b6b;">Business:</span> Denchuks Global Enterprise</p>
          <p style="font-size:0.85rem;color:#1a1a1a;margin:0.2rem 0;"><span style="color:#6b6b6b;">WhatsApp:</span> +${waNumber}</p>
          <p style="font-size:0.85rem;color:#1a1a1a;margin:0.2rem 0;"><span style="color:#6b6b6b;">Website:</span> denchucks.netlify.app</p>
        </div>

        <!-- Actions -->
        <div style="display:flex;flex-direction:column;gap:0.6rem;">
          <a href="${waUrl}" target="_blank" style="display:block;text-align:center;padding:0.8rem;background:#C9A84C;color:#fff;border-radius:10px;font-weight:600;text-decoration:none;font-size:0.9rem;">Complete Order on WhatsApp</a>
          <div style="display:flex;gap:0.6rem;">
            <a href="tracker.html?id=${order.orderId}" style="flex:1;text-align:center;padding:0.6rem;border:1px solid #e5e3dd;border-radius:8px;color:#1a1a1a;text-decoration:none;font-size:0.85rem;">Track My Order</a>
            <button id="download-receipt-btn" style="flex:1;text-align:center;padding:0.6rem;border:1px solid #e5e3dd;border-radius:8px;background:none;color:#1a1a1a;font-size:0.85rem;cursor:pointer;">📥 Download</button>
            <button onclick="window.print()" style="flex:1;text-align:center;padding:0.6rem;border:1px solid #e5e3dd;border-radius:8px;background:none;color:#1a1a1a;font-size:0.85rem;cursor:pointer;">🖨️ Print</button>
          </div>
          <a href="catalog.html" style="text-align:center;font-size:0.8rem;color:#9a9a92;text-decoration:none;margin-top:0.3rem;">← Continue Shopping</a>
        </div>

        <p style="text-align:center;font-size:0.7rem;color:#9a9a92;margin-top:1.2rem;">📌 Screenshot, download, or print this receipt for your records.</p>
      </div>
    `;

    // ── COPY ORDER ID ──
    document.getElementById('copy-order-id').addEventListener('click', () => {
      navigator.clipboard.writeText(order.orderId).then(() => {
        const btn = document.getElementById('copy-order-id');
        btn.textContent = 'Copied ✓';
        setTimeout(() => btn.textContent = 'Copy ID', 2000);
      });
    });

    // ── DOWNLOAD ──
    const downloadBtn = document.getElementById('download-receipt-btn');
    if (downloadBtn) {
      downloadBtn.addEventListener('click', () => downloadReceiptAsImage(order.orderId));
    }

  } catch (err) {
    console.error(err);
    container.innerHTML = '<p style="text-align:center;padding:3rem;color:#666;">Failed to load receipt.</p>';
  }
}

loadReceipt();