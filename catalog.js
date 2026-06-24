// ── CATALOG.JS ──
import { db } from '/js/firebase.js';
import { collection, getDocs } from "https://www.gstatic.com/firebasejs/11.1.0/firebase-firestore.js";

// ── CUSTOM SORT DROPDOWN ──
const sortSelected = document.getElementById('sort-selected');
const sortOptions = document.getElementById('sort-options');
let currentSort = 'default';

sortSelected.addEventListener('click', () => {
  sortSelected.classList.toggle('open');
  sortOptions.classList.toggle('open');
});

sortOptions.querySelectorAll('.custom-select__option').forEach(option => {
  option.addEventListener('click', () => {
    sortSelected.innerHTML = `${option.textContent} <span class="custom-select__arrow">▼</span>`;
    sortOptions.querySelectorAll('.custom-select__option').forEach(o => o.classList.remove('selected'));
    option.classList.add('selected');
    currentSort = option.dataset.value;
    sortSelected.classList.remove('open');
    sortOptions.classList.remove('open');
    renderProducts();
  });
});

document.addEventListener('click', (e) => {
  if (!e.target.closest('#sort-dropdown')) {
    sortSelected.classList.remove('open');
    sortOptions.classList.remove('open');
  }
});

// ── STATE ──
let currentCategory = 'all';
let currentSearch = '';
let maxPrice = 100000;
let customOnly = false;

const dummyProducts = [
  { id: '1', name: 'Classic School Backpack', category: 'school', price: 10000, originalPrice: 12000, customizable: false, isNew: true, image: null, rating: 4.5, reviewCount: 23 },
  { id: '2', name: 'Explorer Duffel Bag', category: 'travel', price: 25000, originalPrice: null, customizable: true, isNew: false, image: null, rating: 4.8, reviewCount: 11 },
  { id: '3', name: 'Urban Shoulder Bag', category: 'everyday', price: 15000, originalPrice: 18000, customizable: true, isNew: true, image: null, rating: 4.2, reviewCount: 35 },
  { id: '4', name: 'Executive Laptop Bag', category: 'business', price: 32000, originalPrice: null, customizable: false, isNew: false, image: null, rating: 4.7, reviewCount: 18 },
  { id: '5', name: 'Mini Crossbody Pouch', category: 'mini', price: 8500, originalPrice: null, customizable: false, isNew: true, image: null, rating: 4.0, reviewCount: 9 },
  { id: '6', name: 'Pro Gym Duffel', category: 'sports', price: 12000, originalPrice: 15000, customizable: true, isNew: false, image: null, rating: 4.6, reviewCount: 27 },
  { id: '7', name: 'Luxe Fashion Tote', category: 'fashion', price: 45000, originalPrice: null, customizable: true, isNew: true, image: null, rating: 4.9, reviewCount: 42 },
  { id: '8', name: 'Kids Cartoon Backpack', category: 'school', price: 7500, originalPrice: 9000, customizable: false, isNew: false, image: null, rating: 4.3, reviewCount: 16 },
];

// ── FORMAT PRICE ──
function formatPrice(amount) {
  return '₦' + amount.toLocaleString('en-NG');
}

// ── RENDER STARS ──
function renderStars(rating) {
  const rounded = Math.round(rating);
  return '★'.repeat(rounded) + '☆'.repeat(5 - rounded);
}

