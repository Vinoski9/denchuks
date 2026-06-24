// ── MAIN.JS ──
import { db } from './firebase.js';
import { collection, getDocs } from "https://www.gstatic.com/firebasejs/11.1.0/firebase-firestore.js";

// ── LOAD FEATURED PRODUCTS ──
async function loadFeaturedProducts() {
  const grid = document.getElementById('featured-products');
  
  // If the grid doesn't exist (not on homepage), exit silently
  if (!grid) return;

  try {
    const snapshot = await getDocs(collection(db, 'products'));
    const products = [];
    snapshot.forEach(doc => products.push({ id: doc.id, ...doc.data() }));

    if (products.length === 0) {
      grid.innerHTML = `
        <div style="grid-column:1/-1;text-align:center;padding:2rem;color:#6b6b6b;">
          <p>No products yet. Check back soon!</p>
        </div>
      `;
      return;
    }

    // Show up to 4 products on homepage
    const featured = products.slice(0, 4);

    grid.innerHTML = featured.map(product => `
      <div class="product-card" onclick="location.href='pages/product.html?id=${product.id}'">
        ${product.image 
          ? `<img src="${product.image}" class="product-card__img" alt="${product.name}" />`
          : `<div class="product-card__img-placeholder">No Image</div>`
        }
        <div class="product-card__info">
          <p class="product-card__name">${product.name}</p>
          <p class="product-card__category">${product.category || 'General'}</p>
          <div class="product-card__pricing">
            <span class="product-card__price">₦${Number(product.price).toLocaleString('en-NG')}</span>
            ${product.originalPrice ? `<span class="product-card__original-price">₦${Number(product.originalPrice).toLocaleString('en-NG')}</span>` : ''}
          </div>
          <div class="product-card__badges">
            ${product.customizable ? '<span class="badge badge--custom">✦ Customizable</span>' : ''}
            ${product.isNew ? '<span class="badge badge--new">New</span>' : ''}
          </div>
          <button class="product-card__btn">View Product</button>
        </div>
      </div>
    `).join('');

  } catch (err) {
    console.error('Error loading featured products:', err);
    grid.innerHTML = `
      <div style="grid-column:1/-1;text-align:center;padding:2rem;color:#6b6b6b;">
        <p>Failed to load products. Please refresh.</p>
      </div>
    `;
  }
}

// ── INIT ──
document.addEventListener('DOMContentLoaded', () => {
  loadFeaturedProducts();
});