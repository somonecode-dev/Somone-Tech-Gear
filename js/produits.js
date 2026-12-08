const API_PRODUCTS_URL = 'https://somone-tech-gear-backend.onrender.com/api/products';
let allProducts = [];

document.addEventListener('DOMContentLoaded', async () => {
  await fetchAndInitProducts();
  initFilters();
});

// Normalise un produit pour supporter les champs de l'API MongoDB et d'éventuelles données locales
function normalizeProduct(raw) {
  const id = raw._id || raw.id;
  const name = raw.name || raw.nom || 'Produit sans nom';
  const price = Number(raw.price ?? raw.prix ?? 0);
  const description = raw.description || '';
  const category = raw.category || raw.categorie || 'Général';

  let image = 'https://via.placeholder.com/300x200?text=Somone+Gear';
  if (Array.isArray(raw.images) && raw.images.length > 0) {
    image = raw.images[0];
  } else if (raw.image) {
    image = raw.image;
  }

  return {
    ...raw,
    id,
    _id: id,
    name,
    nom: name,
    price,
    prix: price,
    description,
    category,
    categorie: category,
    image
  };
}

// Récupère les produits depuis l'API backend
async function fetchAndInitProducts() {
  const container = document.getElementById('products-grid');
  if (container) {
    container.innerHTML = `<p class="loading-products">Chargement des produits...</p>`;
  }

  try {
    const response = await fetch(API_PRODUCTS_URL);
    if (!response.ok) {
      throw new Error(`Erreur HTTP ${response.status}`);
    }

    const data = await response.json();
    const list = Array.isArray(data) ? data : (data.products || []);
    allProducts = list.map(normalizeProduct);
  } catch (error) {
    console.warn("Impossible de charger l'API, repli sur PRODUITS local si disponible :", error.message);
    if (typeof PRODUITS !== 'undefined' && Array.isArray(PRODUITS)) {
      allProducts = PRODUITS.map(normalizeProduct);
    } else {
      allProducts = [];
      if (container) {
        container.innerHTML = `<p class="error-products">Impossible de charger les produits depuis le serveur.</p>`;
      }
      return;
    }
  }

  renderAllProducts(allProducts);
}

// Affichage global de la grille des produits
function renderAllProducts(productsToRender = allProducts) {
  const container = document.getElementById('products-grid');
  if (!container) return;

  if (!Array.isArray(productsToRender) || productsToRender.length === 0) {
    container.innerHTML = `<p class="no-results">Aucun produit trouvé.</p>`;
    return;
  }

  const wishlist = JSON.parse(localStorage.getItem('wishlist')) || [];

  container.innerHTML = productsToRender.map(rawProduct => {
    const product = normalizeProduct(rawProduct);
    const safeId = String(product.id).replace(/'/g, "\\'");
    const isFav = wishlist.includes(product.id);

    return `
      <div class="product-card">
        <div class="product-image-container">
          <span class="product-category">${product.category}</span>
          <button class="fav-btn ${isFav ? 'active' : ''}" onclick="event.stopPropagation(); toggleWishlistBoutique('${safeId}')" title="Favoris">
            <i data-lucide="heart"></i>
          </button>
          <img
            src="${product.image}"
            alt="${product.name}"
            class="product-image"
            style="cursor: pointer;"
            onclick="openQuickView('${safeId}')"
            onerror="this.src='https://via.placeholder.com/300'"
          >
        </div>
        <div class="product-info">
          <h3 class="product-title" style="cursor: pointer;" onclick="openQuickView('${safeId}')">${product.name}</h3>
          <p class="product-desc">${product.description}</p>
          <div class="product-footer">
            <span class="product-price">${product.price.toLocaleString('fr-FR')} FCFA</span>
            <button class="add-cart-btn" onclick="addToCartBoutique('${safeId}', this)">
              <i data-lucide="shopping-cart"></i> Ajouter
            </button>
          </div>
        </div>
      </div>
    `;
  }).join('');

  if (window.lucide) lucide.createIcons();
}

// Gestion des filtres par catégorie et recherche textuelle
function initFilters() {
  const categoryButtons = document.querySelectorAll('.filter-btn');
  const searchInput = document.getElementById('search-input');

  let activeCategory = 'Tous';
  let searchQuery = '';

  function filterProducts() {
    let filtered = [...allProducts];

    if (activeCategory !== 'Tous') {
      filtered = filtered.filter(p => (p.category || '').toLowerCase() === activeCategory.toLowerCase());
    }

    if (searchQuery.trim() !== '') {
      const q = searchQuery.toLowerCase();
      filtered = filtered.filter(p =>
        (p.name || '').toLowerCase().includes(q) ||
        (p.description || '').toLowerCase().includes(q)
      );
    }

    renderAllProducts(filtered);
  }

  categoryButtons.forEach(btn => {
    btn.addEventListener('click', (e) => {
      categoryButtons.forEach(b => b.classList.remove('active'));
      e.target.classList.add('active');
      activeCategory = e.target.getAttribute('data-category') || 'Tous';
      filterProducts();
    });
  });

  if (searchInput) {
    searchInput.addEventListener('input', (e) => {
      searchQuery = e.target.value;
      filterProducts();
    });
  }
}

function addToCartBoutique(productId, buttonElement) {
  let panier = JSON.parse(localStorage.getItem('panier')) || [];
  const existingItem = panier.find(item => String(item.id) === String(productId));

  if (existingItem) {
    existingItem.quantite += 1;
  } else {
    panier.push({ id: productId, quantite: 1 });
  }

  localStorage.setItem('panier', JSON.stringify(panier));

  if (typeof triggerAddAnimation === 'function' && buttonElement) {
    triggerAddAnimation(buttonElement);
  }

  if (typeof updateBadges === 'function') {
    updateBadges();
  }
}

function toggleWishlistBoutique(productId) {
  let wishlist = JSON.parse(localStorage.getItem('wishlist')) || [];
  const exists = wishlist.some(id => String(id) === String(productId));

  if (exists) {
    wishlist = wishlist.filter(id => String(id) !== String(productId));
  } else {
    wishlist.push(productId);
  }

  localStorage.setItem('wishlist', JSON.stringify(wishlist));

  renderAllProducts(allProducts);
  if (typeof updateBadges === 'function') {
    updateBadges();
  }
}