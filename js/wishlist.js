const WISHLIST_PRODUCTS_API_URL = 'https://somone-tech-gear-backend.onrender.com/api/products';
let wishlistCatalogProducts = [];

document.addEventListener('DOMContentLoaded', async () => {
  await loadWishlistCatalog();
  renderWishlistPage();
});

async function loadWishlistCatalog() {
  if (typeof window.getStoreProducts === 'function') {
    wishlistCatalogProducts = await window.getStoreProducts();
    return;
  }

  try {
    const res = await fetch(WISHLIST_PRODUCTS_API_URL);
    if (!res.ok) throw new Error(`Erreur HTTP ${res.status}`);
    const data = await res.json();
    const list = Array.isArray(data) ? data : (data.products || []);
    wishlistCatalogProducts = list.map(raw => ({
      ...raw,
      id: String(raw._id || raw.id),
      nom: raw.name || raw.nom || 'Produit',
      prix: Number(raw.price ?? raw.prix ?? 0),
      categorie: raw.category || raw.categorie || 'Général',
      images: Array.isArray(raw.images) && raw.images.length > 0
        ? raw.images
        : (raw.image ? [raw.image] : ['https://via.placeholder.com/300'])
    }));
  } catch (error) {
    console.warn("Repli sur PRODUITS local dans wishlist.js :", error.message);
    wishlistCatalogProducts = (typeof PRODUITS !== 'undefined') ? PRODUITS : [];
  }
}

// Affiche la liste des favoris ou l'état vide
function renderWishlistPage() {
  const container = document.getElementById('wishlist-container');
  if (!container) return;

  const rawWishlist = typeof getWishlist === 'function'
    ? getWishlist()
    : JSON.parse(localStorage.getItem('wishlist')) || [];

  const wishlistIds = rawWishlist.map(id => String(id));

  if (wishlistIds.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <div class="empty-icon"><i data-lucide="heart"></i></div>
        <h2>Votre liste de favoris est vide</h2>
        <p>Vous n'avez pas encore ajouté d'articles à vos favoris.</p>
        <a href="produits.html" class="btn-primary">Explorer la boutique</a>
      </div>
    `;
    if (window.lucide) lucide.createIcons();
    return;
  }

  const wishlistProducts = wishlistCatalogProducts.filter(product =>
    wishlistIds.includes(String(product._id || product.id))
  );

  if (wishlistProducts.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <div class="empty-icon"><i data-lucide="heart"></i></div>
        <h2>Votre liste de favoris est vide</h2>
        <p>Aucun article correspondant trouvé dans le catalogue.</p>
        <a href="produits.html" class="btn-primary">Explorer la boutique</a>
      </div>
    `;
    if (window.lucide) lucide.createIcons();
    return;
  }

  container.innerHTML = wishlistProducts.map(product => {
    const pid = String(product._id || product.id).replace(/'/g, "\\'");
    const name = product.name || product.nom;
    const price = Number(product.price ?? product.prix ?? 0);
    const category = product.category || product.categorie || 'Général';
    const imgSrc = (product.images && product.images.length > 0)
      ? product.images[0]
      : (product.image || 'https://via.placeholder.com/300');

    return `
      <div class="product-card">
        <div class="product-image-container">
          <span class="product-category">${category}</span>
          <button class="fav-btn active" onclick="event.stopPropagation(); removeWishlistAndRender('${pid}')" title="Retirer des favoris">
            <i data-lucide="heart"></i>
          </button>
          <img 
            src="${imgSrc}" 
            alt="${name}" 
            class="product-image" 
            style="cursor: pointer;"
            onclick="openQuickView('${pid}')"
            onerror="this.src='https://via.placeholder.com/300'"
          >
        </div>
        <div class="product-info">
          <h3 class="product-title" style="cursor: pointer;" onclick="openQuickView('${pid}')">${name}</h3>
          <p class="product-desc">${product.description || ''}</p>
          <div class="product-footer">
            <span class="product-price">${price.toLocaleString('fr-FR')} FCFA</span>
            <button class="add-cart-btn" onclick="addToCartWishlist('${pid}', this)">
              <i data-lucide="shopping-cart"></i> Ajouter
            </button>
          </div>
        </div>
      </div>
    `;
  }).join('');

  if (window.lucide) lucide.createIcons();
}

function removeWishlistAndRender(productId) {
  if (typeof toggleWishlist === 'function') {
    toggleWishlist(productId);
  } else {
    let wishlist = JSON.parse(localStorage.getItem('wishlist')) || [];
    wishlist = wishlist.filter(id => String(id) !== String(productId));
    localStorage.setItem('wishlist', JSON.stringify(wishlist));
    if (typeof updateBadges === 'function') updateBadges();
  }
  renderWishlistPage();
}

function addToCartWishlist(productId, buttonElement) {
  if (typeof addToCart === 'function') {
    addToCart(productId, buttonElement);
  } else {
    let panier = JSON.parse(localStorage.getItem('panier')) || [];
    const index = panier.findIndex(item => String(item.id) === String(productId));
    if (index !== -1) {
      panier[index].quantite = (Number(panier[index].quantite) || 1) + 1;
    } else {
      panier.push({ id: String(productId), quantite: 1 });
    }
    localStorage.setItem('panier', JSON.stringify(panier));

    if (buttonElement && typeof triggerAddAnimation === 'function') {
      triggerAddAnimation(buttonElement);
    }
  }

  if (typeof updateBadges === 'function') {
    updateBadges();
  }
}