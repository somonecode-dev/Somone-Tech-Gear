const INDEX_API_PRODUCTS_URL = 'https://somone-tech-gear-backend.onrender.com/api/products';
const INDEX_API_ARTICLES_URL = 'https://somone-tech-gear-backend.onrender.com/api/articles';
let featuredSourceProducts = [];
let featuredSourceArticles = [];
let featuredProductsSwiperInstance = null;

document.addEventListener('DOMContentLoaded', async () => {
  await Promise.all([
    loadAndRenderFeaturedProducts(),
    loadHomeArticles()
  ]);
  initSwipers();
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

  const MAX_FEATURED_PRODUCTS = 8; // Nombre de produits en vedette

  let featured = featuredSourceProducts.filter(p => p.vedette);

  if (featured.length === 0) {
    featured = featuredSourceProducts.slice(0, MAX_FEATURED_PRODUCTS);
  } else {
    featured = featured.slice(0, MAX_FEATURED_PRODUCTS);
  }

  const wishlist = JSON.parse(localStorage.getItem('wishlist')) || [];

  container.innerHTML = featured.map(rawProduct => {
    const product = normalizeHomeProduct(rawProduct);
    const safeId = String(product.id).replace(/'/g, "\\'");
    const isFav = wishlist.some(itemId => String(itemId) === String(product.id));

    return `
      <div class="product-card swiper-slide">
        <div class="product-image-container">
          <span class="product-category">${product.category}</span>
          <button class="fav-btn ${isFav ? 'active' : ''}" onclick="event.stopPropagation(); toggleWishlist('${safeId}')" title="Favoris">
            <i data-lucide="heart"></i>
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
              <i data-lucide="shopping-cart"></i> Ajouter
            </button>
          </div>
        </div>
      </div>
    `;
  }).join('');

  if (window.lucide) lucide.createIcons();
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
  initSwipers();
  if (typeof updateBadges === 'function') {
    updateBadges();
  }
}

// --- ARTICLES SUR LA PAGE D'ACCUEIL ---
function formatHomeDate(isoDate) {
  if (!isoDate) return '';
  const d = new Date(isoDate);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('fr-FR', {
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  });
}

// fonction pour échapper les caractères spéciaux dans le texte HTML
function escapeText(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// fonction pour charger les derniers articles sur la page d'accueil
async function loadHomeArticles() {
  const grid = document.getElementById('home-articles-grid');
  if (!grid) return;

  try {
    const res = await fetch(INDEX_API_ARTICLES_URL);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    const list = Array.isArray(data) ? data : (data.articles || []);
    const latestThree = list.slice(0, 3);

    if (latestThree.length === 0) {
      grid.innerHTML = `<p class="home-article-excerpt">Aucun article disponible pour le moment.</p>`;
      return;
    }

    grid.innerHTML = latestThree.map((art) => {
      const id = encodeURIComponent(String(art._id || art.id));
      const title = escapeText(art.title || 'Sans titre');
      const category = escapeText(art.category || 'Actualités');
      const author = escapeText(art.author || 'Somone Dev');
      const role = art.authorRole ? ` • ${escapeText(art.authorRole)}` : '';
      const rawContent = String(art.content || '');
      const excerpt = escapeText(
        rawContent.length > 125 ? `${rawContent.slice(0, 125).trim()}...` : rawContent
      );
      const image = escapeText(art.image || 'images/hero-setup.jpg');
      const dateLabel = escapeText(formatHomeDate(art.updatedAt || art.createdAt));

      return `
        <article class="home-article-card">
          <img
            src="${image}"
            alt="${title}"
            class="home-article-thumb"
            onerror="this.src='images/hero-bg.avif';"
          >
          <div class="home-article-body">
            <div class="home-article-meta">
              <span class="home-article-cat">${category}</span>
              <span>${dateLabel}</span>
            </div>
            <h3 class="home-article-title">${title}</h3>
            <p class="home-article-excerpt">${excerpt}</p>
            <div class="home-article-footer">
              <span class="home-article-author"><strong>${author}</strong>${role}</span>
              <a href="blog.html?article=${id}" class="home-article-btn">Voir plus</a>
            </div>
          </div>
        </article>
      `;
    }).join('');
  } catch (err) {
    console.error('Erreur chargement articles accueil :', err);
    grid.innerHTML = `<p class="home-article-excerpt">Impossible de charger les articles pour le moment.</p>`;
  }
}

// Initialisation des sliders Swiper (Hero + Produits Vedettes)
function initSwipers() {
  if (typeof Swiper === 'undefined') return;

  if (document.querySelector('.hero-swiper')) {
    new Swiper('.hero-swiper', {
      loop: true,
      speed: 650,
      autoplay: {
        delay: 5000,
        disableOnInteraction: false
      },
      pagination: {
        el: '.hero-pagination',
        clickable: true
      },
      navigation: {
        nextEl: '.hero-next',
        prevEl: '.hero-prev'
      }
    });
  }

  if (document.querySelector('.featured-products-swiper')) {
    if (featuredProductsSwiperInstance) {
      featuredProductsSwiperInstance.destroy(true, true);
    }

    featuredProductsSwiperInstance = new Swiper('.featured-products-swiper', {
      slidesPerView: 1,
      spaceBetween: 18,
      pagination: {
        el: '.featured-pagination',
        clickable: true
      },
      navigation: {
        nextEl: '.featured-next',
        prevEl: '.featured-prev'
      },
      breakpoints: {
        640: { slidesPerView: 2, spaceBetween: 20 },
        1024: { slidesPerView: 4, spaceBetween: 24 }
      }
    });
  }
}