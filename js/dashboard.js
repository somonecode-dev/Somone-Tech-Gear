const DASH_API_BASE = 'https://somone-tech-gear-backend.onrender.com/api';
// const DASH_API_BASE = 'http://localhost:5000/api';
const DEFAULT_PRODUCT_IMAGE = 'https://via.placeholder.com/300x200?text=Somone+Gear';
const DEFAULT_ARTICLE_IMAGE = 'https://images.unsplash.com/photo-1518770660439-4636190af475';

document.addEventListener('DOMContentLoaded', () => {
  loadDashboardAll();

  const refreshBtn = document.getElementById('refresh-all-btn');
  if (refreshBtn) {
    refreshBtn.addEventListener('click', loadDashboardAll);
  }

  const productForm = document.getElementById('add-product-form');
  if (productForm) {
    productForm.addEventListener('submit', handleCreateProduct);
  }

  const articleForm = document.getElementById('add-article-form');
  if (articleForm) {
    articleForm.addEventListener('submit', handleCreateArticle);
  }
});

async function loadDashboardAll() {
  await Promise.all([
    loadProductsTable(),
    loadOrdersTable(),
    loadArticlesTable(),
    loadContactsTable()
  ]);
}

function collectProductImages() {
  const rawUrls = [
    document.getElementById('prod-image-1')?.value.trim(),
    document.getElementById('prod-image-2')?.value.trim(),
    document.getElementById('prod-image-3')?.value.trim()
  ].filter(Boolean);

  return rawUrls.length > 0 ? rawUrls : [DEFAULT_PRODUCT_IMAGE];
}

// --- PRODUITS ---
let productsCache = [];

function compressImageToDataURL(file, maxWidth = 900, quality = 0.8) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Lecture du fichier impossible'));
    reader.onload = (ev) => {
      const img = new Image();
      img.onerror = () => reject(new Error('Format image invalide'));
      img.onload = () => {
        const scale = Math.min(1, maxWidth / img.width);
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
  });
}

function setDropzonePreview(slot, src) {
  const preview = document.getElementById(`dropzone-preview-${slot}`);
  const clearBtn = document.getElementById(`dropzone-clear-${slot}`);
  if (!preview) return;
  const labels = {
    1: '<i data-lucide="camera"></i> Image 1 (principale) — Glisser ou cliquer',
    2: '<i data-lucide="image"></i> Image 2 (galerie) — Glisser ou cliquer',
    3: '<i data-lucide="image"></i> Image 3 (galerie) — Glisser ou cliquer'
  };
  const cleanSrc = (src || '').trim();
  if (cleanSrc) {
    preview.innerHTML = `<img src="${escapeHtmlAttr(cleanSrc)}" alt="Aperçu ${slot}">`;
    preview.classList.add('has-image');
    if (clearBtn) clearBtn.hidden = false;
  } else {
    preview.innerHTML = `<span class="dropzone-label">${labels[slot]}</span>`;
    preview.classList.remove('has-image');
    if (clearBtn) clearBtn.hidden = true;
    if (window.lucide) lucide.createIcons();
  }
}

function clearProductImageSlot(slot) {
  const fileInput = document.getElementById(`prod-file-${slot}`);
  const urlInput = document.getElementById(`prod-image-${slot}`);
  if (fileInput) fileInput.value = '';
  if (urlInput) urlInput.value = '';
  setDropzonePreview(slot, '');
}

function initProductDropzones() {
  document.querySelectorAll('.prod-dropzone').forEach((zone) => {
    const slot = zone.dataset.slot;
    const fileInput = document.getElementById(`prod-file-${slot}`);
    const urlInput = document.getElementById(`prod-image-${slot}`);
    const preview = document.getElementById(`dropzone-preview-${slot}`);
    const clearBtn = document.getElementById(`dropzone-clear-${slot}`);

    if (!fileInput || !urlInput || !preview) return;

    const handleFile = async (file) => {
      if (!file || !file.type.startsWith('image/')) return;
      try {
        const dataUrl = await compressImageToDataURL(file);
        urlInput.value = dataUrl;
        setDropzonePreview(slot, dataUrl);
      } catch (err) {
        alert(err.message || 'Erreur lors du traitement de l’image.');
      }
    };

    preview.addEventListener('click', () => fileInput.click());
    fileInput.addEventListener('change', (e) => handleFile(e.target.files?.[0]));

    if (clearBtn) {
      clearBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        clearProductImageSlot(slot);
      });
    }

    urlInput.addEventListener('input', () => setDropzonePreview(slot, urlInput.value));

    zone.addEventListener('dragover', (e) => {
      e.preventDefault();
      zone.classList.add('is-dragover');
    });
    zone.addEventListener('dragleave', () => zone.classList.remove('is-dragover'));
    zone.addEventListener('drop', (e) => {
      e.preventDefault();
      zone.classList.remove('is-dragover');
      const file = e.dataTransfer?.files?.[0];
      if (file) handleFile(file);
    });
  });
}

