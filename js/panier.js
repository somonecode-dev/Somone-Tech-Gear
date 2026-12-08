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
        <div class="empty-icon"><i data-lucide="shopping-cart"></i></div>
        <h2>Votre panier est vide</h2>
        <p>Découvrez nos équipements haute performance et ajoutez vos coups de cœur !</p>
        <a href="produits.html" class="btn-primary">Explorer la boutique</a>
      </div>
    `;
    if (window.lucide) lucide.createIcons();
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
          <i data-lucide="trash-2"></i>
        </button>
      </div>
    `;
  }).join('');

  if (window.lucide) lucide.createIcons();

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
function openModal({ icon, title, message, showCancel = false, confirmText = 'Confirmer', onConfirm }) {
  const modal = document.getElementById('custom-modal');
  const modalIcon = document.getElementById('modal-icon');
  const modalTitle = document.getElementById('modal-title');
  const modalMessage = document.getElementById('modal-message');
  const cancelBtn = document.getElementById('modal-cancel-btn');
  const confirmBtn = document.getElementById('modal-confirm-btn');

  modalIcon.innerHTML = icon || '<i data-lucide="info"></i>';
  if (window.lucide) lucide.createIcons();
  modalTitle.textContent = title;
  modalMessage.textContent = message;

  cancelBtn.style.display = showCancel ? 'inline-block' : 'none';

  const newConfirmBtn = confirmBtn.cloneNode(true);
  newConfirmBtn.textContent = confirmText;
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
    icon: '<i data-lucide="trash-2"></i>',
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

// Gestion de la sélection du fournisseur mobile pour le paiement
let selectedMobileProvider = 'Wave';

// Mettre à jour l'interface en fonction du mode de paiement sélectionné
function selectMobileProvider(provider) {
  selectedMobileProvider = provider;
  document.querySelectorAll('.provider-pill').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.provider === provider);
  });
  const subLabel = document.getElementById('mobile-provider-label');
  if (subLabel) subLabel.textContent = provider;
  handlePaymentModeUI();
}

function handlePaymentModeUI() {
  const checkedRadio = document.querySelector('input[name="paymentCategory"]:checked');
  const category = checkedRadio ? checkedRadio.value : 'mobile';
  const hiddenInput = document.getElementById('payment-method');
  const providerBox = document.getElementById('mobile-provider-switch');

  document.querySelectorAll('.payment-card').forEach(card => {
    card.classList.toggle('active', card.dataset.paymentGroup === category);
  });

  if (providerBox) {
    providerBox.style.display = category === 'mobile' ? 'flex' : 'none';
  }

  if (!hiddenInput) return;
  if (category === 'mobile') {
    hiddenInput.value = selectedMobileProvider;
  } else if (category === 'card') {
    hiddenInput.value = 'Carte bancaire';
  } else {
    hiddenInput.value = 'Paiement à la livraison';
  }
}

// Ouvrir le formulaire de validation de commande
function openCheckoutModal() {
  const panier = JSON.parse(localStorage.getItem('panier')) || [];
  if (panier.length === 0) return;

  const modal = document.getElementById('checkout-modal');
  const summaryBox = document.getElementById('checkout-summary-box');
  if (!modal) return;

  let subtotal = 0;
  const itemsRows = panier.map(item => {
    const product = findCatalogProduct(item.id);
    const name = product ? (product.name || product.nom) : 'Produit';
    const price = product ? Number(product.price ?? product.prix ?? 0) : Number(item.price || 0);
    const qty = Number(item.quantite || 1);
    const lineTotal = price * qty;
    subtotal += lineTotal;

    return `
      <div class="checkout-summary-item">
        <span>${name} <strong>(x${qty})</strong></span>
        <span>${lineTotal.toLocaleString('fr-FR')} FCFA</span>
      </div>
    `;
  }).join('');

  const shippingFee = subtotal > 0 ? 2000 : 0;
  const numericTotal = subtotal + shippingFee;

  if (summaryBox) {
    summaryBox.innerHTML = `
      <div class="checkout-summary-items">${itemsRows}</div>
      <div class="checkout-summary-line">
        <span>Livraison</span>
        <span>${shippingFee.toLocaleString('fr-FR')} FCFA</span>
      </div>
      <div class="checkout-summary-total">
        <span>Total à payer</span>
        <strong>${numericTotal.toLocaleString('fr-FR')} FCFA</strong>
      </div>
    `;
  }

  selectedMobileProvider = 'Wave';
  selectMobileProvider('Wave');
  const mobileRadio = document.querySelector('input[name="paymentCategory"][value="mobile"]');
  if (mobileRadio) mobileRadio.checked = true;
  handlePaymentModeUI();

  modal.dataset.totalPrice = String(numericTotal);
  modal.classList.add('active');
}

function closeCheckoutModal() {
  const modal = document.getElementById('checkout-modal');
  if (modal) modal.classList.remove('active');
}

