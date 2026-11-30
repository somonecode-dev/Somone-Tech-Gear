const BLOG_API_ARTICLES_URL = 'https://somone-tech-gear-backend.onrender.com/api/articles';
const BLOG_FALLBACK_IMAGE = 'images/hero-bg.avif';

let allBlogArticles = [];
let activeBlogCategory = 'all';
let blogSearchQuery = '';

function escapeBlogHtml(value) {
  return String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function formatBlogDate(isoDate) {
  if (!isoDate) return '';
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('fr-FR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  });
}

function buildAuthorLine(art) {
  const author = escapeBlogHtml(art.author || 'Somone Dev');
  const role = (art.authorRole || '').trim();
  if (!role) return `Par <strong>${author}</strong>`;
  return `Par <strong>${author}</strong> <span class="blog-role-pill">• ${escapeBlogHtml(role)}</span>`;
}

function renderCategoryButtons(articles) {
  const container = document.getElementById('blog-categories');
  if (!container) return;

  const uniqueCategories = Array.from(
    new Set(
      articles
        .map((a) => (a.category || 'Actualités').trim())
        .filter(Boolean)
    )
  );

  const buttonsHtml = [
    `<button type="button" class="blog-cat-btn ${activeBlogCategory === 'all' ? 'is-active' : ''}" data-category="all">Tous</button>`,
    ...uniqueCategories.map((cat) => {
      const escapedCat = escapeBlogHtml(cat);
      const isActive = activeBlogCategory.toLowerCase() === cat.toLowerCase();
      return `<button type="button" class="blog-cat-btn ${isActive ? 'is-active' : ''}" data-category="${escapedCat}">${escapedCat}</button>`;
    })
  ].join('');

  container.innerHTML = buttonsHtml;

  container.querySelectorAll('.blog-cat-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeBlogCategory = btn.dataset.category || 'all';
      renderCategoryButtons(allBlogArticles);
      renderBlogArticles();
    });
  });
}

function getFilteredArticles() {
  return allBlogArticles.filter((art) => {
    const cat = (art.category || 'Actualités').trim();
    const matchesCat =
      activeBlogCategory === 'all' ||
      cat.toLowerCase() === activeBlogCategory.toLowerCase();

    const q = blogSearchQuery.trim().toLowerCase();
    if (!q) return matchesCat;

    const haystack = [
      art.title || '',
      art.content || '',
      art.author || '',
      art.authorRole || '',
      cat
    ]
      .join(' ')
      .toLowerCase();

    return matchesCat && haystack.includes(q);
  });
}

function renderBlogArticles() {
  const grid = document.getElementById('blog-articles-grid');
  if (!grid) return;

  const filtered = getFilteredArticles();

  if (filtered.length === 0) {
    grid.innerHTML = `<p class="blog-status-text">Aucun article ne correspond à votre recherche.</p>`;
    return;
  }

  grid.innerHTML = filtered.map((art) => {
    const id = String(art._id || art.id || '');
    const title = escapeBlogHtml(art.title || 'Sans titre');
    const category = escapeBlogHtml(art.category || 'Actualités');
    const rawContent = String(art.content || '');
    const excerpt = escapeBlogHtml(
      rawContent.length > 150 ? `${rawContent.slice(0, 150).trim()}...` : rawContent
    );
    const image = escapeBlogHtml(art.image || BLOG_FALLBACK_IMAGE);
    const dateStr = escapeBlogHtml(formatBlogDate(art.updatedAt || art.createdAt));

    return `
      <article class="blog-card">
        <img
          src="${image}"
          alt="${title}"
          class="blog-card-img"
          onerror="this.src='${BLOG_FALLBACK_IMAGE}'"
        >
        <div class="blog-card-body">
          <div class="blog-card-top">
            <span class="home-article-cat">${category}</span>
            <span class="blog-card-date">${dateStr}</span>
          </div>
          <h2 class="blog-card-title">${title}</h2>
          <p class="blog-card-excerpt">${excerpt}</p>
          <div class="blog-card-footer">
            <div class="blog-card-author">${buildAuthorLine(art)}</div>
            <button
              type="button"
              class="home-article-btn"
              data-open-article="${escapeBlogHtml(id)}"
            >
              Lire l'article
            </button>
          </div>
        </div>
      </article>
    `;
  }).join('');

  grid.querySelectorAll('[data-open-article]').forEach((btn) => {
    btn.addEventListener('click', () => {
      openBlogArticleModal(btn.dataset.openArticle);
    });
  });
}