function resetProductFormState() {
  const form = document.getElementById('add-product-form');
  if (form) form.reset();
  const editIdInput = document.getElementById('prod-edit-id');
  if (editIdInput) editIdInput.value = '';
  const submitBtn = document.getElementById('prod-submit-btn');
  if (submitBtn) submitBtn.textContent = 'Ajouter le produit';
  const cancelBtn = document.getElementById('prod-cancel-edit-btn');
  if (cancelBtn) cancelBtn.hidden = true;
  [1, 2, 3].forEach((slot) => setDropzonePreview(slot, ''));
}

function startEditProduct(id) {
  const prod = productsCache.find((p) => String(p._id || p.id) === String(id));
  if (!prod) return;

  document.getElementById('prod-edit-id').value = String(prod._id || prod.id);
  document.getElementById('prod-name').value = prod.name || prod.nom || '';
  document.getElementById('prod-price').value = prod.price ?? prod.prix ?? '';
  document.getElementById('prod-stock').value = typeof prod.stock === 'number' ? prod.stock : 10;
  document.getElementById('prod-category').value = (prod.category || prod.categorie || '').toLowerCase();
  document.getElementById('prod-description').value = prod.description || '';

  const imgs = Array.isArray(prod.images) && prod.images.length > 0
    ? prod.images
    : (prod.image ? [prod.image] : []);

  [1, 2, 3].forEach((slot, idx) => {
    const val = imgs[idx] || '';
    const input = document.getElementById(`prod-image-${slot}`);
    if (input) input.value = val;
    setDropzonePreview(slot, val);
  });

  const submitBtn = document.getElementById('prod-submit-btn');
  if (submitBtn) submitBtn.textContent = 'Enregistrer les modifications';
  const cancelBtn = document.getElementById('prod-cancel-edit-btn');
  if (cancelBtn) cancelBtn.hidden = false;

  document.getElementById('section-produits')?.scrollIntoView({ behavior: 'smooth' });
}

document.addEventListener('DOMContentLoaded', () => {
  initProductDropzones();
  document.getElementById('prod-cancel-edit-btn')?.addEventListener('click', resetProductFormState);
});

async function loadProductsTable() {
  const tbody = document.getElementById('dash-products-body');
  const statEl = document.getElementById('stat-products');
  if (!tbody) return;

  try {
    const res = await fetch(`${DASH_API_BASE}/products`);
    const data = await res.json();
    const list = Array.isArray(data) ? data : (data.products || []);
    productsCache = list;

    if (statEl) statEl.textContent = list.length;

    if (list.length === 0) {
      tbody.innerHTML = `<tr><td colspan="7">Aucun produit enregistré.</td></tr>`;
      return;
    }

    tbody.innerHTML = list.map((p) => {
      const id = String(p._id || p.id);
      const name = p.name || p.nom || 'Produit';
      const category = p.category || p.categorie || 'Général';
      const price = Number(p.price ?? p.prix ?? 0);
      const stock = typeof p.stock === 'number' ? p.stock : 10;
      const imgs = Array.isArray(p.images) && p.images.length > 0
        ? p.images
        : (p.image ? [p.image] : [DEFAULT_PRODUCT_IMAGE]);

      const stockClass = stock <= 2 ? 'danger' : 'ok';

      return `
        <tr>
          <td>
            <img src="${imgs[0]}" alt="${escapeHtmlAttr(name)}" class="dash-thumb" onerror="this.src='${DEFAULT_PRODUCT_IMAGE}'">
          </td>
          <td><strong>${escapeHtmlAttr(name)}</strong></td>
          <td>${escapeHtmlAttr(category)}</td>
          <td>${price.toLocaleString('fr-FR')} FCFA</td>
          <td><span class="stock-badge ${stockClass}">${stock}</span></td>
          <td>${imgs.length}</td>
          <td class="dash-actions-cell">
            <button type="button" class="dash-btn-secondary" onclick="startEditProduct('${escapeHtmlAttr(id)}')">Modifier</button>
            <button type="button" class="dash-delete-btn" onclick="openDeleteProductModal('${escapeHtmlAttr(id)}')">Supprimer</button>
          </td>
        </tr>
      `;
    }).join('');
  } catch (err) {
    console.error('Erreur chargement produits dashboard :', err);
    tbody.innerHTML = `<tr><td colspan="7">Erreur de chargement des produits.</td></tr>`;
  }
}

