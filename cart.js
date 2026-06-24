// ── CART.JS ──
import { getWhatsAppNumber, buildWhatsAppUrl } from './whatsapp.js';

const CART_KEY = 'denchuks-cart';
const WHATSAPP_NUMBER = '2349066000980'; // Fallback

// ── GET CART ──
function getCart() {
  try {
    return JSON.parse(localStorage.getItem(CART_KEY)) || [];
  } catch {
    return [];
  }
}

// ── SAVE CART ──
function saveCart(cart) {
  localStorage.setItem(CART_KEY, JSON.stringify(cart));
  updateCartCount();
}

// ── ADD TO CART ──
function addToCart(product, quantity = 1, customization = null) {
  const cart = getCart();

  const existingIndex = cart.findIndex(
    item => item.id === product.id && !item.customization && !customization
  );

  if (existingIndex !== -1) {
    cart[existingIndex].quantity += quantity;
  } else {
    cart.push({
      id: product.id,
      name: product.name,
      category: product.category,
      price: product.price,
      image: product.image || null,
      quantity,
      customization,
    });
  }

  saveCart(cart);
}

// ── REMOVE FROM CART ──
function removeFromCart(index) {
  const cart = getCart();
  cart.splice(index, 1);
  saveCart(cart);
}

// ── UPDATE QUANTITY ──
function updateCartQuantity(index, newQuantity) {
  const cart = getCart();
  if (newQuantity < 1) {
    removeFromCart(index);
    return;
  }
  cart[index].quantity = newQuantity;
  saveCart(cart);
}

// ── CLEAR CART ──
function clearCart() {
  localStorage.removeItem(CART_KEY);
  updateCartCount();
}

// ── GET CART TOTAL ──
function getCartTotal() {
  return getCart().reduce((total, item) => total + item.price * item.quantity, 0);
}

// ── GET CART COUNT ──
function getCartCount() {
  return getCart().reduce((total, item) => total + item.quantity, 0);
}

// ── UPDATE CART COUNT ──
function updateCartCount() {
  const countEl = document.getElementById('cart-count');
  if (countEl) countEl.textContent = getCartCount();
  const sideCount = document.getElementById('sidenav-cart-count');
  if (sideCount) sideCount.textContent = getCartCount();
}

// ── BUILD WHATSAPP CART MESSAGE ──
function buildCartWhatsAppMessage() {
  const cart = getCart();
  if (cart.length === 0) return '';

  let message = `Hello Denchuks! I'd like to order the following:\n\n`;

  cart.forEach((item, index) => {
    message += `${index + 1}. *${item.name}*\n`;
    message += `   💰 Price: ₦${item.price.toLocaleString('en-NG')}\n`;
    message += `   📦 Quantity: ${item.quantity}\n`;
    message += `   💵 Subtotal: ₦${(item.price * item.quantity).toLocaleString('en-NG')}\n`;

    if (item.customization) {
      const c = item.customization;
      message += `   ✏️ Customization:\n`;
      if (c.color) message += `      • Color: ${c.color}\n`;
      if (c.text) message += `      • Text/Name: ${c.text}\n`;
      if (c.instructions) message += `      • Instructions: ${c.instructions}\n`;
    }
    message += `\n`;
  });

  message += `🧾 *Total: ₦${getCartTotal().toLocaleString('en-NG')}*\n\n`;
  message += `Please confirm availability and delivery details. Thank you!`;
  return message;
}

// ── GET WHATSAPP LINK FOR CART ──
async function getCartWhatsAppLink() {
  const message = buildCartWhatsAppMessage();
  if (!message) return null;
  
  try {
    const waNumber = await getWhatsAppNumber('customerCare');
    return buildWhatsAppUrl(waNumber, message);
  } catch (err) {
    console.error('Failed to get WhatsApp number:', err);
    return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
  }
}

// ── OPEN CART WHATSAPP ──
async function openCartWhatsApp() {
  const link = await getCartWhatsAppLink();
  if (link) window.open(link, '_blank');
}

// ── INIT ──
updateCartCount();

export { 
  addToCart, 
  removeFromCart, 
  updateCartQuantity, 
  clearCart, 
  getCart, 
  getCartTotal, 
  getCartCount, 
  updateCartCount, 
  buildCartWhatsAppMessage,
  getCartWhatsAppLink,
  openCartWhatsApp,
  WHATSAPP_NUMBER
};