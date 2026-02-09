// Глобальное состояние
let allProducts = [];
let filteredProducts = [];
let brands = new Set();

const CART_KEY = 'b2b_cart';

// Элементы DOM
const productsGrid = document.getElementById('productsGrid');
const loading = document.getElementById('loading');
const error = document.getElementById('error');
const noResults = document.getElementById('noResults');
const searchInput = document.getElementById('searchInput');
const searchButton = document.getElementById('searchButton');
const brandSelect = document.getElementById('brandSelect');
const categorySelect = document.getElementById('categorySelect');
const categoryTags = document.querySelectorAll('.category-tag');
const resetFilters = document.getElementById('resetFiltersHeader');
const generateProposal = document.getElementById('generateProposal');
const placeOrder = document.getElementById('placeOrder');
const lastUpdate = document.getElementById('lastUpdate');
const productsCount = document.getElementById('productsCount');
const cartToggle = document.getElementById('cartToggle');
const cartBadge = document.getElementById('cartBadge');
const cartPanel = document.getElementById('cartPanel');
const cartList = document.getElementById('cartList');
const cartTotalSum = document.getElementById('cartTotalSum');
const cartPanelClose = document.getElementById('cartPanelClose');
const cartCheckout = document.getElementById('cartCheckout');

// Состояние фильтров
let selectedCategory = '';

// --- Корзина (localStorage) ---
function getCart() {
    try {
        const raw = localStorage.getItem(CART_KEY);
        return raw ? JSON.parse(raw) : [];
    } catch {
        return [];
    }
}

function setCart(items) {
    const data = JSON.stringify(items);
    localStorage.setItem(CART_KEY, data);
    updateCartBadge();
    if (cartList) renderCartList();
}

function addToCart(product, qty = 1) {
    if (!product || !(product.model != null && String(product.model).trim())) return;
    const model = String(product.model).trim();
    const cart = getCart();
    const price = product.final_price != null && !isNaN(product.final_price) && Number(product.final_price) > 0
        ? Number(product.final_price) : null;
    const existing = cart.find(i => (i.model || '').trim() === model);
    if (existing) {
        existing.quantity = (existing.quantity || 1) + qty;
    } else {
        cart.push({
            model,
            name: (product.name || '').trim() || model,
            brand: (product.brand || '').trim() || '',
            price,
            quantity: qty,
        });
    }
    setCart(cart);
}

/** Показать состояние «Добавлено» на кнопке с анимацией, через 2 с вернуть «В корзину». */
function showAddedFeedback(btn) {
    if (!btn) return;
    const originalHtml = btn.innerHTML;
    btn.classList.add('added');
    btn.innerHTML = '✓ Добавлено';
    btn.disabled = true;
    if (btn._addedTimeout) clearTimeout(btn._addedTimeout);
    btn._addedTimeout = setTimeout(() => {
        btn.classList.remove('added');
        btn.innerHTML = originalHtml;
        btn.disabled = false;
        btn._addedTimeout = null;
    }, 2000);
}

function removeFromCart(model) {
    const m = (model || '').trim();
    setCart(getCart().filter(i => (i.model || '').trim() !== m));
}

function updateCartQty(model, delta) {
    const m = (model || '').trim();
    const cart = getCart();
    const item = cart.find(i => (i.model || '').trim() === m);
    if (!item) return;
    item.quantity = Math.max(1, (item.quantity || 1) + delta);
    setCart(cart);
}

function getCartTotalCount() {
    return getCart().reduce((sum, i) => sum + (i.quantity || 1), 0);
}

function getCartTotalSum() {
    return getCart().reduce((sum, i) => {
        const p = i.price != null && !isNaN(i.price) ? Number(i.price) : null;
        return sum + (p != null ? p * (i.quantity || 1) : 0);
    }, 0);
}

function updateCartBadge() {
    if (!cartBadge) return;
    const n = getCartTotalCount();
    cartBadge.textContent = n;
    cartBadge.style.display = n > 0 ? '' : 'none';
}

