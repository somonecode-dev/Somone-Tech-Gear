const ORDERS_API_URL = 'https://somone-tech-gear-backend.onrender.com/api/orders';
const PANIER_PRODUCTS_API_URL = 'https://somone-tech-gear-backend.onrender.com/api/products';
let cartCatalogProducts = [];

document.addEventListener('DOMContentLoaded', async () => {
  await loadCartCatalog();
  renderCart();
  renderOrdersHistory();
});

async function loadCartCatalog() {
  if (typeof window.getStoreProducts === 'function') {
    cartCatalogProducts = await window.getStoreProducts();
    return;
  }

  try {
    const res = await fetch(PANIER_PRODUCTS_API_URL);
    if (!res.ok) throw new Error(`Erreur HTTP ${res.status}`);
    const data = await res.json();
    const list = Array.isArray(data) ? data : (data.products || []);
    cartCatalogProducts = list.map(raw => ({
      ...raw,
      id: String(raw._id || raw.id),
      nom: raw.name || raw.nom || 'Produit',
      prix: Number(raw.price ?? raw.prix ?? 0),
      categorie: raw.category || raw.categorie || 'Général',
      images: Array.isArray(raw.images) && raw.images.length > 0
        ? raw.images
        : (raw.image ? [raw.image] : ['https://via.placeholder.com/100x100?text=Somone+Gear'])
    }));
  } catch (error) {
    console.warn("Repli sur PRODUITS local dans panier.js :", error.message);
    cartCatalogProducts = (typeof PRODUITS !== 'undefined') ? PRODUITS : [];
  }
}

function findCatalogProduct(productId) {
  return cartCatalogProducts.find(p => String(p._id || p.id) === String(productId)) || null;
}