function closeBlogArticleModal() {
  const modal = document.getElementById('blog-reader-modal');
  if (modal) {
    modal.hidden = true;
  }
  document.body.style.overflow = '';

  const nextUrl = new URL(window.location.href);
  if (nextUrl.searchParams.has('article')) {
    nextUrl.searchParams.delete('article');
    window.history.replaceState({}, '', nextUrl.toString());
  }
}

function openBlogArticleModal(articleId) {
  const modal = document.getElementById('blog-reader-modal');
  if (!modal) return;

  const art = allBlogArticles.find((item) => String(item._id || item.id) === String(articleId));
  if (!art) {
    modal.hidden = true;
    return;
  }

  const title = art.title || 'Sans titre';
  const category = art.category || 'Actualités';
  const image = art.image || BLOG_FALLBACK_IMAGE;

  const imgEl = document.getElementById('blog-reader-image');
  if (imgEl) {
    imgEl.onerror = () => {
      imgEl.onerror = null;
      imgEl.src = BLOG_FALLBACK_IMAGE;
    };
    imgEl.src = image;
    imgEl.alt = title;
  }

  const catEl = document.getElementById('blog-reader-category');
  const titleEl = document.getElementById('blog-reader-title');
  const authorEl = document.getElementById('blog-reader-author');
  const contentEl = document.getElementById('blog-reader-content');

  if (catEl) catEl.textContent = category;
  if (titleEl) titleEl.textContent = title;
  if (authorEl) authorEl.innerHTML = buildAuthorLine(art);
  if (contentEl) contentEl.textContent = art.content || '';

  const datesEl = document.getElementById('blog-reader-dates');
  if (datesEl) {
    const createdStr = formatBlogDate(art.createdAt);
    const updatedStr = formatBlogDate(art.updatedAt);
    const createdMs = art.createdAt ? new Date(art.createdAt).getTime() : 0;
    const updatedMs = art.updatedAt ? new Date(art.updatedAt).getTime() : 0;
    const wasUpdated = createdMs && updatedMs && (updatedMs - createdMs > 120000);

    let datesHtml = createdStr ? `Publié le <strong>${escapeBlogHtml(createdStr)}</strong>` : '';
    if (wasUpdated && updatedStr) {
      datesHtml += `${datesHtml ? ' • ' : ''}Mis à jour le <strong>${escapeBlogHtml(updatedStr)}</strong>`;
    }
    datesEl.innerHTML = datesHtml;
  }

  const nextUrl = new URL(window.location.href);
  nextUrl.searchParams.set('article', String(art._id || art.id));
  window.history.replaceState({}, '', nextUrl.toString());

  modal.hidden = false;
  document.body.style.overflow = 'hidden';
}

function bindBlogModalEvents() {
  const modal = document.getElementById('blog-reader-modal');
  const closeBtn = document.getElementById('close-blog-reader-btn');

  if (modal) {
    modal.hidden = true;
    modal.addEventListener('click', (e) => {
      if (e.target === modal) {
        closeBlogArticleModal();
      }
    });
  }

  if (closeBtn) {
    closeBtn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      closeBlogArticleModal();
    });
  }

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeBlogArticleModal();
    }
  });
}

async function initBlogPage() {
  const grid = document.getElementById('blog-articles-grid');
  if (!grid) return;

  // Attache les événements de fermeture dès le début, avant le fetch
  bindBlogModalEvents();

  const searchInput = document.getElementById('blog-search-input');
  searchInput?.addEventListener('input', (e) => {
    blogSearchQuery = e.target.value || '';
    renderBlogArticles();
  });

  try {
    const res = await fetch(BLOG_API_ARTICLES_URL);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    allBlogArticles = Array.isArray(data) ? data : (data.articles || []);

    renderCategoryButtons(allBlogArticles);
    renderBlogArticles();

    const params = new URLSearchParams(window.location.search);
    const targetArticleId = params.get('article');
    if (targetArticleId) {
      openBlogArticleModal(targetArticleId);
    }
  } catch (err) {
    console.error('Erreur chargement page blog :', err);
    grid.innerHTML = `<p class="blog-status-text">Impossible de charger les articles pour le moment.</p>`;
  }
}

document.addEventListener('DOMContentLoaded', () => {
  initBlogPage();
});