async function handleCreateProduct(e) {
  e.preventDefault();

  const editId = document.getElementById('prod-edit-id')?.value.trim();
  const name = document.getElementById('prod-name').value.trim();
  const price = Number(document.getElementById('prod-price').value);
  const rawStock = document.getElementById('prod-stock').value.trim();
  const stock = rawStock === '' ? 10 : Math.max(0, Number(rawStock));
  const category = document.getElementById('prod-category').value.trim().toLowerCase();
  const description = document.getElementById('prod-description').value.trim();

  const images = [1, 2, 3]
    .map((slot) => document.getElementById(`prod-image-${slot}`)?.value.trim())
    .filter(Boolean);
  const mainImage = images[0] || DEFAULT_PRODUCT_IMAGE;

  const isEditing = Boolean(editId);
  const url = isEditing ? `${DASH_API_BASE}/products/${editId}` : `${DASH_API_BASE}/products`;
  const method = isEditing ? 'PUT' : 'POST';

  try {
    const res = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name,
        price,
        stock,
        category,
        image: mainImage,
        images,
        description
      })
    });

    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      throw new Error(errData.message || `Erreur HTTP ${res.status}`);
    }

    resetProductFormState();
    window.API_PRODUCTS_CACHE = null;
    await loadProductsTable();
  } catch (err) {
    alert(`Erreur lors de l'enregistrement du produit : ${err.message}`);
  }
}

// --- SUPPRESSION DE PRODUIT ---
let pendingDeleteProductId = null;

// fonction pour ouvrir la modale de confirmation de suppression de produit
function openDeleteProductModal(id) {
  const modal = document.getElementById('delete-product-modal');
  const msgEl = document.getElementById('delete-product-message');
  if (!modal || !id) return;

  pendingDeleteProductId = String(id);
  const prod = productsCache.find((p) => String(p._id || p.id) === pendingDeleteProductId);
  const prodName = prod ? (prod.name || prod.nom || 'ce produit') : 'ce produit';

  if (msgEl) {
    msgEl.innerHTML = `Voulez-vous vraiment supprimer <strong>${escapeHtmlAttr(prodName)}</strong> ? Cette action est irréversible.`;
  }

  modal.hidden = false;
}

// fonction pour fermer la modale de suppression de produit
function closeDeleteProductModal() {
  const modal = document.getElementById('delete-product-modal');
  pendingDeleteProductId = null;
  if (modal) modal.hidden = true;
}

// fonction pour supprimer le produit après confirmation
async function confirmDeleteProduct() {
  if (!pendingDeleteProductId) return;

  const confirmBtn = document.getElementById('confirm-delete-product-btn');
  const idToDelete = pendingDeleteProductId;
  if (confirmBtn) confirmBtn.disabled = true;

  try {
    const res = await fetch(`${DASH_API_BASE}/products/${idToDelete}`, { method: 'DELETE' });
    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      throw new Error(errData.message || `Erreur HTTP ${res.status}`);
    }

    closeDeleteProductModal();
    window.API_PRODUCTS_CACHE = null;
    await loadProductsTable();
  } catch (err) {
    alert(`Erreur lors de la suppression : ${err.message}`);
  } finally {
    if (confirmBtn) confirmBtn.disabled = false;
  }
}

document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('close-delete-product-btn')?.addEventListener('click', closeDeleteProductModal);
  document.getElementById('cancel-delete-product-btn')?.addEventListener('click', closeDeleteProductModal);
  document.getElementById('confirm-delete-product-btn')?.addEventListener('click', confirmDeleteProduct);

  // Fermeture en cliquant sur l'arrière-plan sombre de la modale
  document.getElementById('delete-product-modal')?.addEventListener('click', (e) => {
    if (e.target.id === 'delete-product-modal') {
      closeDeleteProductModal();
    }
  });
});

const ORDER_STATUS_OPTIONS = ['En attente', 'Validée', 'Expédiée', 'Livrée', 'Annulée'];

