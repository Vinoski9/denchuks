// ── ADMIN.JS ──
import { db, auth, cloudinaryConfig } from '/js/firebase.js';
import {
  collection, getDocs, addDoc, updateDoc, deleteDoc, doc, getDoc, setDoc
} from "https://www.gstatic.com/firebasejs/11.1.0/firebase-firestore.js";
import { onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/11.1.0/firebase-auth.js";

// ── AUTH GUARD ──
onAuthStateChanged(auth, async (user) => {
  if (!user) {
    window.location.href = 'login.html';
    return;
  }

  try {
    // Check if user has admin role in Firestore
    const userDoc = await getDoc(doc(db, 'users', user.uid));
    const userData = userDoc.data();

    if (userData?.role !== 'admin') {
      // Not an admin — sign out and redirect to homepage
      await signOut(auth);
      window.location.href = '../index.html';
      return;
    }

    // User is admin — load dashboard
    const emailEl = document.getElementById('admin-user-email');
    if (emailEl) emailEl.textContent = user.email || 'admin@denchuks.com';
    initDashboard();

  } catch (err) {
    console.error('Auth check error:', err);
    window.location.href = 'login.html';
  }
});

// ── SIGN OUT ──
document.getElementById('admin-signout-btn').addEventListener('click', () => {
  signOut(auth).then(() => window.location.href = 'login.html');
});

// ── TAB NAVIGATION ──
document.querySelectorAll('.admin-sidebar__item').forEach(item => {
  item.addEventListener('click', () => {
    document.querySelectorAll('.admin-sidebar__item').forEach(i => i.classList.remove('active'));
    document.querySelectorAll('.admin-tab').forEach(t => t.classList.remove('active'));
    item.classList.add('active');
    document.getElementById(`tab-${item.dataset.tab}`).classList.add('active');
  });
});

// ── FORMAT HELPERS ──
function formatPrice(amount) {
  return '₦' + Number(amount).toLocaleString('en-NG');
}

function formatDate(isoString) {
  return new Date(isoString).toLocaleDateString('en-NG', {
    year: 'numeric', month: 'short', day: 'numeric'
  });
}

// ── INIT DASHBOARD ──
async function initDashboard() {
  loadOverview();
  loadProducts();
  loadOrders();
  loadCustomers();
  loadWhatsAppSettings();
}

// ── OVERVIEW ──
async function loadOverview() {
  try {
    const [productsSnap, ordersSnap] = await Promise.all([
      getDocs(collection(db, 'products')),
      getDocs(collection(db, 'orders'))
    ]);

    const products = [];
    productsSnap.forEach(d => products.push({ id: d.id, ...d.data() }));
    const orders = [];
    ordersSnap.forEach(d => orders.push({ id: d.id, ...d.data() }));

    const pending = orders.filter(o => o.status === 'Pending').length;
    const revenue = orders.reduce((sum, o) => sum + (o.total || 0), 0);

    document.getElementById('stat-products').textContent = products.length;
    document.getElementById('stat-orders').textContent = orders.length;
    document.getElementById('stat-pending').textContent = pending;
    document.getElementById('stat-revenue').textContent = formatPrice(revenue);

    const lowStock = products.filter(p => (p.stock || 0) <= 3);
    const lowStockList = document.getElementById('low-stock-list');
    lowStockList.innerHTML = lowStock.length === 0
      ? '<p class="loading-text">No low stock items.</p>'
      : lowStock.map(p => `
          <div class="low-stock-item">
            <span>${p.name}</span>
            <span class="low-stock-item__count">${p.stock} left</span>
          </div>`).join('');
  } catch (err) {
    console.error(err);
  }
}

// ── IMAGE UPLOAD STATE ──
let uploadedImages = [];
let editingProductId = null;

// ── PRODUCTS ──
async function loadProducts() {
  const list = document.getElementById('products-list');
  try {
    const snapshot = await getDocs(collection(db, 'products'));
    const products = [];
    snapshot.forEach(d => products.push({ id: d.id, ...d.data() }));

    if (products.length === 0) {
      list.innerHTML = '<p class="loading-text">No products yet.</p>';
      return;
    }

    list.innerHTML = products.map(p => `
      <div class="admin-product-row">
        <img src="${p.images?.[0] || p.image || ''}" class="admin-product-row__img"
          onerror="this.style.background='#f0ece6';this.style.display='block'" />
        <div class="admin-product-row__info">
          <p class="admin-product-row__name">${p.name}</p>
          <p class="admin-product-row__meta">${p.category} · ${formatPrice(p.price)}</p>
        </div>
        <span class="admin-product-row__stock ${(p.stock || 0) <= 3 ? 'low' : 'ok'}">
          Stock: ${p.stock || 0}
        </span>
        <div class="admin-product-row__actions">
          <button class="btn btn--outline btn--sm" onclick="editProduct('${p.id}')">Edit</button>
          <button class="btn btn--danger btn--sm" onclick="deleteProduct('${p.id}')">Delete</button>
        </div>
      </div>
    `).join('');
  } catch (err) {
    list.innerHTML = '<p class="loading-text">Failed to load products.</p>';
  }
}

// ── ADD PRODUCT BUTTON ──
document.getElementById('add-product-btn').addEventListener('click', () => {
  editingProductId = null;
  uploadedImages = [];
  document.getElementById('product-form-title').textContent = 'Add Product';
  document.getElementById('product-form-card').style.display = 'block';
  document.getElementById('image-preview-grid').innerHTML = '';
  document.getElementById('product-form-msg').textContent = '';
  clearProductForm();
});

document.getElementById('cancel-product-btn').addEventListener('click', () => {
  document.getElementById('product-form-card').style.display = 'none';
  editingProductId = null;
  uploadedImages = [];
});

function clearProductForm() {
  ['pf-name', 'pf-price', 'pf-original-price', 'pf-stock', 'pf-rating', 'pf-reviews', 'pf-description', 'pf-colors'].forEach(id => {
    document.getElementById(id).value = '';
  });
  document.getElementById('pf-category').value = '';
  document.getElementById('pf-customizable').checked = false;
  document.getElementById('pf-isnew').checked = false;
  document.getElementById('image-preview-grid').innerHTML = '';
  uploadedImages = [];
}

// ── IMAGE UPLOAD ──
const imageInput = document.getElementById('image-input');
const imageUploadArea = document.getElementById('image-upload-area');

imageUploadArea.addEventListener('click', () => imageInput.click());
imageUploadArea.addEventListener('dragover', (e) => { e.preventDefault(); imageUploadArea.style.borderColor = '#C9A84C'; });
imageUploadArea.addEventListener('dragleave', () => { imageUploadArea.style.borderColor = ''; });
imageUploadArea.addEventListener('drop', (e) => {
  e.preventDefault();
  imageUploadArea.style.borderColor = '';
  handleImageFiles(e.dataTransfer.files);
});
imageInput.addEventListener('change', () => handleImageFiles(imageInput.files));

function handleImageFiles(files) {
  Array.from(files).forEach(file => {
    const reader = new FileReader();
    reader.onload = (e) => {
      uploadedImages.push({ file, preview: e.target.result, uploaded: false, url: null });
      renderImagePreviews();
    };
    reader.readAsDataURL(file);
  });
}

function renderImagePreviews() {
  const grid = document.getElementById('image-preview-grid');
  grid.innerHTML = uploadedImages.map((img, i) => `
    <div class="image-preview-item">
      <img src="${img.preview || img.url}" />
      <button class="image-preview-item__remove" onclick="removeImage(${i})">✕</button>
    </div>
  `).join('');
}

window.removeImage = (index) => {
  uploadedImages.splice(index, 1);
  renderImagePreviews();
};

async function uploadToCloudinary(file) {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('upload_preset', cloudinaryConfig.uploadPreset);
  formData.append('cloud_name', cloudinaryConfig.cloudName);
  const res = await fetch(`https://api.cloudinary.com/v1_1/${cloudinaryConfig.cloudName}/image/upload`, {
    method: 'POST',
    body: formData
  });
  const data = await res.json();
  return data.secure_url;
}

// ── SAVE PRODUCT ──
document.getElementById('save-product-btn').addEventListener('click', async () => {
  const msg = document.getElementById('product-form-msg');
  const name = document.getElementById('pf-name').value.trim();
  const category = document.getElementById('pf-category').value;
  const price = parseFloat(document.getElementById('pf-price').value);
  const originalPrice = parseFloat(document.getElementById('pf-original-price').value) || null;
  const stock = parseInt(document.getElementById('pf-stock').value) || 0;
  const rating = parseFloat(document.getElementById('pf-rating').value) || 0;
  const reviewCount = parseInt(document.getElementById('pf-reviews').value) || 0;
  const description = document.getElementById('pf-description').value.trim();
  const customizable = document.getElementById('pf-customizable').checked;
  const isNew = document.getElementById('pf-isnew').checked;
  const colors = document.getElementById('pf-colors').value.split(',').map(c => c.trim()).filter(c => c);

  if (!name || !category || !price) {
    msg.style.color = '#dc2626';
    msg.textContent = 'Please fill in name, category, and price.';
    return;
  }

  msg.style.color = '#6b6b6b';
  msg.textContent = 'Uploading images...';

  const imageUrls = [];
  for (const img of uploadedImages) {
    if (img.url) {
      imageUrls.push(img.url);
    } else if (img.file) {
      try {
        const url = await uploadToCloudinary(img.file);
        imageUrls.push(url);
      } catch (err) {
        msg.style.color = '#dc2626';
        msg.textContent = 'Image upload failed. Try again.';
        return;
      }
    }
  }

  const productData = {
    name, category, price, stock, rating, reviewCount,
    description, customizable, isNew, colors,
    images: imageUrls,
    image: imageUrls[0] || '',
    ...(originalPrice && { originalPrice }),
  };

  try {
    msg.textContent = 'Saving product...';
    if (editingProductId) {
      await updateDoc(doc(db, 'products', editingProductId), productData);
      msg.style.color = '#16a34a';
      msg.textContent = 'Product updated!';
    } else {
      await addDoc(collection(db, 'products'), productData);
      msg.style.color = '#16a34a';
      msg.textContent = 'Product added!';
    }
    loadProducts();
    loadOverview();
    setTimeout(() => {
      document.getElementById('product-form-card').style.display = 'none';
      editingProductId = null;
      uploadedImages = [];
    }, 1500);
  } catch (err) {
    msg.style.color = '#dc2626';
    msg.textContent = 'Failed to save product.';
  }
});

// ── EDIT PRODUCT ──
window.editProduct = async (id) => {
  const docSnap = await getDocs(collection(db, 'products'));
  let product = null;
  docSnap.forEach(d => { if (d.id === id) product = { id: d.id, ...d.data() }; });
  if (!product) return;

  editingProductId = id;
  uploadedImages = (product.images || []).map(url => ({ url, preview: url, file: null, uploaded: true }));

  document.getElementById('product-form-title').textContent = 'Edit Product';
  document.getElementById('pf-name').value = product.name || '';
  document.getElementById('pf-category').value = product.category || '';
  document.getElementById('pf-price').value = product.price || '';
  document.getElementById('pf-original-price').value = product.originalPrice || '';
  document.getElementById('pf-stock').value = product.stock || '';
  document.getElementById('pf-rating').value = product.rating || '';
  document.getElementById('pf-reviews').value = product.reviewCount || '';
  document.getElementById('pf-description').value = product.description || '';
  document.getElementById('pf-customizable').checked = product.customizable || false;
  document.getElementById('pf-isnew').checked = product.isNew || false;
  document.getElementById('pf-colors').value = (product.colors || []).join(', ');
  document.getElementById('product-form-card').style.display = 'block';
  document.getElementById('product-form-msg').textContent = '';
  renderImagePreviews();
  document.getElementById('product-form-card').scrollIntoView({ behavior: 'smooth' });
};

// ── DELETE PRODUCT ──
window.deleteProduct = async (id) => {
  if (!confirm('Are you sure you want to delete this product?')) return;
  try {
    await deleteDoc(doc(db, 'products', id));
    loadProducts();
    loadOverview();
  } catch (err) {
    alert('Failed to delete product.');
  }
};

// ── ORDERS ──
async function loadOrders() {
  const list = document.getElementById('orders-list');
  try {
    const snapshot = await getDocs(collection(db, 'orders'));
    const orders = [];
    snapshot.forEach(d => orders.push({ id: d.id, ...d.data() }));
    orders.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    if (orders.length === 0) {
      list.innerHTML = '<p class="loading-text">No orders yet.</p>';
      document.getElementById('orders-count').textContent = '0 orders';
      return;
    }

    document.getElementById('orders-count').textContent = `${orders.length} orders`;

    list.innerHTML = orders.map(order => `
      <div class="admin-order-row">
        <div class="admin-order-row__header">
          <span class="admin-order-row__id">${order.orderId}</span>
          <select class="admin-status-select" onchange="updateOrderStatus('${order.id}', this.value)">
            ${['Pending', 'Confirmed', 'Processing', 'Shipped', 'Delivered', 'Cancelled'].map(s =>
              `<option value="${s}" ${order.status === s ? 'selected' : ''}>${s}</option>`
            ).join('')}
          </select>
        </div>
        <p class="admin-order-row__meta">
          ${order.customer?.name || 'Unknown'} · ${order.customer?.phone || ''} · ${formatDate(order.createdAt)}
        </p>
        <p class="admin-order-row__meta">
          ${order.cart?.map(i => `${i.name} x${i.quantity}`).join(', ') || ''}
        </p>
        <div class="admin-order-row__footer">
          <span class="admin-order-row__total">${formatPrice(order.total)}</span>
          <a href="https://wa.me/${order.customer?.phone?.replace(/^0/, '234')}?text=${encodeURIComponent(`Hello ${order.customer?.name}, your Denchuks order ${order.orderId} is being processed!`)}"
            target="_blank" class="btn btn--outline btn--sm">WhatsApp</a>
        </div>
      </div>
    `).join('');
  } catch (err) {
    list.innerHTML = '<p class="loading-text">Failed to load orders.</p>';
  }
}

window.updateOrderStatus = async (id, status) => {
  try {
    await updateDoc(doc(db, 'orders', id), { status });
    loadOverview();
    loadOrders();
  } catch (err) {
    alert('Failed to update status.');
  }
};

// ── CUSTOMERS ──
async function loadCustomers() {
  const list = document.getElementById('customers-list');
  try {
    const snapshot = await getDocs(collection(db, 'users'));
    const users = [];
    snapshot.forEach(d => users.push({ id: d.id, ...d.data() }));

    if (users.length === 0) {
      list.innerHTML = '<p class="loading-text">No customers yet.</p>';
      document.getElementById('customers-count').textContent = '0 registered customers';
      return;
    }

    document.getElementById('customers-count').textContent = `${users.length} registered customers`;

    list.innerHTML = users.map(u => `
      <div class="admin-customer-row">
        <div>
          <p class="admin-customer-row__email">${u.email || u.id}</p>
          <p class="admin-customer-row__date">${u.name || ''} · ${u.phone || ''}</p>
        </div>
      </div>
    `).join('');
  } catch (err) {
    list.innerHTML = '<p class="loading-text">Failed to load customers.</p>';
  }
}

// ── WHATSAPP SETTINGS ──
async function loadWhatsAppSettings() {
  try {
    const docRef = doc(db, 'settings', 'whatsapp');
    const docSnap = await getDoc(docRef);
    
    const displayFields = {
      'wa-display-customer-care': 'customerCare',
      'wa-display-payment': 'paymentConfirmation',
      'wa-display-logistics': 'deliveryLogistics',
      'wa-display-admin': 'admin'
    };
    
    const inputFields = {
      'wa-customer-care': 'customerCare',
      'wa-payment': 'paymentConfirmation',
      'wa-logistics': 'deliveryLogistics',
      'wa-admin': 'admin'
    };

    if (docSnap.exists()) {
      const data = docSnap.data();
      
      Object.keys(displayFields).forEach(id => {
        const key = displayFields[id];
        const el = document.getElementById(id);
        if (el) el.textContent = data[key] || 'Not set';
      });
      
      Object.keys(inputFields).forEach(id => {
        const key = inputFields[id];
        const el = document.getElementById(id);
        if (el) el.value = data[key] || '';
      });
    } else {
      Object.keys(displayFields).forEach(id => {
        const el = document.getElementById(id);
        if (el) el.textContent = 'Not set';
      });
    }
  } catch (err) {
    console.error('Failed to load WhatsApp settings:', err);
  }
}

// ── SAVE WHATSAPP SETTINGS ──
document.getElementById('save-wa-settings').addEventListener('click', async () => {
  const msg = document.getElementById('wa-settings-msg');
  
  const customerCare = document.getElementById('wa-customer-care').value.trim();
  const paymentConfirmation = document.getElementById('wa-payment').value.trim();
  const deliveryLogistics = document.getElementById('wa-logistics').value.trim();
  const admin = document.getElementById('wa-admin').value.trim();

  if (!customerCare && !paymentConfirmation && !deliveryLogistics && !admin) {
    msg.style.color = '#dc2626';
    msg.textContent = '❌ Please set at least one WhatsApp number.';
    return;
  }

  const cleanNumber = (num) => num.replace(/[^0-9]/g, '');
  
  const data = {
    customerCare: cleanNumber(customerCare) || '',
    paymentConfirmation: cleanNumber(paymentConfirmation) || '',
    deliveryLogistics: cleanNumber(deliveryLogistics) || '',
    admin: cleanNumber(admin) || '',
    updatedAt: new Date().toISOString(),
    updatedBy: auth.currentUser?.uid || 'unknown'
  };

  try {
    await setDoc(doc(db, 'settings', 'whatsapp'), data);
    
    const displayFields = {
      'wa-display-customer-care': data.customerCare || 'Not set',
      'wa-display-payment': data.paymentConfirmation || 'Not set',
      'wa-display-logistics': data.deliveryLogistics || 'Not set',
      'wa-display-admin': data.admin || 'Not set'
    };
    
    Object.keys(displayFields).forEach(id => {
      const el = document.getElementById(id);
      if (el) el.textContent = displayFields[id];
    });
    
    msg.style.color = '#16a34a';
    msg.textContent = '✅ WhatsApp settings saved successfully!';
    
    setTimeout(() => {
      msg.textContent = '';
    }, 5000);
  } catch (err) {
    console.error('Save error:', err);
    msg.style.color = '#dc2626';
    msg.textContent = '❌ Failed to save settings. Please try again.';
  }
});
