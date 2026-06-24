// ── PRODUCT.JS ──
import { db } from '/js/firebase.js';
import { doc, getDoc, collection, query, where, getDocs } from "https://www.gstatic.com/firebasejs/11.1.0/firebase-firestore.js";
import { addToCart, WHATSAPP_NUMBER } from '/js/cart.js';

// ── GET PRODUCT ID FROM URL ──
const params = new URLSearchParams(window.location.search);
const productId = params.get('id');

// ── QUANTITY STATE ──
let quantity = 1;

// ── RENDER STARS ──
function renderStars(rating) {
  const rounded = Math.round(rating || 0);
  return '★'.repeat(rounded) + '☆'.repeat(5 - rounded);
}

// ── LOAD PRODUCT FROM FIRESTORE ──
async function loadProduct() {
  console.log('🔍 Product ID from URL:', productId);
  
  if (!productId) {
    document.getElementById('product-detail').innerHTML =
      '<p class="loading-text" style="padding:3rem;">No product ID provided.</p>';
    return;
  }

  try {
    console.log('📦 Fetching product...');
    const docRef = doc(db, 'products', productId);
    const docSnap = await getDoc(docRef);

    if (!docSnap.exists()) {
      console.log('❌ Product not found');
      document.getElementById('product-detail').innerHTML =
        '<p class="loading-text" style="padding:3rem;">Product not found.</p>';
      return;
    }

    const product = { id: docSnap.id, ...docSnap.data() };
    console.log('✅ Product loaded:', product);

    document.title = `${product.name} — Denchuks`;
    
    // ── RENDER IMAGES ──
    const mainImg = document.getElementById('main-image');
    const thumbnails = document.getElementById('thumbnails');
    const images = product.images?.length ? product.images : (product.image ? [product.image] : []);

    if (images.length > 0) {
      mainImg.innerHTML = `<img src="${images[0]}" alt="${product.name}" style="width:100%;height:100%;object-fit:cover;border-radius:12px;" />`;
      if (images.length > 1) {
        thumbnails.innerHTML = images.map((img, i) => `
          <div class="product-detail__thumb ${i === 0 ? 'active' : ''}" onclick="switchImage('${img}', this)">
            <img src="${img}" alt="${product.name}" />
          </div>
        `).join('');
      }
    } else {
      mainImg.innerHTML = `<div class="product-detail__img-placeholder">No Image</div>`;
    }
    
    document.getElementById('breadcrumb-name').textContent = product.name;
    document.getElementById('product-category').textContent = product.category || 'General';
    document.getElementById('product-name').textContent = product.name;

    const ratingEl = document.getElementById('product-rating');
    if (ratingEl) {
      ratingEl.innerHTML = `
        <span class="stars">${renderStars(product.rating)}</span>
        <span class="review-count">(${product.reviewCount || 0} reviews)</span>
      `;
    }

    const priceEl = document.getElementById('product-price');
    if (product.originalPrice) {
      priceEl.innerHTML = `
        <span class="product-detail__price-current">₦${product.price.toLocaleString('en-NG')}</span>
        <span class="product-detail__price-original">₦${product.originalPrice.toLocaleString('en-NG')}</span>
      `;
    } else {
      priceEl.textContent = '₦' + product.price.toLocaleString('en-NG');
    }

    document.getElementById('product-desc').textContent = product.description || 'No description available.';

    const badgesEl = document.getElementById('product-badges');
    badgesEl.innerHTML = `
      ${product.customizable ? '<span class="badge badge--custom">✦ Available for Customization</span>' : ''}
      ${product.isNew ? '<span class="badge badge--new">New</span>' : ''}
    `;
    
    // ── COLORS ──
    const colorsContainer = document.getElementById('product-colors');
    if (colorsContainer && product.colors?.length > 0) {
      colorsContainer.style.display = 'block';
      colorsContainer.innerHTML = `
        <p class="product-detail__colors-label">Available Colors</p>
        <div class="product-colors__options">
          ${product.colors.map(color => `
            <button class="color-btn" onclick="selectColor(this, '${color}')">${color}</button>
          `).join('')}
        </div>
      `;
    }

    if (product.customizable) {
      document.getElementById('customization-box').style.display = 'block';
    }

    loadRelated(product);
    wireButtons(product);

  } catch (err) {
    console.error('❌ Error loading product:', err);
    document.getElementById('product-detail').innerHTML =
      '<p class="loading-text" style="padding:3rem;">Failed to load product. Please try again.</p>';
  }
}

// ── LOAD RELATED PRODUCTS ──
async function loadRelated(product) {
  const grid = document.getElementById('related-products');
  if (!grid) return;
  
  try {
    const q = query(collection(db, 'products'), where('category', '==', product.category));
    const snapshot = await getDocs(q);
    const related = [];
    snapshot.forEach(d => {
      if (d.id !== product.id) related.push({ id: d.id, ...d.data() });
    });

    if (related.length === 0) {
      grid.innerHTML = '<p class="loading-text">No related products found.</p>';
      return;
    }

    grid.innerHTML = related.slice(0, 4).map(p => `
      <div class="product-card" onclick="location.href='product.html?id=${p.id}'">
        ${p.image ? `<img src="${p.image}" class="product-card__img" alt="${p.name}" />` : `<div class="product-card__img-placeholder">No Image</div>`}
        <div class="product-card__info">
          <p class="product-card__name">${p.name}</p>
          <p class="product-card__category">${p.category}</p>
          <div class="product-card__pricing">
            <span class="product-card__price">₦${p.price.toLocaleString('en-NG')}</span>
            ${p.originalPrice ? `<span class="product-card__original-price">₦${p.originalPrice.toLocaleString('en-NG')}</span>` : ''}
          </div>
          <div class="product-card__rating">
            <span class="stars">${renderStars(p.rating)}</span>
            <span class="review-count">(${p.reviewCount || 0})</span>
          </div>
          <div class="product-card__badges">
            ${p.customizable ? '<span class="badge badge--custom">✦ Available for Customization</span>' : ''}
            ${p.isNew ? '<span class="badge badge--new">New</span>' : ''}
          </div>
          <button class="product-card__btn">View Product</button>
        </div>
      </div>
    `).join('');
  } catch (err) {
    console.error('Related products error:', err);
    grid.innerHTML = '<p class="loading-text">No related products found.</p>';
  }
}