function escapeHtmlAttr(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

// --- COMMANDES ---
let ordersCache = [];

function getProductName(productField) {
  if (productField && typeof productField === 'object') {
    return productField.name || productField.title || `Produit #${String(productField._id || '').slice(-6)}`;
  }
  return `Produit #${String(productField || '').slice(-6)}`;
}

function getProductStock(productField) {
  if (productField && typeof productField === 'object' && typeof productField.stock === 'number') {
    return productField.stock;
  }
  return null;
}

function openOrderDetailModal(orderId) {
  const modal = document.getElementById('order-detail-modal');
  const bodyEl = document.getElementById('order-detail-body');
  const titleEl = document.getElementById('order-detail-title');
  const cmd = ordersCache.find((item) => String(item._id) === String(orderId));

  if (!modal || !bodyEl || !cmd) return;

  const ref = cmd._id ? 'CMD-' + String(cmd._id).slice(-6).toUpperCase() : 'CMD';
  const shipping = cmd.shippingAddress && typeof cmd.shippingAddress === 'object' ? cmd.shippingAddress : {};
  const total = Number(cmd.totalPrice ?? 0).toLocaleString('fr-FR');
  const items = Array.isArray(cmd.orderItems) ? cmd.orderItems : [];

  if (titleEl) titleEl.textContent = `Commande ${ref} — ${cmd.status || 'En attente'}`;

  let hasStockIssue = false;

  const itemsRowsHTML = items.map((it) => {
    const qty = Number(it.quantity) || 1;
    const prodName = getProductName(it.product);
    const stock = getProductStock(it.product);

    let stockBadge = `<span class="stock-badge neutral">Stock non chargé</span>`;
    if (stock !== null) {
      if (stock < qty) {
        hasStockIssue = true;
        stockBadge = `<span class="stock-badge danger">Insuffisant (${stock} dispo / ${qty} requis)</span>`;
      } else {
        stockBadge = `<span class="stock-badge ok">OK (${stock} en stock)</span>`;
      }
    }

    return `
      <tr>
        <td><strong>${escapeHtmlAttr(prodName)}</strong></td>
        <td>${qty}</td>
        <td>${stockBadge}</td>
      </tr>
    `;
  }).join('');

  bodyEl.innerHTML = `
    <div class="order-detail-meta">
      <p><strong>Adresse :</strong> ${escapeHtmlAttr(shipping.address || '—')}, ${escapeHtmlAttr(shipping.city || '—')} (${escapeHtmlAttr(shipping.country || '—')})</p>
      <p><strong>Paiement :</strong> ${escapeHtmlAttr(cmd.paymentMethod || '—')} — <strong>Payée :</strong> ${cmd.isPaid ? 'Oui' : 'Non'}</p>
      <p><strong>Montant total :</strong> ${total} FCFA</p>
    </div>

    ${hasStockIssue
      ? `<div class="order-stock-alert"><i data-lucide="alert-triangle"></i><span>Attention : un ou plusieurs articles dépassent le stock actuellement disponible.</span></div>`
      : `<div class="order-stock-ok"><i data-lucide="check-circle-2"></i><span>Stock vérifié : tous les articles sont disponibles en quantité suffisante.</span></div>`
    }

    <div class="dash-table-wrap">
      <table class="dash-table">
        <thead>
          <tr>
            <th>Produit</th>
            <th>Qté commandée</th>
            <th>Vérification stock</th>
          </tr>
        </thead>
        <tbody>
          ${itemsRowsHTML || `<tr><td colspan="3">Aucun article dans cette commande.</td></tr>`}
        </tbody>
      </table>
    </div>
  `;

  if (window.lucide) lucide.createIcons();
  modal.hidden = false;
}

document.getElementById('close-order-detail-btn')?.addEventListener('click', () => {
  const modal = document.getElementById('order-detail-modal');
  if (modal) modal.hidden = true;
});

async function loadOrdersTable() {
  const tbody = document.getElementById('dash-orders-body');
  const statEl = document.getElementById('stat-orders');
  if (!tbody) return;

  try {
    const res = await fetch(`${DASH_API_BASE}/orders`);
    const data = await res.json();
    const list = Array.isArray(data) ? data : (data.orders || []);
    ordersCache = list;

    if (statEl) statEl.textContent = list.length;

    if (list.length === 0) {
      tbody.innerHTML = `<tr><td colspan="9">Aucune commande enregistrée.</td></tr>`;
      return;
    }

    tbody.innerHTML = list.map((cmd) => {
      const ref = cmd._id ? 'CMD-' + String(cmd._id).slice(-6).toUpperCase() : 'CMD';
      const itemsCount = Array.isArray(cmd.orderItems)
        ? cmd.orderItems.reduce((acc, it) => acc + (Number(it.quantity) || 1), 0)
        : 0;

      const shipping = cmd.shippingAddress && typeof cmd.shippingAddress === 'object'
        ? cmd.shippingAddress
        : {};
      const address = (typeof shipping.address === 'string' && shipping.address.trim()) || '—';
      const city = (typeof shipping.city === 'string' && shipping.city.trim()) || '—';
      const country = (typeof shipping.country === 'string' && shipping.country.trim()) || '—';

      const payment = cmd.paymentMethod || '—';
      const total = Number(cmd.totalPrice ?? 0).toLocaleString('fr-FR');
      const currentStatus = cmd.status || 'En attente';

      const statusOptionsHTML = ORDER_STATUS_OPTIONS.map((st) => {
        const selected = st === currentStatus ? ' selected' : '';
        return `<option value="${escapeHtmlAttr(st)}"${selected}>${escapeHtmlAttr(st)}</option>`;
      }).join('');

      const selectHTML = cmd._id
        ? `
          <select
            class="dash-status-select"
            data-order-id="${escapeHtmlAttr(cmd._id)}"
            onchange="handleOrderStatusChange(this)"
            aria-label="Statut de la commande ${escapeHtmlAttr(ref)}"
          >
            ${statusOptionsHTML}
          </select>
        `
        : `<span>${escapeHtmlAttr(currentStatus)}</span>`;

      const detailBtnHTML = cmd._id
        ? `<button type="button" class="dash-btn-secondary" onclick="openOrderDetailModal('${escapeHtmlAttr(cmd._id)}')">Voir</button>`
        : '—';

      return `
        <tr>
          <td><strong>${escapeHtmlAttr(ref)}</strong></td>
          <td>${itemsCount}</td>
          <td class="dash-order-address">${escapeHtmlAttr(address)}</td>
          <td>${escapeHtmlAttr(city)}</td>
          <td class="dash-order-country">${escapeHtmlAttr(country)}</td>
          <td>${escapeHtmlAttr(payment)}</td>
          <td>${total} FCFA</td>
          <td>${selectHTML}</td>
          <td>${detailBtnHTML}</td>
        </tr>
      `;
    }).join('');
  } catch (err) {
    console.error('Erreur chargement commandes dashboard :', err);
    tbody.innerHTML = `<tr><td colspan="9">Erreur de chargement des commandes.</td></tr>`;
  }
}

async function handleOrderStatusChange(selectEl) {
  const orderId = selectEl?.dataset?.orderId;
  const newStatus = selectEl?.value;
  if (!orderId || !newStatus) return;

  selectEl.disabled = true;
  try {
    const res = await fetch(`${DASH_API_BASE}/orders/${orderId}/status`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: newStatus })
    });

    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      throw new Error(errData.message || 'Échec de mise à jour du statut');
    }

    // Recharge le tableau pour refléter les stocks et statuts à jour
    await loadOrdersTable();

    if (typeof openModal === 'function') {
      openModal({
        icon: '<i data-lucide="check-circle-2"></i>',
        title: 'Statut mis à jour',
        message: `Le statut de la commande est passé à « ${newStatus} ».`
      });
    }
  } catch (err) {
    console.error('Erreur mise à jour statut commande :', err);
    if (typeof openModal === 'function') {
      openModal({
        icon: '<i data-lucide="alert-triangle"></i>',
        title: 'Erreur',
        message: err.message || 'Impossible de modifier le statut.'
      });
    }
    await loadOrdersTable();
  } finally {
    selectEl.disabled = false;
  }
}