// Affichage principal du panier
function renderCart() {
  const container = document.getElementById('cart-items-container');
  const summaryBlock = document.getElementById('cart-summary');
  if (!container) return;

  const panier = JSON.parse(localStorage.getItem('panier')) || [];

  if (panier.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <div class="empty-icon">🛒</div>
        <h2>Votre panier est vide</h2>
        <p>Découvrez nos équipements haute performance et ajoutez vos coups de cœur !</p>
        <a href="produits.html" class="btn-primary">Explorer la boutique</a>
      </div>
    `;
    if (summaryBlock) summaryBlock.style.display = 'none';
    return;
  }

  if (summaryBlock) summaryBlock.style.display = 'block';

  let subtotal = 0;

  container.innerHTML = panier.map(item => {
    const product = findCatalogProduct(item.id);
    if (!product) return '';

    const pid = String(product._id || product.id).replace(/'/g, "\\'");
    const name = product.name || product.nom;
    const price = Number(product.price ?? product.prix ?? 0);
    const category = product.category || product.categorie || 'Général';
    const itemTotal = price * item.quantite;
    subtotal += itemTotal;

    const mainImage = (product.images && product.images.length > 0)
      ? product.images[0]
      : (product.image || 'https://via.placeholder.com/100x100?text=Somone+Gear');

    return `
      <div class="cart-card">
        <img src="${mainImage}" alt="${name}" class="cart-item-img" style="cursor: pointer;" onclick="openQuickView('${pid}')" onerror="this.src='https://via.placeholder.com/100x100?text=Somone+Gear'">
        
        <div class="cart-item-details">
          <span class="cart-item-category">${category}</span>
          <h3 class="cart-item-title" style="cursor: pointer;" onclick="openQuickView('${pid}')">
            ${name}
          </h3>
          <span class="cart-item-unit-price">${price.toLocaleString('fr-FR')} FCFA / unité</span>
        </div>

        <div class="cart-item-quantity">
          <button class="qty-btn" onclick="updateQuantity('${pid}', -1)">-</button>
          <span class="qty-value">${item.quantite}</span>
          <button class="qty-btn" onclick="updateQuantity('${pid}', 1)">+</button>
        </div>

        <div class="cart-item-total">
          <span>${itemTotal.toLocaleString('fr-FR')} FCFA</span>
        </div>

        <button class="remove-btn" onclick="removeFromCart('${pid}')" title="Supprimer">
          🗑️
        </button>
      </div>
    `;
  }).join('');

  updateSummaryCalculations(subtotal);
}

// Mise à jour des montants du récapitulatif
function updateSummaryCalculations(subtotal) {
  const shippingFee = subtotal > 0 ? 2000 : 0;
  const total = subtotal + shippingFee;

  const subtotalEl = document.getElementById('summary-subtotal');
  const shippingEl = document.getElementById('summary-shipping');
  const totalEl = document.getElementById('summary-total');

  if (subtotalEl) subtotalEl.textContent = `${subtotal.toLocaleString('fr-FR')} FCFA`;
  if (shippingEl) shippingEl.textContent = `${shippingFee.toLocaleString('fr-FR')} FCFA`;
  if (totalEl) totalEl.textContent = `${total.toLocaleString('fr-FR')} FCFA`;
}

// Modifier la quantité (+1 ou -1)
function updateQuantity(productId, change) {
  let panier = JSON.parse(localStorage.getItem('panier')) || [];
  const itemIndex = panier.findIndex(item => String(item.id) === String(productId));

  if (itemIndex !== -1) {
    panier[itemIndex].quantite += change;

    if (panier[itemIndex].quantite <= 0) {
      panier.splice(itemIndex, 1);
    }

    localStorage.setItem('panier', JSON.stringify(panier));
    renderCart();
    if (typeof updateBadges === 'function') updateBadges();
  }
}

// Supprimer un article
function removeFromCart(productId) {
  let panier = JSON.parse(localStorage.getItem('panier')) || [];
  panier = panier.filter(item => String(item.id) !== String(productId));

  localStorage.setItem('panier', JSON.stringify(panier));
  renderCart();
  if (typeof updateBadges === 'function') updateBadges();
}

// Fonction générique pour afficher la modale
function openModal({ icon, title, message, showCancel = false, onConfirm }) {
  const modal = document.getElementById('custom-modal');
  const modalIcon = document.getElementById('modal-icon');
  const modalTitle = document.getElementById('modal-title');
  const modalMessage = document.getElementById('modal-message');
  const cancelBtn = document.getElementById('modal-cancel-btn');
  const confirmBtn = document.getElementById('modal-confirm-btn');

  modalIcon.textContent = icon || 'ℹ️';
  modalTitle.textContent = title;
  modalMessage.textContent = message;

  cancelBtn.style.display = showCancel ? 'inline-block' : 'none';

  const newConfirmBtn = confirmBtn.cloneNode(true);
  confirmBtn.parentNode.replaceChild(newConfirmBtn, confirmBtn);

  newConfirmBtn.addEventListener('click', () => {
    modal.classList.remove('active');
    if (onConfirm) onConfirm();
  });

  cancelBtn.onclick = () => modal.classList.remove('active');

  modal.classList.add('active');
}

// 1. Vider le panier avec confirmation
function clearCart() {
  openModal({
    icon: '🗑️',
    title: 'Vider le panier ?',
    message: 'Êtes-vous sûr de vouloir retirer tous les articles de votre panier ?',
    showCancel: true,
    onConfirm: () => {
      localStorage.setItem('panier', JSON.stringify([]));
      renderCart();
      if (typeof updateBadges === 'function') updateBadges();
    }
  });
}

// 2. Valider la commande et l'envoyer à l'API MongoDB (/api/orders)
async function processCheckout() {
  const panier = JSON.parse(localStorage.getItem('panier')) || [];
  if (panier.length === 0) return;

  let subtotal = 0;
  const orderItems = [];

  for (const item of panier) {
    const product = findCatalogProduct(item.id);
    if (product) {
      const price = Number(product.price ?? product.prix ?? 0);
      subtotal += price * item.quantite;
      orderItems.push({
        product: String(product._id || product.id),
        quantity: Number(item.quantite)
      });
    }
  }

  const shippingFee = subtotal > 0 ? 2000 : 0;
  const numericTotal = subtotal + shippingFee;

  // Récupère les champs d'adresse s'ils existent sur panier.html, sinon valeurs par défaut propres
  const addressVal = document.getElementById('shipping-address')?.value.trim() || 'Somone / Dakar';
  const cityVal = document.getElementById('shipping-city')?.value.trim() || 'Dakar';
  const postalVal = document.getElementById('shipping-postal')?.value.trim() || '12500';
  const countryVal = document.getElementById('shipping-country')?.value.trim() || 'Sénégal';
  const paymentVal = document.getElementById('payment-method')?.value || 'Paiement à la livraison';

  const orderPayload = {
    orderItems,
    shippingAddress: {
      address: addressVal,
      city: cityVal,
      postalCode: postalVal,
      country: countryVal
    },
    paymentMethod: paymentVal,
    totalPrice: numericTotal
  };

  try {
    const response = await fetch(ORDERS_API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(orderPayload)
    });

    const savedOrder = await response.json();
    if (!response.ok) {
      throw new Error(savedOrder.message || `Erreur HTTP ${response.status}`);
    }

    const commandId = savedOrder._id
      ? 'CMD-' + String(savedOrder._id).slice(-6).toUpperCase()
      : 'CMD-' + Math.floor(100000 + Math.random() * 900000);

    const nouvelleCommande = {
      id: commandId,
      mongoId: savedOrder._id || null,
      date: new Date().toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }),
      articles: panier,
      total: `${numericTotal.toLocaleString('fr-FR')} FCFA`
    };

    const commandes = JSON.parse(localStorage.getItem('commandes')) || [];
    commandes.unshift(nouvelleCommande);
    localStorage.setItem('commandes', JSON.stringify(commandes));

    openModal({
      icon: '🎉',
      title: 'Commande Confirmée !',
      message: `Merci pour votre achat. Votre commande N° ${commandId} a bien été enregistrée dans notre base de données.`,
      showCancel: false,
      onConfirm: () => {
        localStorage.setItem('panier', JSON.stringify([]));
        renderCart();
        renderOrdersHistory();
        if (typeof updateBadges === 'function') updateBadges();
      }
    });
  } catch (error) {
    console.error("Erreur lors de l'envoi de la commande :", error);
    openModal({
      icon: '⚠️',
      title: 'Erreur de commande',
      message: `Impossible d'enregistrer la commande sur le serveur : ${error.message}`,
      showCancel: false
    });
  }
}

