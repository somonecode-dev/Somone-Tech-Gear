const INDEX_API_PRODUCTS_URL = 'https://somone-tech-gear-backend.onrender.com/api/products';
let featuredSourceProducts = [];

document.addEventListener('DOMContentLoaded', async () => {
  await loadAndRenderFeaturedProducts();
});

function normalizeHomeProduct(raw) {
  const id = raw._id || raw.id;
  const name = raw.name || raw.nom || 'Produit sans nom';
  const price = Number(raw.price ?? raw.prix ?? 0);
  const description = raw.description || '';
  const category = raw.category || raw.categorie || 'Général';
  const vedette = Boolean(raw.vedette);

  let mainImage = 'https://via.placeholder.com/300x200?text=Somone+Gear';
  if (Array.isArray(raw.images) && raw.images.length > 0) {
    mainImage = raw.images[0];
  } else if (raw.image) {
    mainImage = raw.image;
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
    vedette,
    mainImage
  };
}

async function loadAndRenderFeaturedProducts() {
  const container = document.getElementById('featured-products');
  if (!container) return;

  try {
    const response = await fetch(INDEX_API_PRODUCTS_URL);
    if (!response.ok) {
      throw new Error(`Erreur HTTP ${response.status}`);
    }

    const data = await response.json();
    const list = Array.isArray(data) ? data : (data.products || []);
    featuredSourceProducts = list.map(normalizeHomeProduct);
  } catch (error) {
    console.warn("Impossible de charger les produits vedettes depuis l'API :", error.message);
    if (typeof PRODUITS !== 'undefined' && Array.isArray(PRODUITS)) {
      featuredSourceProducts = PRODUITS.map(normalizeHomeProduct);
    } else {
      featuredSourceProducts = [];
      container.innerHTML = `<p class="error-products">Impossible de charger les produits vedettes pour le moment.</p>`;
      return;
    }
  }

  renderFeaturedProducts();
}

// Affichage dynamique de 4 produits vedettes sur la page d'accueil
function renderFeaturedProducts() {
  const container = document.getElementById('featured-products');
  if (!container) return;

  if (!Array.isArray(featuredSourceProducts) || featuredSourceProducts.length === 0) {
    container.innerHTML = `<p class="no-results">Aucun produit vedette disponible.</p>`;
    return;
  }

  let featured = featuredSourceProducts.filter(p => p.vedette);

  if (featured.length === 0) {
    featured = featuredSourceProducts.slice(0, 4);
  } else {
    featured = featured.slice(0, 4);
  }

  const wishlist = JSON.parse(localStorage.getItem('wishlist')) || [];

  container.innerHTML = featured.map(rawProduct => {
    const product = normalizeHomeProduct(rawProduct);
    const safeId = String(product.id).replace(/'/g, "\\'");
    const isFav = wishlist.some(itemId => String(itemId) === String(product.id));

    return `
      <div class="product-card">
        <div class="product-image-container">
          <span class="product-category">${product.category}</span>
          <button class="fav-btn ${isFav ? 'active' : ''}" onclick="event.stopPropagation(); toggleWishlist('${safeId}')" title="Favoris">
            ${isFav ? '❤️' : '🤍'}
          </button>
          <img
            src="${product.mainImage}"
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
            <button class="add-cart-btn" onclick="addToCart('${safeId}', this)">
              🛒 Ajouter
            </button>
          </div>
        </div>
      </div>
    `;
  }).join('');
}

// Fonction d'ajout au panier depuis l'accueil
function addToCart(productId, buttonElement) {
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

// Fonction d'ajout/retrait de la wishlist depuis l'accueil
function toggleWishlist(productId) {
  let wishlist = JSON.parse(localStorage.getItem('wishlist')) || [];
  const exists = wishlist.some(id => String(id) === String(productId));

  if (exists) {
    wishlist = wishlist.filter(id => String(id) !== String(productId));
  } else {
    wishlist.push(productId);
  }

  localStorage.setItem('wishlist', JSON.stringify(wishlist));

  renderFeaturedProducts();
  if (typeof updateBadges === 'function') {
    updateBadges();
  }
}