// --- ARTICLES ---
let articlesCache = [];
let currentArticleId = null;

// fonction pour définir l'aperçu de l'image dans la dropzone d'article
function setArticleDropzonePreview(slot, src) {
  const preview = document.getElementById(`art-dropzone-preview-${slot}`);
  const clearBtn = document.getElementById(`art-dropzone-clear-${slot}`);
  if (!preview) return;

  const cleanSrc = (src || '').trim();
  if (cleanSrc) {
    preview.innerHTML = `<img src="${escapeHtmlAttr(cleanSrc)}" alt="Aperçu article">`;
    preview.classList.add('has-image');
    if (clearBtn) clearBtn.hidden = false;
  } else {
    preview.innerHTML = `<span class="dropzone-label"><i data-lucide="image"></i> Image de l'article — Glisser ou cliquer</span>`;
    preview.classList.remove('has-image');
    if (clearBtn) clearBtn.hidden = true;
    if (window.lucide) lucide.createIcons();
  }
}

// fonction pour obtenir l'élément input de l'URL de l'image d'article selon le slot
function getArticleUrlInput(slot) {
  return slot === '1'
    ? document.getElementById('art-image')
    : document.getElementById('edit-art-image');
}

// fonction pour effacer l'image d'article dans le slot donné
function clearArticleImageSlot(slot) {
  const fileInput = document.getElementById(`art-file-${slot}`);
  const urlInput = getArticleUrlInput(slot);
  if (fileInput) fileInput.value = '';
  if (urlInput) urlInput.value = '';
  setArticleDropzonePreview(slot, '');
}


// fonction pour initialiser les dropzones d'articles
function initArticleDropzones() {
  document.querySelectorAll('.art-dropzone').forEach((zone) => {
    const slot = zone.dataset.artSlot;
    const fileInput = document.getElementById(`art-file-${slot}`);
    const urlInput = getArticleUrlInput(slot);
    const preview = document.getElementById(`art-dropzone-preview-${slot}`);
    const clearBtn = document.getElementById(`art-dropzone-clear-${slot}`);

    if (!fileInput || !urlInput || !preview) return;

    const handleFile = async (file) => {
      if (!file || !file.type.startsWith('image/')) return;
      try {
        const dataUrl = await compressImageToDataURL(file);
        urlInput.value = dataUrl;
        setArticleDropzonePreview(slot, dataUrl);
      } catch (err) {
        alert(err.message || 'Erreur lors du traitement de l’image.');
      }
    };

    preview.addEventListener('click', () => fileInput.click());
    fileInput.addEventListener('change', (e) => handleFile(e.target.files?.[0]));

    if (clearBtn) {
      clearBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        clearArticleImageSlot(slot);
      });
    }

    urlInput.addEventListener('input', () => setArticleDropzonePreview(slot, urlInput.value));

    zone.addEventListener('dragover', (e) => {
      e.preventDefault();
      zone.classList.add('is-dragover');
    });
    zone.addEventListener('dragleave', () => zone.classList.remove('is-dragover'));
    zone.addEventListener('drop', (e) => {
      e.preventDefault();
      zone.classList.remove('is-dragover');
      const file = e.dataTransfer?.files?.[0];
      if (file) handleFile(file);
    });
  });
}