// --- Affichage de l'Historique des Commandes ---
function renderOrdersHistory() {
  const container = document.getElementById('orders-history-container');
  if (!container) return;

  const commandes = JSON.parse(localStorage.getItem('commandes')) || [];

  if (commandes.length === 0) {
    container.innerHTML = `
      <div class="empty-orders">
        <p>Aucune commande passée pour le moment.</p>
      </div>
    `;
    return;
  }

  let html = `
    <div class="history-actions" style="margin-bottom: 15px; text-align: right;">
      <button onclick="clearOrderHistory()" class="btn-secondary" style="padding: 6px 12px; font-size: 0.9rem; cursor: pointer;">🗑️ Vider l'historique</button>
    </div>
  `;

  html += commandes.map(cmd => {
    const itemsHTML = cmd.articles.map(item => {
      const product = findCatalogProduct(item.id);
      if (!product) return '';

      const pid = String(product._id || product.id).replace(/'/g, "\\'");
      const name = product.name || product.nom;
      const price = Number(product.price ?? product.prix ?? 0);
      const mainImage = (product.images && product.images.length > 0)
        ? product.images[0]
        : (product.image || 'https://via.placeholder.com/60x60?text=Somone');

      return `
        <div class="order-item-row" style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 10px; padding: 6px 0; border-bottom: 1px solid rgba(255,255,255,0.05);">
          <div style="display: flex; align-items: center; gap: 12px;">
            <img src="${mainImage}" alt="${name}" style="width: 50px; height: 50px; object-fit: cover; border-radius: 6px; cursor: pointer;" onclick="openQuickView('${pid}')" onerror="this.src='https://via.placeholder.com/60x60?text=Somone'">
            <div>
              <h4 style="margin: 0; font-size: 0.95rem; cursor: pointer; color: #f8fafc;" onclick="openQuickView('${pid}')">${name}</h4>
              <span style="font-size: 0.85rem; color: #94a3b8;">Quantité : <strong>x${item.quantite}</strong></span>
            </div>
          </div>
          <span style="font-weight: 500; color: #38bdf8;">${(price * item.quantite).toLocaleString('fr-FR')} FCFA</span>
        </div>
      `;
    }).join('');

    return `
      <div class="order-card" style="position: relative; margin-bottom: 20px; border: 1px solid rgba(255,255,255,0.1); padding: 20px; border-radius: 10px; background: rgba(15, 23, 42, 0.6);">
        <div class="order-header" style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 15px; padding-bottom: 10px; border-bottom: 1px solid rgba(255,255,255,0.1);">
          <div>
            <span class="order-id" style="font-weight: bold; color: #38bdf8; font-size: 1.05rem;">${cmd.id}</span>
            <span class="order-date" style="color: #94a3b8; margin-left: 8px;">• ${cmd.date}</span>
          </div>
          <div style="display: flex; align-items: center; gap: 12px;">
            <span class="order-status" style="font-size: 0.85rem; background: rgba(16, 185, 129, 0.15); color: #10b981; padding: 4px 10px; border-radius: 20px;">Enregistrée</span>
            <button onclick="deleteSingleOrder('${cmd.id}')" style="background: none; border: none; cursor: pointer; color: #ef4444; font-size: 1rem;" title="Supprimer cette commande">🗑️</button>
          </div>
        </div>
        <div class="order-body">
          ${itemsHTML}
        </div>
        <div class="order-footer" style="display: flex; justify-content: space-between; align-items: center; margin-top: 15px; padding-top: 10px; border-top: 1px solid rgba(255,255,255,0.1);">
          <span style="color: #94a3b8;">Total réglé :</span>
          <strong class="order-total" style="color: #38bdf8; font-size: 1.1rem;">${cmd.total}</strong>
        </div>
      </div>
    `;
  }).join('');

  container.innerHTML = html;
}

function deleteSingleOrder(orderId) {
  let commandes = JSON.parse(localStorage.getItem('commandes')) || [];
  commandes = commandes.filter(cmd => cmd.id !== orderId);
  localStorage.setItem('commandes', JSON.stringify(commandes));
  renderOrdersHistory();
}

function clearOrderHistory() {
  openModal({
    icon: '🗑️',
    title: "Vider l'historique ?",
    message: "Êtes-vous sûr de vouloir supprimer toutes vos anciennes commandes ?",
    showCancel: true,
    onConfirm: () => {
      localStorage.setItem('commandes', JSON.stringify([]));
      renderOrdersHistory();
    }
  });
}