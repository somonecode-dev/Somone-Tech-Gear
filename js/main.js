const STORE_API_PRODUCTS_URL = 'https://somone-tech-gear-backend.onrender.com/api/products';
window.API_PRODUCTS_CACHE = null;

function normalizeStoreProduct(raw) {
  if (!raw) return null;
  const id = String(raw._id || raw.id);
  const name = raw.name || raw.nom || 'Produit sans nom';
  const price = Number(raw.price ?? raw.prix ?? 0);
  const description = raw.description || '';
  const category = raw.category || raw.categorie || 'Général';

  let images = [];
  if (Array.isArray(raw.images) && raw.images.length > 0) {
    images = raw.images;
  } else if (raw.image) {
    images = [raw.image];
  } else {
    images = ['https://via.placeholder.com/300x200?text=Somone+Gear'];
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
    image: images[0],
    images
  };
}

// Charge et met en cache les produits depuis l'API (avec repli sur PRODUITS local)
window.getStoreProducts = async function (forceRefresh = false) {
  if (!forceRefresh && Array.isArray(window.API_PRODUCTS_CACHE)) {
    return window.API_PRODUCTS_CACHE;
  }

  try {
    const response = await fetch(STORE_API_PRODUCTS_URL);
    if (!response.ok) throw new Error(`Erreur HTTP ${response.status}`);
    const data = await response.json();
    const list = Array.isArray(data) ? data : (data.products || []);
    window.API_PRODUCTS_CACHE = list.map(normalizeStoreProduct);
    return window.API_PRODUCTS_CACHE;
  } catch (error) {
    console.warn("API produits indisponible :", error.message);
    if (typeof PRODUITS !== 'undefined' && Array.isArray(PRODUITS)) {
      window.API_PRODUCTS_CACHE = PRODUITS.map(normalizeStoreProduct);
      return window.API_PRODUCTS_CACHE;
    }
    return [];
  }
};

// Initialisation globale et gestion du state local
document.addEventListener('DOMContentLoaded', () => {
  initTheme();
  updateBadges();
  initMobileMenu();
});

// 1. Mise à jour des compteurs (Badges Navbar)
function updateBadges() {
  const panier = JSON.parse(localStorage.getItem('panier')) || [];
  const wishlist = JSON.parse(localStorage.getItem('wishlist')) || [];

  const totalPanier = panier.reduce((total, item) => total + (Number(item.quantite) || 1), 0);

  const cartBadge = document.getElementById('cart-badge');
  const wishlistBadge = document.getElementById('wishlist-badge');

  if (cartBadge) cartBadge.textContent = totalPanier;
  if (wishlistBadge) wishlistBadge.textContent = wishlist.length;
}

// 2. Gestion du Thème (Dark / Light)
function initTheme() {
  const themeToggleBtn = document.getElementById('theme-toggle');
  const currentTheme = localStorage.getItem('theme');

  if (currentTheme === 'light') {
    document.body.classList.add('light-mode');
  }

  if (themeToggleBtn) {
    themeToggleBtn.addEventListener('click', () => {
      document.body.classList.toggle('light-mode');
      const isLight = document.body.classList.contains('light-mode');
      localStorage.setItem('theme', isLight ? 'light' : 'dark');
    });
  }
}

// 3. Gestion du Menu Hamburger Mobile
function initMobileMenu() {
  const hamburgerBtn = document.getElementById('hamburger-btn');
  const navMenu = document.getElementById('nav-menu');

  if (hamburgerBtn && navMenu) {
    hamburgerBtn.addEventListener('click', () => {
      hamburgerBtn.classList.toggle('active');
      navMenu.classList.toggle('active');
    });

    const navLinks = navMenu.querySelectorAll('a');
    navLinks.forEach(link => {
      link.addEventListener('click', () => {
        hamburgerBtn.classList.remove('active');
        navMenu.classList.remove('active');
      });
    });
  }
}