// ── RENDER PRODUCTS ──
function renderProducts() {
  const grid = document.getElementById('catalog-products');
  let filtered = [...dummyProducts];

  if (currentCategory !== 'all') {
    filtered = filtered.filter(p => p.category === currentCategory);
  }

  if (currentSearch.trim() !== '') {
    filtered = filtered.filter(p =>
      p.name.toLowerCase().includes(currentSearch.toLowerCase())
    );
  }

  filtered = filtered.filter(p => p.price <= maxPrice);

  if (customOnly) {
    filtered = filtered.filter(p => p.customizable);
  }

  if (currentSort === 'price-asc') {
    filtered.sort((a, b) => a.price - b.price);
  } else if (currentSort === 'price-desc') {
    filtered.sort((a, b) => b.price - a.price);
  } else if (currentSort === 'newest') {
    filtered = filtered.filter(p => p.isNew).concat(filtered.filter(p => !p.isNew));
  }

  if (filtered.length === 0) {
    grid.innerHTML = '<p class="loading-text">No products found.</p>';
    return;
  }

  grid.innerHTML = filtered.map(product => `
    <div class="product-card" onclick="location.href='product.html?id=${product.id}'">
      ${product.image
        ? `<img src="${product.image}" class="product-card__img" alt="${product.name}" />`
        : `<div class="product-card__img-placeholder">No Image</div>`
      }
      <div class="product-card__info">
        <p class="product-card__name">${product.name}</p>
        <p class="product-card__category">${product.category}</p>
       <div class="product-card__pricing">
  <span class="product-card__price">${formatPrice(product.price)}</span>
  ${product.originalPrice ? `<span class="product-card__original-price">${formatPrice(product.originalPrice)}</span>` : ''}
</div>
        <div class="product-card__rating">
          <span class="stars">${renderStars(product.rating)}</span>
          <span class="review-count">(${product.reviewCount})</span>
        </div>
        <div class="product-card__badges">
          ${product.customizable ? '<span class="badge badge--custom">✦ Available for Customization</span>' : ''}
          ${product.isNew ? '<span class="badge badge--new">New</span>' : ''}
        </div>
        <button class="product-card__btn">View Product</button>
      </div>
    </div>
  `).join('');
}

// ── CATEGORY FILTERS ──
document.querySelectorAll('.filter-item').forEach(item => {
  item.addEventListener('click', () => {
    document.querySelectorAll('.filter-item').forEach(i => i.classList.remove('active'));
    item.classList.add('active');
    currentCategory = item.dataset.category;
    document.getElementById('active-category').textContent =
      currentCategory === 'all' ? 'All' : item.textContent;
    renderProducts();
  });
});

// ── SEARCH ──
document.getElementById('search-input').addEventListener('input', (e) => {
  currentSearch = e.target.value;
  renderProducts();
});

// ── PRICE RANGE ──
const priceRange = document.getElementById('price-range');
const priceValue = document.getElementById('price-value');

priceRange.addEventListener('input', () => {
  maxPrice = parseInt(priceRange.value);
  priceValue.textContent = formatPrice(maxPrice);
  renderProducts();
});

// ── CUSTOM FILTER ──
document.getElementById('custom-filter').addEventListener('change', (e) => {
  customOnly = e.target.checked;
  renderProducts();
});

// ── CHECK URL PARAMS ──
const urlParams = new URLSearchParams(window.location.search);
const urlCategory = urlParams.get('category');
const urlFilter = urlParams.get('filter');

if (urlCategory) {
  currentCategory = urlCategory;
  const matchingFilter = document.querySelector(`.filter-item[data-category="${urlCategory}"]`);
  if (matchingFilter) {
    document.querySelectorAll('.filter-item').forEach(i => i.classList.remove('active'));
    matchingFilter.classList.add('active');
    document.getElementById('active-category').textContent = matchingFilter.textContent;
  }
}

if (urlFilter === 'custom') {
  customOnly = true;
  document.getElementById('custom-filter').checked = true;
}

// ── LOAD FROM FIRESTORE ──
async function loadProducts() {
  const grid = document.getElementById('catalog-products');
  grid.innerHTML = '<p class="loading-text">Loading products...</p>';
  try {
    const snapshot = await getDocs(collection(db, 'products'));
    dummyProducts.length = 0;
    snapshot.forEach(doc => {
      dummyProducts.push({ id: doc.id, ...doc.data() });
    });
    renderProducts();
  } catch (err) {
    grid.innerHTML = '<p class="loading-text">Failed to load products.</p>';
    console.error(err);
  }
}

loadProducts();