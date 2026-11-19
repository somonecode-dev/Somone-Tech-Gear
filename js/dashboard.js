const DASH_API_BASE = 'https://somone-tech-gear-backend.onrender.com/api';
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
async function loadProductsTable() {
  const tbody = document.getElementById('dash-products-body');
  const statEl = document.getElementById('stat-products');
  if (!tbody) return;

  try {
    const res = await fetch(`${DASH_API_BASE}/products`);
    const data = await res.json();
    const list = Array.isArray(data) ? data : (data.products || []);

    if (statEl) statEl.textContent = list.length;

    if (list.length === 0) {
      tbody.innerHTML = `<tr><td colspan="6">Aucun produit enregistré.</td></tr>`;
      return;
    }

    tbody.innerHTML = list.map(p => {
      const id = String(p._id || p.id);
      const name = p.name || p.nom || 'Produit';
      const category = p.category || p.categorie || 'Général';
      const price = Number(p.price ?? p.prix ?? 0);
      const imgs = Array.isArray(p.images) && p.images.length > 0
        ? p.images
        : (p.image ? [p.image] : [DEFAULT_PRODUCT_IMAGE]);

      return `
        <tr>
          <td>
            <img src="${imgs[0]}" alt="${name}" class="dash-thumb" onerror="this.src='${DEFAULT_PRODUCT_IMAGE}'">
          </td>
          <td><strong>${name}</strong></td>
          <td>${category}</td>
          <td>${price.toLocaleString('fr-FR')} FCFA</td>
          <td>${imgs.length}</td>
          <td>
            <button type="button" class="dash-delete-btn" onclick="deleteProduct('${id}')">Supprimer</button>
          </td>
        </tr>
      `;
    }).join('');
  } catch (err) {
    console.error('Erreur chargement produits dashboard :', err);
    tbody.innerHTML = `<tr><td colspan="6">Erreur de chargement des produits.</td></tr>`;
  }
}

async function handleCreateProduct(e) {
  e.preventDefault();

  const name = document.getElementById('prod-name').value.trim();
  const price = Number(document.getElementById('prod-price').value);
  const category = document.getElementById('prod-category').value.trim().toLowerCase();
  const description = document.getElementById('prod-description').value.trim();
  const images = collectProductImages();
  const mainImage = images[0];

  try {
    const res = await fetch(`${DASH_API_BASE}/products`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name,
        nom: name,
        price,
        prix: price,
        category,
        categorie: category,
        image: mainImage,
        images,
        description
      })
    });

    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      throw new Error(errData.message || `Erreur HTTP ${res.status}`);
    }

    e.target.reset();
    window.API_PRODUCTS_CACHE = null;
    await loadProductsTable();
  } catch (err) {
    alert(`Erreur lors de l'ajout du produit : ${err.message}`);
  }
}

async function deleteProduct(id) {
  try {
    const res = await fetch(`${DASH_API_BASE}/products/${id}`, { method: 'DELETE' });
    if (!res.ok) throw new Error(`Erreur HTTP ${res.status}`);
    window.API_PRODUCTS_CACHE = null;
    await loadProductsTable();
  } catch (err) {
    alert(`Erreur lors de la suppression : ${err.message}`);
  }
}

// --- COMMANDES ---
async function loadOrdersTable() {
  const tbody = document.getElementById('dash-orders-body');
  const statEl = document.getElementById('stat-orders');
  if (!tbody) return;

  try {
    const res = await fetch(`${DASH_API_BASE}/orders`);
    const data = await res.json();
    const list = Array.isArray(data) ? data : (data.orders || []);

    if (statEl) statEl.textContent = list.length;

    if (list.length === 0) {
      tbody.innerHTML = `<tr><td colspan="5">Aucune commande enregistrée.</td></tr>`;
      return;
    }

    tbody.innerHTML = list.map(cmd => {
      const ref = cmd._id ? 'CMD-' + String(cmd._id).slice(-6).toUpperCase() : 'CMD';
      const itemsCount = Array.isArray(cmd.orderItems)
        ? cmd.orderItems.reduce((acc, it) => acc + (Number(it.quantity) || 1), 0)
        : 0;
      const payment = cmd.paymentMethod || 'Paiement à la livraison';
      const total = Number(cmd.totalPrice ?? 0).toLocaleString('fr-FR');
      const status = cmd.status || 'En attente';

      return `
        <tr>
          <td><strong>${ref}</strong></td>
          <td>${itemsCount}</td>
          <td>${payment}</td>
          <td>${total} FCFA</td>
          <td>${status}</td>
        </tr>
      `;
    }).join('');
  } catch (err) {
    console.error('Erreur chargement commandes dashboard :', err);
    tbody.innerHTML = `<tr><td colspan="5">Erreur de chargement des commandes.</td></tr>`;
  }
}

// --- ARTICLES ---
async function loadArticlesTable() {
  const tbody = document.getElementById('dash-articles-body');
  const statEl = document.getElementById('stat-articles');
  if (!tbody) return;

  try {
    const res = await fetch(`${DASH_API_BASE}/articles`);
    const data = await res.json();
    const list = Array.isArray(data) ? data : (data.articles || []);

    if (statEl) statEl.textContent = list.length;

    if (list.length === 0) {
      tbody.innerHTML = `<tr><td colspan="4">Aucun article publié.</td></tr>`;
      return;
    }

    tbody.innerHTML = list.map(art => {
      const id = String(art._id || art.id);
      return `
        <tr>
          <td><strong>${art.title || 'Sans titre'}</strong></td>
          <td>${art.category || 'Actualités'}</td>
          <td>${art.author || 'Somone Dev'}</td>
          <td>
            <button type="button" class="dash-delete-btn" onclick="deleteArticle('${id}')">Supprimer</button>
          </td>
        </tr>
      `;
    }).join('');
  } catch (err) {
    console.error('Erreur chargement articles dashboard :', err);
    tbody.innerHTML = `<tr><td colspan="4">Erreur de chargement des articles.</td></tr>`;
  }
}

async function handleCreateArticle(e) {
  e.preventDefault();

  const title = document.getElementById('art-title').value.trim();
  const author = document.getElementById('art-author').value.trim();
  const category = document.getElementById('art-category').value.trim();
  const image = document.getElementById('art-image').value.trim() || DEFAULT_ARTICLE_IMAGE;
  const content = document.getElementById('art-content').value.trim();

  try {
    const res = await fetch(`${DASH_API_BASE}/articles`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title, author, category, image, content })
    });

    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      throw new Error(errData.message || `Erreur HTTP ${res.status}`);
    }

    e.target.reset();
    await loadArticlesTable();
  } catch (err) {
    alert(`Erreur lors de la publication : ${err.message}`);
  }
}

async function deleteArticle(id) {
  try {
    const res = await fetch(`${DASH_API_BASE}/articles/${id}`, { method: 'DELETE' });
    if (!res.ok) throw new Error(`Erreur HTTP ${res.status}`);
    await loadArticlesTable();
  } catch (err) {
    alert(`Erreur lors de la suppression : ${err.message}`);
  }
}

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