// 2. Valider la commande depuis le formulaire et l'envoyer à l'API MongoDB (/api/orders)
async function submitCheckoutOrder(event) {
  if (event) event.preventDefault();

  const panier = JSON.parse(localStorage.getItem('panier')) || [];
  if (panier.length === 0) return;

  const modal = document.getElementById('checkout-modal');
  const form = document.getElementById('checkout-form');

  const addressVal = document.getElementById('shipping-address')?.value.trim();
  const cityVal = document.getElementById('shipping-city')?.value.trim();
  const countryVal = document.getElementById('shipping-country')?.value.trim();
  const paymentVal = document.getElementById('payment-method')?.value || 'Paiement à la livraison';

  if (!addressVal || !cityVal || !countryVal) return;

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
  const numericTotal = Number(modal?.dataset.totalPrice) || (subtotal + shippingFee);

  const orderPayload = {
    orderItems,
    shippingAddress: {
      address: addressVal,
      city: cityVal,
      country: countryVal,
      postalCode: 'N/A'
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
      total: `${numericTotal.toLocaleString('fr-FR')} FCFA`,
      shippingAddress: orderPayload.shippingAddress,
      paymentMethod: paymentVal
    };

    const commandes = JSON.parse(localStorage.getItem('commandes')) || [];
    commandes.unshift(nouvelleCommande);
    localStorage.setItem('commandes', JSON.stringify(commandes));

    closeCheckoutModal();
    if (form) form.reset();

    openModal({
      icon: '<i data-lucide="party-popper"></i>',
      title: 'Commande Confirmée !',
      message: `Merci pour votre achat. Votre commande N° ${commandId} a bien été enregistrée dans notre base de données.`,
      showCancel: false,
      confirmText: 'Fermer',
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
      icon: '<i data-lucide="alert-triangle"></i>',
      title: 'Erreur de commande',
      message: `Impossible d'enregistrer la commande sur le serveur : ${error.message}`,
      showCancel: false
    });
  }
}

async function processCheckout() {
  openCheckoutModal();
}

// Affichage de l'Historique des Commandes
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
    <div class="history-actions">
      <button type="button" onclick="clearOrderHistory()" class="btn-secondary history-clear-btn"><i data-lucide="trash-2"></i> Vider l'historique</button>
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
        <div class="order-item-row">
          <div class="order-item-main">
            <img
              src="${mainImage}"
              alt="${name}"
              class="order-item-thumb"
              onclick="openQuickView('${pid}', true)"
              onerror="this.src='https://via.placeholder.com/60x60?text=Somone'"
            >
            <div class="order-item-meta">
              <h4 class="order-item-name" onclick="openQuickView('${pid}', true)">${name}</h4>
              <span class="order-item-qty">Quantité : <strong>x${item.quantite}</strong></span>
            </div>
          </div>
          <span class="order-item-subtotal">${(price * item.quantite).toLocaleString('fr-FR')} FCFA</span>
        </div>
      `;
    }).join('');

    return `
      <div class="order-card">
        <div class="order-header">
          <div class="order-header-left">
            <span class="order-id">${cmd.id}</span>
            <span class="order-date">• ${cmd.date}</span>
          </div>
          <div class="order-header-right">
            <span class="order-status">Enregistrée</span>
            <button
              type="button"
              onclick="deleteSingleOrder('${cmd.id}')"
              class="order-delete-btn"
              title="Supprimer cette commande"
            ><i data-lucide="trash-2"></i></button>
          </div>
        </div>
        <div class="order-body">
          ${itemsHTML}
        </div>
        <div class="order-footer">
          <span class="order-total-label">Total réglé :</span>
          <strong class="order-total">${cmd.total}</strong>
        </div>
      </div>
    `;
  }).join('');

  container.innerHTML = html;
  if (window.lucide) lucide.createIcons();
}

// Supprimer une commande spécifique
function deleteSingleOrder(orderId) {
  const performDelete = () => {
    const commandes = JSON.parse(localStorage.getItem('commandes')) || [];
    const updatedCommandes = commandes.filter(cmd => String(cmd.id) !== String(orderId));
    localStorage.setItem('commandes', JSON.stringify(updatedCommandes));
    renderOrdersHistory();
  };

  if (typeof openModal === 'function') {
    openModal({
      icon: '<i data-lucide="trash-2"></i>',
      title: 'Supprimer cette commande ?',
      message: `Voulez-vous vraiment supprimer la commande ${orderId} de votre historique ?`,
      showCancel: true,
      onConfirm: performDelete
    });
  } else {
    performDelete();
  }
}

// Vider tout l'historique des commandes
function clearOrderHistory() {
  if (typeof openModal === 'function') {
    openModal({
      icon: '<i data-lucide="trash-2"></i>',
      title: "Vider l'historique ?",
      message: "Êtes-vous sûr de vouloir supprimer toutes vos anciennes commandes ?",
      showCancel: true,
      onConfirm: () => {
        localStorage.setItem('commandes', JSON.stringify([]));
        renderOrdersHistory();
      }
    });
  } else {
    localStorage.setItem('commandes', JSON.stringify([]));
    renderOrdersHistory();
  }
}