// Fonction pour ouvrir la modale d'un produit
async function openQuickView(productId) {
  const modal = document.getElementById('quickview-modal');
  if (!modal) return;

  const products = await window.getStoreProducts();
  const product = products.find(p => String(p.id) === String(productId));
  if (!product) return;

  const mainImg = document.getElementById('qv-main-img');
  const thumbsContainer = document.getElementById('qv-thumbnails');

  const qvTitle = document.getElementById('qv-title');
  if (qvTitle) qvTitle.textContent = product.name;

  const qvCategory = document.getElementById('qv-category');
  if (qvCategory) qvCategory.textContent = product.category;

  const qvPrice = document.getElementById('qv-price');
  if (qvPrice) qvPrice.textContent = `${product.price.toLocaleString('fr-FR')} FCFA`;

  const qvDesc = document.getElementById('qv-description');
  if (qvDesc) qvDesc.textContent = product.description;

  const images = product.images && product.images.length > 0 ? product.images : [product.image];
  if (mainImg) mainImg.src = images[0];

  if (thumbsContainer) {
    thumbsContainer.innerHTML = images.map((imgSrc, index) => `
      <img 
        src="${imgSrc}" 
        class="thumb-img ${index === 0 ? 'active' : ''}" 
        onclick="changeQuickViewImage('${imgSrc}', this)"
        alt="${product.name}"
      />
    `).join('');
  }

  const addBtn = document.getElementById('qv-add-btn');
  if (addBtn) {
    addBtn.classList.remove('btn-success-anim');
    addBtn.style.transform = 'none';

    const panier = JSON.parse(localStorage.getItem('panier')) || [];
    const cartItem = panier.find(item => String(item.id) === String(productId));

    if (cartItem) {
      addBtn.innerHTML = `<i class="fa-solid fa-check"></i> Déjà dans le panier (x${cartItem.quantite})`;
      addBtn.style.background = 'rgba(16, 185, 129, 0.12)';
      addBtn.style.color = '#10b981';
      addBtn.style.border = '1px solid rgba(16, 185, 129, 0.35)';
      addBtn.style.cursor = 'default';
      addBtn.style.boxShadow = 'none';
      addBtn.style.opacity = '1';
      addBtn.onmouseenter = null;
      addBtn.onmouseleave = null;
      addBtn.style.pointerEvents = 'none';
      addBtn.onclick = null;
    } else {
      addBtn.style.background = '';
      addBtn.style.color = '';
      addBtn.style.border = '';
      addBtn.style.cursor = 'pointer';
      addBtn.style.pointerEvents = 'auto';
      addBtn.innerHTML = `<i class="fa-solid fa-cart-shopping"></i> Ajouter au panier`;

      addBtn.onclick = () => {
        if (typeof addToCartWishlist === 'function') {
          addToCartWishlist(product.id, addBtn);
        } else if (typeof addToCartBoutique === 'function') {
          addToCartBoutique(product.id, addBtn);
        } else if (typeof addToCart === 'function') {
          addToCart(product.id, addBtn);
        }

        triggerAddAnimation(addBtn);

        setTimeout(() => {
          closeQuickView();
          addBtn.innerHTML = `<i class="fa-solid fa-cart-shopping"></i> Ajouter au panier`;
        }, 600);
      };
    }
  }

  modal.classList.add('active');
}

function changeQuickViewImage(imgSrc, element) {
  const mainImg = document.getElementById('qv-main-img');
  if (mainImg) mainImg.src = imgSrc;

  document.querySelectorAll('.thumb-img').forEach(el => el.classList.remove('active'));
  if (element) element.classList.add('active');
}

function closeQuickView() {
  const modal = document.getElementById('quickview-modal');
  if (modal) modal.classList.remove('active');
}

const yearSpan = document.getElementById('current-year');
if (yearSpan) {
  yearSpan.textContent = new Date().getFullYear();
}

function triggerAddAnimation(buttonElement) {
  if (!buttonElement) return;

  const originalHTML = buttonElement.innerHTML;
  buttonElement.classList.add('btn-success-anim');
  buttonElement.innerHTML = `<i class="fa-solid fa-check"></i> Ajouté !`;

  setTimeout(() => {
    buttonElement.classList.remove('btn-success-anim');
    buttonElement.innerHTML = originalHTML;
  }, 800);
}