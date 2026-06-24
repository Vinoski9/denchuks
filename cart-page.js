// ── CART-PAGE.JS ──
import { getCart, getCartTotal, updateCartQuantity, removeFromCart, clearCart } from '/js/cart.js';

// ── RENDER CART ──
function renderCart() {
  const cart = getCart();
  const cartItems = document.getElementById('cart-items');
  const cartSummary = document.getElementById('cart-summary');
  const emptyCart = document.getElementById('empty-cart');
  const cartSection = document.querySelector('.cart-section');

  if (cart.length === 0) {
    cartSection.style.display = 'none';
    emptyCart.style.display = 'block';
    return;
  }

  cartSection.style.display = 'flex';
  emptyCart.style.display = 'none';

  // Render items
  cartItems.innerHTML = cart.map((item, index) => `
    <div class="cart-item">
      <div class="cart-item__img">
        ${item.image
          ? `<img src="${item.image}" alt="${item.name}" />`
          : 'No Image'
        }
      </div>
      <div class="cart-item__details">
        <p class="cart-item__name">${item.name}</p>
        <p class="cart-item__category">${item.category}</p>
        <p class="cart-item__price">₦${item.price.toLocaleString('en-NG')}</p>
        ${item.customization ? `
          <div class="cart-item__customization">
            ${item.customization.color ? `<p>Color: <span>${item.customization.color}</span></p>` : ''}
            ${item.customization.text ? `<p>Text: <span>${item.customization.text}</span></p>` : ''}
            ${item.customization.instructions ? `<p>Instructions: <span>${item.customization.instructions}</span></p>` : ''}
          </div>
        ` : ''}
        <div class="cart-item__controls">
          <div class="cart-item__qty">
            <button onclick="changeQty(${index}, ${item.quantity - 1})">−</button>
            <span>${item.quantity}</span>
            <button onclick="changeQty(${index}, ${item.quantity + 1})">+</button>
          </div>
          <button class="cart-item__remove" onclick="removeItem(${index})">Remove</button>
          <span class="cart-item__subtotal">
            Subtotal: ₦${(item.price * item.quantity).toLocaleString('en-NG')}
          </span>
        </div>
      </div>
    </div>
  `).join('');

  // Update summary
  const total = getCartTotal();
  document.getElementById('summary-subtotal').textContent = '₦' + total.toLocaleString('en-NG');
  document.getElementById('summary-total').textContent = '₦' + total.toLocaleString('en-NG');
}

// ── CHANGE QUANTITY ──
function changeQty(index, newQty) {
  updateCartQuantity(index, newQty);
  renderCart();
}

// ── REMOVE ITEM ──
function removeItem(index) {
  removeFromCart(index);
  renderCart();
}

window.changeQty = changeQty;
window.removeItem = removeItem;

// ── CLEAR CART ──
document.getElementById('clear-cart-btn').addEventListener('click', () => {
  if (confirm('Are you sure you want to clear your cart?')) {
    clearCart();
    renderCart();
  }
});

// ── CHECKOUT ──
document.getElementById('checkout-btn').addEventListener('click', () => {
  const cart = getCart();
  if (cart.length === 0) return;
  window.location.href = 'checkout.html';
});

// ── INIT ──
document.addEventListener('DOMContentLoaded', renderCart);