function renderCartList() {
    if (!cartList || !cartTotalSum) return;
    const cart = getCart();
    if (cart.length === 0) {
        cartList.innerHTML = '<p class="cart-empty">Корзина пуста</p>';
        cartTotalSum.textContent = '0';
        return;
    }
    let html = '';
    cart.forEach(item => {
        const priceLabel = item.price != null && !isNaN(item.price)
            ? formatPrice(item.price) + ' ₸'
            : 'по запросу';
        const lineTotal = item.price != null && !isNaN(item.price)
            ? formatPrice((item.price || 0) * (item.quantity || 1)) + ' ₸'
            : '—';
        html += `
            <div class="cart-item" data-model="${escapeAttr(item.model)}">
                <div class="cart-item-info">
                    <div class="cart-item-name">${escapeHtml(item.name)}</div>
                    <div class="cart-item-model">${escapeHtml(item.model)}</div>
                    <div class="cart-item-price">${priceLabel} × ${item.quantity || 1} = ${lineTotal}</div>
                </div>
                <div class="cart-item-actions">
                    <button type="button" class="cart-qty-btn" data-action="minus" data-model="${escapeAttr(item.model)}">−</button>
                    <span class="cart-qty">${item.quantity || 1}</span>
                    <button type="button" class="cart-qty-btn" data-action="plus" data-model="${escapeAttr(item.model)}">+</button>
                    <button type="button" class="cart-remove" data-model="${escapeAttr(item.model)}" title="Удалить">×</button>
                </div>
            </div>`;
    });
    cartList.innerHTML = html;
    cartTotalSum.textContent = formatPrice(getCartTotalSum());
    cartList.querySelectorAll('.cart-qty-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            const model = btn.getAttribute('data-model');
            if (btn.dataset.action === 'plus') updateCartQty(model, 1);
            else updateCartQty(model, -1);
        });
    });
    cartList.querySelectorAll('.cart-remove').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            removeFromCart(btn.getAttribute('data-model'));
        });
    });
}

function openCartPanel() {
    if (cartPanel) {
        cartPanel.classList.add('open');
        cartPanel.setAttribute('aria-hidden', 'false');
        renderCartList();
    }
}

function closeCartPanel() {
    if (cartPanel) {
        cartPanel.classList.remove('open');
        cartPanel.setAttribute('aria-hidden', 'true');
    }
}

if (cartToggle) cartToggle.addEventListener('click', openCartPanel);
if (cartPanelClose) cartPanelClose.addEventListener('click', closeCartPanel);
cartPanel?.querySelector('.cart-panel-backdrop')?.addEventListener('click', closeCartPanel);
if (cartCheckout) cartCheckout.addEventListener('click', () => {
    const cart = getCart();
    if (cart.length === 0) return;
    // TODO: отправка заказа на бэкенд
    alert('Заказ оформлен. В корзине ' + getCartTotalCount() + ' позиций на сумму ' + formatPrice(getCartTotalSum()) + ' ₸');
});

updateCartBadge();

// Загрузка товаров
async function loadProducts() {
    try {
        loading.style.display = 'block';
        error.style.display = 'none';
        noResults.style.display = 'none';

        const response = await fetch('/products');
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        const data = await response.json();
        allProducts = data.products || [];
        
        // Обновляем информацию (блоки убраны с главного экрана)
        if (lastUpdate && data.updated) {
            const date = new Date(data.updated);
            lastUpdate.textContent = `Обновлено: ${date.toLocaleString('ru-RU')}`;
        }
        if (productsCount) productsCount.textContent = `${data.count} товаров`;

        // Собираем бренды
        brands.clear();
        allProducts.forEach(product => {
            if (product.brand) {
                brands.add(product.brand);
            }
        });

        // Заполняем селект брендов
        populateBrandSelect();

        // Применяем фильтры
        applyFilters();

        // Герой: рандомные картинки товаров с анимацией
        initHero();

    } catch (err) {
        console.error('Ошибка загрузки:', err);
        loading.style.display = 'none';
        error.style.display = 'block';
    }
}

// Заполнение селекта брендов
function populateBrandSelect() {
    brandSelect.innerHTML = '<option value="">Все бренды</option>';
    Array.from(brands).sort().forEach(brand => {
        const option = document.createElement('option');
        option.value = brand;
        option.textContent = brand;
        brandSelect.appendChild(option);
    });
}

