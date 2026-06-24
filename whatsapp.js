// ── WHATSAPP HELPER ──
import { db } from './firebase.js';
import { doc, getDoc } from "https://www.gstatic.com/firebasejs/11.1.0/firebase-firestore.js";

// Default fallback numbers (in case settings aren't loaded)
const DEFAULT_NUMBERS = {
  customerCare: '2349066000980',
  paymentConfirmation: '2349066000980',
  deliveryLogistics: '2349066000980',
  admin: '2349066000980'
};

// Cache to avoid repeated Firestore reads
let whatsappCache = null;
let cacheTime = 0;
const CACHE_DURATION = 60000; // 1 minute

export async function getWhatsAppNumber(role = 'customerCare') {
  // Return from cache if fresh
  if (whatsappCache && Date.now() - cacheTime < CACHE_DURATION) {
    return whatsappCache[role] || DEFAULT_NUMBERS[role];
  }

  try {
    const docRef = doc(db, 'settings', 'whatsapp');
    const docSnap = await getDoc(docRef);
    if (docSnap.exists()) {
      whatsappCache = docSnap.data();
      cacheTime = Date.now();
      return whatsappCache[role] || DEFAULT_NUMBERS[role];
    }
  } catch (err) {
    console.error('Failed to load WhatsApp settings:', err);
  }

  return DEFAULT_NUMBERS[role];
}

export function buildWhatsAppUrl(number, message) {
  const cleanNumber = number.replace(/[^0-9]/g, '');
  // Correctly insert the cleanNumber into the URL
  return `https://wa.me/${cleanNumber}?text=${encodeURIComponent(message)}`;
}