// fonction pour basculer entre le mode lecture et édition dans la modale d'article
function switchArticleModalMode(mode) {
  const viewMode = document.getElementById('art-view-mode');
  const editForm = document.getElementById('edit-article-form');
  const toggleBtn = document.getElementById('art-toggle-edit-btn');
  const titleEl = document.getElementById('art-modal-title');

  const isEdit = mode === 'edit';
  if (viewMode) viewMode.hidden = isEdit;
  if (editForm) editForm.hidden = !isEdit;
  if (toggleBtn) toggleBtn.hidden = isEdit;
  if (titleEl) titleEl.textContent = isEdit ? "Modifier l'article" : "Détails de l'article";
}

// fonction pour formater une date ISO en format lisible français
function formatArticleDate(isoDate) {
  if (!isoDate) return '';
  const d = new Date(isoDate);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('fr-FR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  });
}

// fonction pour ouvrir la modale de détail d'article avec les informations pré-remplies
function openArticleDetailModal(id, startInEdit = false) {
  const art = articlesCache.find((a) => String(a._id || a.id) === String(id));
  const modal = document.getElementById('article-detail-modal');
  if (!art || !modal) return;

  currentArticleId = String(art._id || art.id);
  const title = art.title || 'Sans titre';
  const category = art.category || 'Actualités';
  const author = art.author || 'Somone Dev';
  const authorRole = (art.authorRole || '').trim();
  const content = art.content || '';
  const image = art.image || DEFAULT_ARTICLE_IMAGE;

  // Remplir la vue lecture
  const viewImg = document.getElementById('art-view-image');
  if (viewImg) {
    viewImg.src = image;
    viewImg.alt = title;
    viewImg.onerror = () => { viewImg.src = DEFAULT_ARTICLE_IMAGE; };
  }
  document.getElementById('art-view-category').textContent = category;
  document.getElementById('art-view-author').innerHTML = `Par <strong>${escapeHtmlAttr(author)}</strong>${
    authorRole ? ` <span class="art-author-role">• ${escapeHtmlAttr(authorRole)}</span>` : ''
  }`;
  document.getElementById('edit-art-author-role').value = authorRole;
  const datesEl = document.getElementById('art-view-dates');
  if (datesEl) {
   const createdStr = formatArticleDate(art.createdAt);
   const updatedStr = formatArticleDate(art.updatedAt);
   const createdMs = art.createdAt ? new Date(art.createdAt).getTime() : 0;
   const updatedMs = art.updatedAt ? new Date(art.updatedAt).getTime() : 0;

   // On affiche "Mis à jour le..." si updatedAt est nettement postérieur à createdAt (> 2 min)
   const wasUpdated = createdMs && updatedMs && (updatedMs - createdMs > 120000);

   let html = '';
   if (createdStr) {
     html += `<span>Publié le <strong>${escapeHtmlAttr(createdStr)}</strong></span>`;
   }
   if (wasUpdated && updatedStr) {
     html += `<span class="art-updated-tag">• Mis à jour le <strong>${escapeHtmlAttr(updatedStr)}</strong></span>`;
   }
   datesEl.innerHTML = html;
  }
  document.getElementById('art-view-title').textContent = title;
  document.getElementById('art-view-content').textContent = content;

  // Pré-remplir le formulaire d'édition
  document.getElementById('edit-art-id').value = currentArticleId;
  document.getElementById('edit-art-title').value = title;
  document.getElementById('edit-art-author').value = author;
  document.getElementById('edit-art-category').value = category;
  document.getElementById('edit-art-image').value = art.image || '';
  document.getElementById('edit-art-content').value = content;
  setArticleDropzonePreview('2', art.image || '');

  switchArticleModalMode(startInEdit ? 'edit' : 'view');
  modal.hidden = false;
}

// fonction pour fermer la modale de détail d'article
function closeArticleDetailModal() {
  const modal = document.getElementById('article-detail-modal');
  currentArticleId = null;
  if (modal) modal.hidden = true;
}

// fonction pour gérer la soumission du formulaire d'édition d'article
async function handleUpdateArticle(e) {
  e.preventDefault();
  const id = document.getElementById('edit-art-id')?.value.trim();
  if (!id) return;

  const title = document.getElementById('edit-art-title').value.trim();
  const author = document.getElementById('edit-art-author').value.trim() || 'Somone Dev';
  const authorRole = document.getElementById('edit-art-author-role')?.value.trim() || '';
  const category = document.getElementById('edit-art-category').value.trim() || 'Actualités';
  const image = document.getElementById('edit-art-image').value.trim() || DEFAULT_ARTICLE_IMAGE;
  const content = document.getElementById('edit-art-content').value.trim();

  try {
    const res = await fetch(`${DASH_API_BASE}/articles/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title, author, authorRole, category, image, content })
    });

    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      throw new Error(errData.message || `Erreur HTTP ${res.status}`);
    }

    await loadArticlesTable();
    openArticleDetailModal(id, false);
  } catch (err) {
    alert(`Erreur lors de la mise à jour : ${err.message}`);
  }
}

document.addEventListener('DOMContentLoaded', () => {
  initArticleDropzones();

  document.getElementById('close-article-modal-btn')?.addEventListener('click', closeArticleDetailModal);
  document.getElementById('art-toggle-edit-btn')?.addEventListener('click', () => switchArticleModalMode('edit'));
  document.getElementById('cancel-edit-article-btn')?.addEventListener('click', () => switchArticleModalMode('view'));
  document.getElementById('edit-article-form')?.addEventListener('submit', handleUpdateArticle);

  document.getElementById('article-detail-modal')?.addEventListener('click', (e) => {
    if (e.target.id === 'article-detail-modal') {
      closeArticleDetailModal();
    }
  });
});

//fonction pour charger le tableau des articles dans le dashboard
async function loadArticlesTable() {
  const tbody = document.getElementById('dash-articles-body');
  const statEl = document.getElementById('stat-articles');
  if (!tbody) return;

  try {
    const res = await fetch(`${DASH_API_BASE}/articles`);
    const data = await res.json();
    const list = Array.isArray(data) ? data : (data.articles || []);
    articlesCache = list;

    if (statEl) statEl.textContent = list.length;

    if (list.length === 0) {
      tbody.innerHTML = `<tr><td colspan="4">Aucun article publié.</td></tr>`;
      return;
    }

    tbody.innerHTML = list.map((art) => {
      const id = String(art._id || art.id);
      const title = art.title || 'Sans titre';
      const category = art.category || 'Actualités';
      const author = art.author || 'Somone Dev';

      return `
        <tr>
          <td><strong>${escapeHtmlAttr(title)}</strong></td>
          <td>${escapeHtmlAttr(category)}</td>
          <td>${escapeHtmlAttr(author)}</td>
          <td class="dash-actions-cell">
            <button type="button" class="dash-btn-secondary" onclick="openArticleDetailModal('${escapeHtmlAttr(id)}')">Voir</button>
            <button type="button" class="dash-delete-btn" onclick="openDeleteArticleModal('${escapeHtmlAttr(id)}')">Supprimer</button>
          </td>
        </tr>
      `;
    }).join('');
  } catch (err) {
    console.error('Erreur chargement articles dashboard :', err);
    tbody.innerHTML = `<tr><td colspan="4">Erreur de chargement des articles.</td></tr>`;
  }
}

// fonction pour gérer la soumission du formulaire de création d'article
async function handleCreateArticle(e) {
  e.preventDefault();

  const title = document.getElementById('art-title').value.trim();
  const author = document.getElementById('art-author').value.trim() || 'Somone Dev';
  const authorRole = document.getElementById('art-author-role')?.value.trim() || '';
  const category = document.getElementById('art-category').value.trim() || 'Actualités';
  const image = document.getElementById('art-image').value.trim() || DEFAULT_ARTICLE_IMAGE;
  const content = document.getElementById('art-content').value.trim();

  try {
    const res = await fetch(`${DASH_API_BASE}/articles`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title, author, authorRole, category, image, content })
    });

    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      throw new Error(errData.message || `Erreur HTTP ${res.status}`);
    }

    e.target.reset();
    clearArticleImageSlot('1');
    await loadArticlesTable();
  } catch (err) {
    alert(`Erreur lors de la publication : ${err.message}`);
  }
}

// --- SUPPRESSION D'ARTICLE ---
let pendingDeleteArticleId = null;

// fonction pour ouvrir la modale de confirmation de suppression d'article
function openDeleteArticleModal(id) {
  const modal = document.getElementById('delete-article-modal');
  const msgEl = document.getElementById('delete-article-message');
  if (!modal || !id) return;

  pendingDeleteArticleId = String(id);
  const art = articlesCache.find((a) => String(a._id || a.id) === pendingDeleteArticleId);
  const artTitle = art ? (art.title || 'cet article') : 'cet article';

  if (msgEl) {
    msgEl.innerHTML = `Voulez-vous vraiment supprimer l'article <strong>${escapeHtmlAttr(artTitle)}</strong> ? Cette action est irréversible.`;
  }

  modal.hidden = false;
}

// fonction pour fermer la modale de suppression d'article
function closeDeleteArticleModal() {
  const modal = document.getElementById('delete-article-modal');
  pendingDeleteArticleId = null;
  if (modal) modal.hidden = true;
}

// fonction pour supprimer l'article après confirmation
async function confirmDeleteArticle() {
  if (!pendingDeleteArticleId) return;

  const confirmBtn = document.getElementById('confirm-delete-article-btn');
  const idToDelete = pendingDeleteArticleId;
  if (confirmBtn) confirmBtn.disabled = true;

  try {
    const res = await fetch(`${DASH_API_BASE}/articles/${idToDelete}`, { method: 'DELETE' });
    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      throw new Error(errData.message || `Erreur HTTP ${res.status}`);
    }

    closeDeleteArticleModal();
    if (currentArticleId === idToDelete) closeArticleDetailModal();
    await loadArticlesTable();
  } catch (err) {
    alert(`Erreur lors de la suppression : ${err.message}`);
  } finally {
    if (confirmBtn) confirmBtn.disabled = false;
  }
}

document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('close-delete-article-btn')?.addEventListener('click', closeDeleteArticleModal);
  document.getElementById('cancel-delete-article-btn')?.addEventListener('click', closeDeleteArticleModal);
  document.getElementById('confirm-delete-article-btn')?.addEventListener('click', confirmDeleteArticle);

  document.getElementById('delete-article-modal')?.addEventListener('click', (e) => {
    if (e.target.id === 'delete-article-modal') {
      closeDeleteArticleModal();
    }
  });
});