// ── WIRE BUTTONS ──
function wireButtons(product) {
  const addBtn = document.getElementById('add-to-cart-btn');
  const buyBtn = document.getElementById('buy-now-btn');
  
  if (addBtn) {
    addBtn.addEventListener('click', () => {
      const customization = product.customizable ? {
        color: document.getElementById('custom-color')?.value || '',
        text: document.getElementById('custom-text')?.value || '',
        instructions: document.getElementById('custom-instructions')?.value || '',
      } : null;

      addToCart(product, quantity, customization);

      const btn = document.getElementById('add-to-cart-btn');
      btn.textContent = 'Added ✓';
      btn.style.backgroundColor = '#28a745';
      setTimeout(() => {
        btn.textContent = 'Add to Cart';
        btn.style.backgroundColor = '';
      }, 2000);
    });
  }

  if (buyBtn) {
    buyBtn.addEventListener('click', () => {
      const customization = product.customizable ? {
        color: document.getElementById('custom-color')?.value || '',
        text: document.getElementById('custom-text')?.value || '',
        instructions: document.getElementById('custom-instructions')?.value || '',
      } : null;

      const message = buildWhatsAppMessage(product, quantity, customization);
      window.open(`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`, '_blank');
    });
  }

  // Share buttons
  const shareWhatsApp = document.getElementById('share-whatsapp');
  if (shareWhatsApp) {
    shareWhatsApp.addEventListener('click', () => {
      const message = `Check out this bag on Denchuks: ${product.name} — ₦${product.price.toLocaleString('en-NG')}\n${window.location.href}`;
      window.open(`https://wa.me/?text=${encodeURIComponent(message)}`, '_blank');
    });
  }

  const shareCopy = document.getElementById('share-copy');
  if (shareCopy) {
    shareCopy.addEventListener('click', () => {
      navigator.clipboard.writeText(window.location.href).then(() => {
        const btn = document.getElementById('share-copy');
        btn.textContent = 'Copied ✓';
        setTimeout(() => btn.textContent = 'Copy Link', 2000);
      });
    });
  }
}

// ── BUILD WHATSAPP MESSAGE ──
function buildWhatsAppMessage(product, qty, customization) {
  let message = `Hello Denchuks! I'd like to order:\n\n`;
  message += `🛍️ *${product.name}*\n`;
  message += `💰 Price: ₦${product.price.toLocaleString('en-NG')}\n`;
  message += `📦 Quantity: ${qty}\n`;
  message += `💵 Total: ₦${(product.price * qty).toLocaleString('en-NG')}\n`;

  if (customization && (customization.color || customization.text || customization.instructions)) {
    message += `\n✏️ *Customization:*\n`;
    if (customization.color) message += `• Color: ${customization.color}\n`;
    if (customization.text) message += `• Text/Name: ${customization.text}\n`;
    if (customization.instructions) message += `• Instructions: ${customization.instructions}\n`;
  }

  message += `\nPlease confirm availability and delivery details. Thank you!`;
  return message;
}

// ── QUANTITY CONTROLS ──
function initQuantity() {
  const minusBtn = document.getElementById('qty-minus');
  const plusBtn = document.getElementById('qty-plus');
  const qtyValue = document.getElementById('qty-value');

  if (minusBtn) {
    minusBtn.addEventListener('click', () => {
      if (quantity > 1) {
        quantity--;
        if (qtyValue) qtyValue.textContent = quantity;
      }
    });
  }

  if (plusBtn) {
    plusBtn.addEventListener('click', () => {
      if (quantity < 99) {
        quantity++;
        if (qtyValue) qtyValue.textContent = quantity;
      }
    });
  }
}

// ── SWITCH IMAGE ──
window.switchImage = (url, el) => {
  const main = document.getElementById('main-image');
  if (main) {
    main.innerHTML = `<img src="${url}" alt="Product" style="width:100%;height:100%;object-fit:cover;border-radius:12px;" />`;
  }
  document.querySelectorAll('.product-detail__thumb').forEach(t => t.classList.remove('active'));
  if (el) el.classList.add('active');
};

// ── SELECT COLOR ──
window.selectColor = (el, color) => {
  document.querySelectorAll('.color-btn').forEach(b => b.classList.remove('selected'));
  el.classList.add('selected');
  const customColor = document.getElementById('custom-color');
  if (customColor) customColor.value = color;
};

// ── INIT ──
document.addEventListener('DOMContentLoaded', () => {
  console.log('🚀 Product page loaded');
  initQuantity();
  loadProduct();
});