// Применение фильтров
function applyFilters() {
    const searchTerm = searchInput.value.toLowerCase().trim();
    const selectedBrand = brandSelect.value.toLowerCase();

    filteredProducts = allProducts.filter(product => {
        // Поиск
        if (searchTerm) {
            const nameMatch = product.name.toLowerCase().includes(searchTerm);
            const modelMatch = product.model.toLowerCase().includes(searchTerm);
            const brandMatch = product.brand.toLowerCase().includes(searchTerm);
            if (!nameMatch && !modelMatch && !brandMatch) return false;
        }

        // Бренд
        if (selectedBrand && product.brand.toLowerCase() !== selectedBrand) {
            return false;
        }

        // Категория (поиск по ключевым словам в названии)
        if (selectedCategory) {
            const categoryKeywords = getCategoryKeywords(selectedCategory);
            const productText = `${product.name} ${product.model} ${product.brand}`.toLowerCase();
            const matchesCategory = categoryKeywords.some(keyword => productText.includes(keyword));
            if (!matchesCategory) return false;
        }

        return true;
    });

    displayProducts();
}

// Ключевые слова для категорий
function getCategoryKeywords(category) {
    const keywords = {
        'ip-cameras': ['ip', 'видеокамера', 'camera', 'ipc'],
        'ip-recorders': ['ip', 'видеорегистратор', 'nvr', 'регистратор'],
        'hd-cameras': ['hd', 'видеокамера', 'camera', 'ahd', 'tvi', 'cvi'],
        'hd-recorders': ['hd', 'видеорегистратор', 'dvr', 'регистратор'],
        'poe-switches': ['poe', 'коммутатор', 'switch'],
        'monitors': ['монитор', 'monitor', 'экран'],
        'hdd': ['жесткий', 'диск', 'hdd', 'hd'],
        'cable': ['кабель', 'cable', 'utp', 'витая'],
        'wifi-bridges': ['радиомост', 'bridge', 'wi-fi', 'wifi'],
        'intercoms': ['домофон', 'intercom', 'видеодомофон'],
        'wifi-ap': ['точка доступа', 'access point', 'ap', 'wi-fi'],
        'rj45': ['rj45', 'аксессуар', 'коннектор'],
        'switches': ['коммутатор', 'switch']
    };
    return keywords[category] || [];
}

// Отображение товаров (оптимизировано)
function displayProducts() {
    loading.style.display = 'none';

    if (filteredProducts.length === 0) {
        noResults.style.display = 'block';
        productsGrid.innerHTML = '';
        return;
    }

    noResults.style.display = 'none';
    
    // Используем requestAnimationFrame для плавного рендеринга
    requestAnimationFrame(() => {
        // Используем DocumentFragment для оптимизации
        const fragment = document.createDocumentFragment();
        const tempDiv = document.createElement('div');
        tempDiv.innerHTML = filteredProducts.map(product => createProductCard(product)).join('');
        
        while (tempDiv.firstChild) {
            fragment.appendChild(tempDiv.firstChild);
        }
        
        productsGrid.innerHTML = '';
        productsGrid.appendChild(fragment);
        
        // Загружаем изображения с lazy loading
        loadImagesLazy();
    });
}

// Символы для потока «кода» (как на скриншоте)
const HERO_CODE_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#$!%&=+*@?-_.:;';

function heroRandomCode(length) {
    let s = '';
    for (let i = 0; i < length; i++) s += HERO_CODE_CHARS[Math.floor(Math.random() * HERO_CODE_CHARS.length)];
    return s;
}