// --- MESSAGES DE CONTACT ---
async function loadContactsTable() {
  const tbody = document.getElementById('dash-contacts-body');
  const statEl = document.getElementById('stat-contacts');
  if (!tbody) return;

  try {
    const res = await fetch(`${DASH_API_BASE}/contact`);
    const data = await res.json();
    const list = Array.isArray(data) ? data : (data.messages || []);

    if (statEl) statEl.textContent = list.length;

    if (list.length === 0) {
      tbody.innerHTML = `<tr><td colspan="5">Aucun message reçu.</td></tr>`;
      return;
    }

    tbody.innerHTML = list.map(msg => {
      const id = String(msg._id || msg.id);
      return `
        <tr>
          <td><strong>${msg.name || ''}</strong></td>
          <td>${msg.email || ''}</td>
          <td>${msg.subject || ''}</td>
          <td>${msg.message || ''}</td>
          <td>
            <button type="button" class="dash-delete-btn" onclick="deleteContact('${id}')">Supprimer</button>
          </td>
        </tr>
      `;
    }).join('');
  } catch (err) {
    console.error('Erreur chargement contacts dashboard :', err);
    tbody.innerHTML = `<tr><td colspan="5">Erreur de chargement des messages.</td></tr>`;
  }
}

async function deleteContact(id) {
  try {
    const res = await fetch(`${DASH_API_BASE}/contact/${id}`, { method: 'DELETE' });
    if (!res.ok) throw new Error(`Erreur HTTP ${res.status}`);
    await loadContactsTable();
  } catch (err) {
    alert(`Erreur lors de la suppression : ${err.message}`);
  }
}