// Герой: слева — изображение товара (рандомная смена), справа — непрерывный поток кода
function initHero() {
    const heroSection = document.getElementById('hero');
    const heroImageEl = document.getElementById('heroImage');
    const heroImageSide = document.getElementById('heroImageSide');
    const heroCodeSide = document.getElementById('heroCodeSide');
    if (!heroSection || !heroImageEl || !heroCodeSide) return;

    const withImage = allProducts.filter(p => generateImageUrl(p));
    if (withImage.length === 0) {
        heroSection.style.display = 'none';
        return;
    }

    // Правая часть: колонки с падающими символами
    const colCount = 16;
    const charsPerCol = 35;
    heroCodeSide.innerHTML = '';
    for (let c = 0; c < colCount; c++) {
        const col = document.createElement('div');
        col.className = 'hero-code-column';
        col.style.animationDelay = `${(c * 0.4) % 3}s`;
        let html = '';
        for (let i = 0; i < charsPerCol; i++) {
            html += heroRandomCode(1) + '<br>';
        }
        col.innerHTML = html;
        heroCodeSide.appendChild(col);
    }

    // Цикл по рандомным товарам: плавное появление нового изображения
    function setNextHeroImage() {
        const p = withImage[Math.floor(Math.random() * withImage.length)];
        const url = generateImageUrl(p);
        const name = (p.name || p.model || '').trim();
        if (!url) return;
        heroImageEl.style.opacity = '0';
        setTimeout(() => {
            heroImageEl.src = url;
            heroImageEl.alt = name;
            heroImageEl.style.opacity = '1';
        }, 400);
    }

    const first = withImage[Math.floor(Math.random() * withImage.length)];
    const firstUrl = generateImageUrl(first);
    if (firstUrl) {
        heroImageEl.src = firstUrl;
        heroImageEl.alt = (first.name || first.model || '').trim();
    }

    setInterval(setNextHeroImage, 5000);
}

// Создание карточки товара (оптимизировано)
function createProductCard(product) {
    const discount = product.discount || 0;

    const quantityClass = product.quantity === 0 
        ? 'out-of-stock' 
        : product.quantity < 10 
        ? 'low-stock' 
        : 'in-stock';

    const quantityText = product.quantity === 0 
        ? 'Нет в наличии' 
        : product.quantity >= 10 
        ? `В наличии: ${product.quantity} шт.` 
        : `${product.quantity} шт.`;

    const safeModel = (product.model != null ? String(product.model) : '').trim();
    const imageUrl = generateImageUrl(product);
    const productId = `product-${(safeModel || 'unknown').replace(/[^a-zA-Z0-9]/g, '-')}`;

    return `
        <div class="product-card" data-product-id="${productId}" data-model="${escapeAttr(safeModel)}" role="button" tabindex="0" title="Открыть карточку товара">
            <div class="product-image">
                ${imageUrl 
                    ? `<img loading="lazy" data-src="${imageUrl}" src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='400' height='250'%3E%3Crect fill='%231e1b4b' width='400' height='250'/%3E%3Ctext x='50%25' y='50%25' text-anchor='middle' dominant-baseline='middle' fill='%238b5cf6' font-size='24' font-family='Arial'>Загрузка...</text%3E%3C/svg%3E" alt="${escapeHtml(product.name)}" class="lazy-image" onerror="handleImageError(this, '${escapeHtml(product.brand)}')">`
                    : `<div class="placeholder">📦</div>`
                }
                <div class="brand-badge">${escapeHtml(product.brand)}</div>
            </div>
            <div class="product-info">
                <div class="product-name">${escapeHtml(product.name)}</div>
                <div class="product-model">${escapeHtml(product.model)}</div>
                <div class="product-details">
                    <div class="quantity ${quantityClass}">
                        <span>${quantityText}</span>
                    </div>
                    <div class="price-section">
                        ${product.final_price !== undefined && product.final_price !== null && !isNaN(product.final_price) && Number(product.final_price) > 0
                            ? `<div class="price-client">${formatPrice(product.final_price)} ₸</div>`
                            : '<div class="price-client">по запросу</div>'
                        }
                        ${product.discount > 0 && product.price_rrc !== undefined && product.price_rrc !== null && !isNaN(product.price_rrc)
                            ? `<div class="price-rrc">${formatPrice(product.price_rrc)} ₸</div>
                               <div class="discount-badge">-${(product.discount || 0).toFixed(1)}%</div>`
                            : ''
                        }
                    </div>
                </div>
                <button type="button" class="btn-add-cart" data-model="${escapeAttr(safeModel)}" title="Добавить в корзину">🛒 В корзину</button>
            </div>
        </div>
    `;
}

// Обработка ошибок загрузки изображений
function handleImageError(img, brand) {
    const parent = img.parentElement;
    parent.innerHTML = `<div class="placeholder">📦</div><div class="brand-badge">${brand}</div>`;
}

// Генерация URL изображения из API
function generateImageUrl(product) {
    const model = (product.model != null ? String(product.model) : '').trim();
    if (product.image) {
        if (product.image.startsWith('/')) return product.image;
        if (product.image.startsWith('http')) {
            if (model) return `/api/products/${encodeURIComponent(model)}/image`;
            return product.image;
        }
        return product.image.startsWith('/') ? product.image : '/' + product.image;
    }
    if (model) return `/api/products/${encodeURIComponent(model)}/image`;
    return null;
}

// Форматирование цены
function formatPrice(price) {
    // Проверяем, что цена является валидным числом
    if (price === null || price === undefined || isNaN(price)) {
        return '0';
    }
    
    // Преобразуем в число, если это строка
    const numPrice = typeof price === 'string' ? parseFloat(price) : price;
    
    // Проверяем еще раз после преобразования
    if (isNaN(numPrice) || numPrice < 0) {
        return '0';
    }
    
    return new Intl.NumberFormat('ru-RU').format(Math.round(numPrice));
}

// Экранирование HTML
function escapeHtml(text) {
    if (text == null) return '';
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}
// Для атрибутов (кавычки и спецсимволы), чтобы data-model с / и др. не ломал разметку
function escapeAttr(text) {
    if (text == null) return '';
    const s = String(text);
    return s
        .replace(/&/g, '&amp;')
        .replace(/"/g, '&quot;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');
}

// Debounce функция для оптимизации фильтров
function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

// Lazy loading изображений (оптимизировано)
function loadImagesLazy() {
    const lazyImages = document.querySelectorAll('img.lazy-image');
    
    if ('IntersectionObserver' in window) {
        const imageObserver = new IntersectionObserver((entries, observer) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    const img = entry.target;
                    if (img.dataset.src) {
                        // Предзагрузка изображения
                        const imageLoader = new Image();
                        imageLoader.onload = () => {
                            img.src = img.dataset.src;
                            img.classList.add('loaded');
                            img.classList.remove('lazy-image');
                        };
                        imageLoader.onerror = () => {
                            handleImageError(img, img.closest('.product-card').querySelector('.brand-badge').textContent);
                        };
                        imageLoader.src = img.dataset.src;
                        imageObserver.unobserve(img);
                    }
                }
            });
        }, {
            rootMargin: '100px' // Начинаем загрузку заранее
        });

        lazyImages.forEach(img => imageObserver.observe(img));
    } else {
        // Fallback для старых браузеров
        lazyImages.forEach(img => {
            if (img.dataset.src) {
                img.src = img.dataset.src;
                img.classList.add('loaded');
            }
        });
    }
}

// Оптимизированные обработчики событий с debounce
const debouncedApplyFilters = debounce(applyFilters, 300);

searchInput.addEventListener('input', debouncedApplyFilters);
searchInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        applyFilters();
    }
});
searchButton.addEventListener('click', applyFilters);
brandSelect.addEventListener('change', applyFilters);
categorySelect.addEventListener('change', (e) => {
    selectedCategory = e.target.value;
    // Обновляем активные теги
    categoryTags.forEach(tag => {
        tag.classList.remove('active');
        if (tag.dataset.category === selectedCategory) {
            tag.classList.add('active');
        }
    });
    applyFilters();
});

// Обработчики для тегов категорий
categoryTags.forEach(tag => {
    tag.addEventListener('click', () => {
        const category = tag.dataset.category;
        if (selectedCategory === category) {
            // Снимаем выбор если уже выбран
            selectedCategory = '';
            categorySelect.value = '';
            tag.classList.remove('active');
        } else {
            selectedCategory = category;
            categorySelect.value = category;
            // Обновляем активные теги
            categoryTags.forEach(t => t.classList.remove('active'));
            tag.classList.add('active');
        }
        applyFilters();
    });
});

resetFilters.addEventListener('click', () => {
    searchInput.value = '';
    brandSelect.value = '';
    categorySelect.value = '';
    selectedCategory = '';
    categoryTags.forEach(tag => tag.classList.remove('active'));
    applyFilters();
});

// Обработчики для кнопок действий (КП и Оформить заказ убраны с главного экрана)
if (generateProposal) {
    generateProposal.addEventListener('click', () => {
        const selectedProducts = filteredProducts.filter(p => p.selected);
        if (selectedProducts.length === 0) {
            alert('Выберите товары для формирования коммерческого предложения');
            return;
        }
        console.log('Формирование КП для товаров:', selectedProducts);
    });
}
if (placeOrder) placeOrder.addEventListener('click', openCartPanel);

// ——— Карточка товара (модальное окно): описание, характеристики, галерея ———
const productModal = document.getElementById('productModal');
const productModalContent = document.getElementById('productModalContent');
const productModalClose = document.querySelector('.product-modal-close');
const productModalBackdrop = document.querySelector('.product-modal-backdrop');

function openProductModal(model) {
    const m = (model != null ? String(model) : '').trim();
    if (!m || m === 'undefined') return;
    productModal.classList.add('open');
    productModal.setAttribute('aria-hidden', 'false');
    productModalContent.innerHTML = '<div class="product-modal-loading">Загрузка...</div>';
    fetch(`/api/products/${encodeURIComponent(m)}/detail`)
        .then(r => r.ok ? r.json() : Promise.reject(new Error('Товар не найден')))
        .then(detail => renderProductModal(detail))
        .catch(() => {
            productModalContent.innerHTML = '<div class="product-modal-error">Не удалось загрузить данные товара.</div>';
        });
}

function renderProductModal(d) {
    const images = d.images && d.images.length ? d.images : [d.images && d.images[0] ? d.images[0] : `/api/products/${encodeURIComponent(d.model)}/image`];
    const mainImg = images[0] || '';
    const attrsHtml = d.attributes && Object.keys(d.attributes).length
        ? `<table class="product-detail-attrs"><tbody>${
            Object.entries(d.attributes).map(([k, v]) => `<tr><td>${escapeHtml(k)}</td><td>${escapeHtml(String(v))}</td></tr>`).join('')
        }</tbody></table>`
        : '';
    const thumbsHtml = images.length > 1
        ? images.map((url, i) => `<button type="button" class="product-detail-thumb ${i === 0 ? 'active' : ''}" data-index="${i}" data-src="${escapeHtml(url)}"><img src="${url}" alt="" loading="lazy"></button>`).join('')
        : '';
    productModalContent.innerHTML = `
        <div class="product-detail">
            <div class="product-detail-gallery">
                <div class="product-detail-main">
                    <img src="${mainImg}" alt="${escapeHtml(d.name)}" id="productDetailMainImg">
                </div>
                ${thumbsHtml ? `<div class="product-detail-thumbs">${thumbsHtml}</div>` : ''}
            </div>
            <div class="product-detail-info">
                <div class="product-detail-brand">${escapeHtml(d.brand)}</div>
                <h2 class="product-detail-name">${escapeHtml(d.name)}</h2>
                <div class="product-detail-model">Модель: ${escapeHtml(d.model)}</div>
                <div class="product-detail-price">
                    ${d.final_price != null && !isNaN(d.final_price) && Number(d.final_price) > 0 ? `<span class="price-value">${formatPrice(d.final_price)} ₸</span>` : '<span class="price-value">по запросу</span>'}
                    ${d.discount > 0 ? `<span class="discount-badge">−${(d.discount || 0).toFixed(0)}%</span>` : ''}
                </div>
                <div class="product-detail-qty">В наличии: ${d.quantity != null ? d.quantity + ' шт.' : '—'}</div>
                <button type="button" class="btn-add-cart-modal" id="modalAddToCart">🛒 В корзину</button>
                ${d.description ? `<div class="product-detail-desc"><h3>Описание</h3><div class="product-detail-desc-text">${escapeHtml(d.description).replace(/\n/g, '<br>')}</div></div>` : ''}
                ${attrsHtml ? `<div class="product-detail-attrs-wrap"><h3>Характеристики</h3>${attrsHtml}</div>` : ''}
            </div>
        </div>
    `;
    const modalAddBtn = productModalContent.querySelector('#modalAddToCart');
    if (modalAddBtn) {
        modalAddBtn.addEventListener('click', () => {
            const product = {
                model: d.model,
                name: d.name,
                brand: d.brand,
                final_price: d.final_price,
            };
            addToCart(product);
            showAddedFeedback(modalAddBtn);
        });
    }
    const mainImgEl = productModalContent.querySelector('#productDetailMainImg');
    productModalContent.querySelectorAll('.product-detail-thumb').forEach(btn => {
        btn.addEventListener('click', () => {
            const src = btn.dataset.src;
            if (src && mainImgEl) mainImgEl.src = src;
            productModalContent.querySelectorAll('.product-detail-thumb').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
        });
    });
}

function closeProductModal() {
    productModal.classList.remove('open');
    productModal.setAttribute('aria-hidden', 'true');
}

if (productModalClose) productModalClose.addEventListener('click', closeProductModal);
if (productModalBackdrop) productModalBackdrop.addEventListener('click', closeProductModal);
productModal.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeProductModal(); });

productsGrid.addEventListener('click', (e) => {
    const addBtn = e.target.closest('.btn-add-cart');
    if (addBtn) {
        e.preventDefault();
        e.stopPropagation();
        const model = (addBtn.getAttribute('data-model') || '').trim();
        if (!model || model === 'undefined') return;
        const product = allProducts.find(p => (p.model != null ? String(p.model).trim() : '') === model);
        if (product) {
            addToCart(product);
            showAddedFeedback(addBtn);
        }
        return;
    }
    const card = e.target.closest('.product-card');
    if (!card) return;
    const model = (card.getAttribute('data-model') || '').trim();
    if (model && model !== 'undefined') openProductModal(model);
});
productsGrid.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    const card = e.target.closest('.product-card');
    if (!card) return;
    const model = (card.getAttribute('data-model') || '').trim();
    if (model && model !== 'undefined') { e.preventDefault(); openProductModal(model); }
});

// Инициализация анимаций
function initAnimations() {
    createStarfield();
    createMatrixCode();
}

// Создание звездного поля (оптимизировано)
function createStarfield() {
    const starfield = document.getElementById('starfield');
    const starCount = 30; // Уменьшено с 100 до 30
    
    // Используем DocumentFragment для оптимизации
    const fragment = document.createDocumentFragment();
    
    for (let i = 0; i < starCount; i++) {
        const star = document.createElement('div');
        star.className = 'star';
        star.style.left = Math.random() * 100 + '%';
        star.style.top = Math.random() * 100 + '%';
        star.style.animationDelay = Math.random() * 3 + 's';
        star.style.animationDuration = (Math.random() * 2 + 2) + 's';
        fragment.appendChild(star);
    }
    
    starfield.appendChild(fragment);
}

// Создание матричного эффекта (оптимизировано)
function createMatrixCode() {
    const matrixCode = document.getElementById('matrixCode');
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    const columnCount = 8; // Уменьшено с 20 до 8
    
    const fragment = document.createDocumentFragment();
    
    for (let i = 0; i < columnCount; i++) {
        const column = document.createElement('div');
        column.className = 'matrix-column';
        column.style.left = (i * (100 / columnCount)) + '%';
        column.style.animationDuration = (Math.random() * 3 + 5) + 's';
        column.style.animationDelay = Math.random() * 2 + 's';
        
        // Генерируем меньше символов
        let text = '';
        for (let j = 0; j < 20; j++) {
            text += chars[Math.floor(Math.random() * chars.length)] + '<br>';
        }
        column.innerHTML = text;
        
        fragment.appendChild(column);
    }
    
    matrixCode.appendChild(fragment);
}

// Плавное появление карточек при загрузке (оптимизировано)
function animateCards() {
    const cards = document.querySelectorAll('.product-card');
    const visibleCount = Math.min(cards.length, 20); // Анимируем только первые 20
    
    cards.forEach((card, index) => {
        if (index < visibleCount) {
            card.style.opacity = '0';
            card.style.transform = 'translateY(20px)';
            
            requestAnimationFrame(() => {
                setTimeout(() => {
                    card.style.transition = 'opacity 0.4s ease, transform 0.4s ease';
                    card.style.opacity = '1';
                    card.style.transform = 'translateY(0)';
                }, index * 30);
            });
        } else {
            // Остальные карточки показываем сразу без анимации
            card.style.opacity = '1';
        }
    });
}

// Обновляем функцию отображения товаров для добавления анимации
const originalDisplayProducts = displayProducts;
displayProducts = function() {
    originalDisplayProducts();
    // Используем requestAnimationFrame для плавной анимации
    requestAnimationFrame(() => {
        setTimeout(animateCards, 50);
    });
};

// Инициализация
initAnimations();
loadProducts();

// Автообновление каждые 10 минут
setInterval(loadProducts, 10 * 60 * 1000);