// --- BOUTON ACTUALISER TOUT ---
document.addEventListener('DOMContentLoaded', () => {
  const refreshBtn = document.getElementById('refresh-all-btn');
  if (refreshBtn) {
    refreshBtn.addEventListener('click', () => {
      refreshBtn.disabled = true;
      refreshBtn.textContent = 'Actualisation...';
      window.location.reload();
    });
  }
});

// --- NAVIGATION DASHBOARD ---
const dashLayout = document.querySelector('.dash-layout');
const toggleSidebarBtn = document.getElementById('toggle-sidebar-btn');

if (toggleSidebarBtn && dashLayout) {
  toggleSidebarBtn.addEventListener('click', () => {
    dashLayout.classList.toggle('sidebar-collapsed');
  });
}

// --- SYNCHRONISATION DES LIENS AU CLIC ET AU SCROLL (SCROLLSPY) ---
const navLinks = document.querySelectorAll('.dash-nav-link');
const sections = Array.from(navLinks)
  .map((link) => document.querySelector(link.getAttribute('href')))
  .filter(Boolean);

function setActiveLink(id) {
  navLinks.forEach((link) => {
    const isMatch = link.getAttribute('href') === `#${id}`;
    link.classList.toggle('active', isMatch);
    if (isMatch && window.innerWidth <= 900) {
      link.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
    }
  });
}

navLinks.forEach((link) => {
  link.addEventListener('click', () => {
    const targetId = link.getAttribute('href').replace('#', '');
    setActiveLink(targetId);
  });
});

function syncSidebarOnScroll() {
  const scrollPosition = window.scrollY + 140;

  // Tout en bas de la page -> active le dernier lien (Messages)
  if (window.innerHeight + window.scrollY >= document.body.offsetHeight - 40 && sections.length) {
    setActiveLink(sections[sections.length - 1].id);
    return;
  }

  let currentSectionId = sections[0]?.id;
  for (const section of sections) {
    if (section.offsetTop <= scrollPosition) {
      currentSectionId = section.id;
    }
  }

  if (currentSectionId) {
    setActiveLink(currentSectionId);
  }
}

window.addEventListener('scroll', syncSidebarOnScroll, { passive: true });
syncSidebarOnScroll();

// --- SIDEBAR FIXE AU SCROLL (MASQUAGE AU FOOTER) ---
const dashSidebar = document.getElementById('dash-sidebar');
const pageFooter = document.querySelector('footer');

if (dashSidebar && pageFooter && 'IntersectionObserver' in window) {
  const footerObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (window.innerWidth > 1200) {
          dashSidebar.classList.toggle('hide-on-footer', entry.isIntersecting);
        } else {
          dashSidebar.classList.remove('hide-on-footer');
        }
      });
    },
    { threshold: 0.05 }
  );

  footerObserver.observe(pageFooter);
}
