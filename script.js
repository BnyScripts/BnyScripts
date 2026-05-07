// script.js - BnyScripts Store Integration

const storeIdentifier = '10220-fdadbb27d5e65fa27f537d6a199985288d2971bf'; // Replace with your Tebex store identifier (Public Token)
const apiUrl = `https://headless.tebex.io/api/accounts/${storeIdentifier}/categories?includePackages=1`;

let allCategories = [];
let allProducts = [];
let currentCategory = 'all';
let currentCurrency = 'EUR';

const currencyRates = {
    EUR: { symbol: '€', rate: 1 },
    USD: { symbol: '$', rate: 1.06 },
    GBP: { symbol: '£', rate: 0.85 },
    DKK: { symbol: 'kr', rate: 7.45 }
};

function formatPrice(amount, currency = currentCurrency) {
    const rate = currencyRates[currency]?.rate ?? 1;
    const symbol = currencyRates[currency]?.symbol ?? '€';
    const value = parseFloat(amount || 0) * rate;
    return `${symbol}${value.toFixed(2)}`;
}

async function fetchProducts() {
    const loading = document.getElementById('loading');
    const productsContainer = document.getElementById('products');
    loading.style.display = 'block';
    productsContainer.innerHTML = '';

    try {
        const response = await fetch(apiUrl);
        if (!response.ok) {
            throw new Error('Failed to fetch products');
        }
        const data = await response.json();
        allCategories = data.data;
        allProducts = [];
        allCategories.forEach(category => {
            category.packages.forEach(pkg => {
                allProducts.push({...pkg, categoryName: category.name});
            });
        });
        renderCategories();
        renderProducts();
    } catch (error) {
        console.error('Error fetching products:', error);
        productsContainer.innerHTML = '<p>Unable to load products. Please check your store identifier.</p>';
    } finally {
        loading.style.display = 'none';
    }
}

function renderCategories() {
    const categoriesContainer = document.getElementById('categories');
    categoriesContainer.innerHTML = '';

    const allTab = document.createElement('button');
    allTab.className = 'category-tab active';
    allTab.dataset.category = 'all';
    allTab.innerHTML = '<i class="fas fa-list"></i>All';
    allTab.addEventListener('click', () => filterByCategory('all'));
    categoriesContainer.appendChild(allTab);

    allCategories.forEach(category => {
        if (category.packages.length > 0) {
            const tab = document.createElement('button');
            tab.className = 'category-tab';
            tab.innerHTML = `<i class="fas fa-folder-open"></i>${category.name}`;
            tab.dataset.category = String(category.id);
            tab.addEventListener('click', () => filterByCategory(String(category.id)));
            categoriesContainer.appendChild(tab);
        }
    });
}

function filterByCategory(categoryId) {
    currentCategory = categoryId;
    document.querySelectorAll('.category-tab').forEach(tab => {
        tab.classList.toggle('active', tab.dataset.category === String(categoryId));
    });
    renderProducts();
}

function renderProducts(searchTerm = '') {
    const productsContainer = document.getElementById('products');
    productsContainer.innerHTML = '';

    let filteredProducts = allProducts;

    if (currentCategory !== 'all') {
        filteredProducts = filteredProducts.filter(pkg => {
            const category = allCategories.find(cat => cat.id == currentCategory);
            return category && category.packages.some(p => p.id === pkg.id);
        });
    }

    if (searchTerm) {
        filteredProducts = filteredProducts.filter(pkg => {
            const descriptionText = pkg.description ? pkg.description.toLowerCase() : '';
            return pkg.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                descriptionText.includes(searchTerm.toLowerCase());
        });
    }

    if (filteredProducts.length === 0) {
        productsContainer.innerHTML = '<p>No products found.</p>';
        return;
    }

    filteredProducts.forEach(pkg => {
        const productCard = document.createElement('div');
        productCard.className = 'product-card';

        const imageUrl = pkg.image || 'https://via.placeholder.com/300x200?text=No+Image';
        const priceText = pkg.total_price ? formatPrice(pkg.total_price) : 'Free';
        const isPaid = parseFloat(pkg.total_price || 0) > 0;
        const shortDescription = pkg.description ? pkg.description.replace(/(<([^>]+)>)/gi, '').trim().slice(0, 110) + '...' : 'No description available.';

        productCard.innerHTML = `
            <div class="product-image" style="background-image: url('${imageUrl}')">
                <span class="category">${pkg.categoryName}</span>
                <span class="preview-badge"><i class="fas fa-eye"></i>Preview</span>
            </div>
            <div class="product-label">
                <h3>${pkg.name}</h3>
                <p>${shortDescription}</p>
                <div class="card-meta">
                    <span class="price">${priceText}</span>
                    ${isPaid ? '<span class="discount-badge">Use BNYSCRIPTS2025</span>' : ''}
                </div>
            </div>
        `;

        productCard.addEventListener('click', () => openProductModal(pkg));
        productsContainer.appendChild(productCard);
    });
}

function openProductModal(pkg) {
    const modal = document.getElementById('product-modal');
    document.getElementById('modal-image').src = pkg.image || 'https://via.placeholder.com/600x400?text=No+Image';
    document.getElementById('modal-image').alt = pkg.name;
    document.getElementById('modal-category').textContent = pkg.categoryName;
    document.getElementById('modal-type').innerHTML = `<i class="fas fa-code"></i>${pkg.type || 'script'}`;
    document.getElementById('modal-title').textContent = pkg.name;
    document.getElementById('modal-description').innerHTML = pkg.description || 'No description available.';
    const modalPriceText = pkg.total_price ? formatPrice(pkg.total_price) : 'Free';
    document.getElementById('modal-price').textContent = pkg.discount > 0 ? `${modalPriceText} (was ${formatPrice(pkg.base_price)})` : modalPriceText;
    const modalBuy = document.getElementById('modal-buy');
    modalBuy.dataset.packageId = pkg.id || '';
    modalBuy.disabled = !(typeof pkg.id !== 'undefined' && pkg.id !== null);
    modalBuy.innerHTML = '<i class="fas fa-shopping-cart"></i>Checkout';

    const featureList = document.getElementById('modal-features');
    featureList.innerHTML = '';
    const features = [
        `Category: ${pkg.categoryName}`,
        `Type: ${pkg.type || 'Script'}`,
        `Price: $${pkg.total_price}`,
        pkg.discount > 0 ? `Discount: ${pkg.discount}%` : 'No current discount',
        pkg.disable_quantity ? 'Quantity disabled' : 'Quantity available',
        `Sales tax: ${pkg.sales_tax || 0}`
    ];

    features.forEach(feature => {
        const item = document.createElement('li');
        item.innerHTML = `<i class="fas fa-check"></i>${feature}`;
        featureList.appendChild(item);
    });

    modal.classList.remove('hidden');
}

function closeProductModal() {
    document.getElementById('product-modal').classList.add('hidden');
}

function isTebexAvailable() {
    return typeof window.Tebex !== 'undefined' && typeof window.Tebex.createBasket === 'function';
}

function buyProduct(packageId) {
    if (!isTebexAvailable()) {
        console.error('Tebex library is not loaded. Checkout cannot be completed.');
        alert('Checkout is currently unavailable because the Tebex library failed to load. Please refresh the page or try again later.');
        return;
    }

    closeProductModal();
    const basket = Tebex.createBasket();
    basket.addItem(packageId);
    basket.checkout();
}

document.addEventListener('DOMContentLoaded', () => {
    fetchProducts();

    const searchInput = document.getElementById('search');
    const searchBtn = document.getElementById('search-btn');

    function performSearch() {
        renderProducts(searchInput.value);
    }

    searchInput.addEventListener('input', performSearch);
    searchBtn.addEventListener('click', performSearch);

    const currencySelect = document.getElementById('currency-select');
    currencySelect.addEventListener('change', () => {
        currentCurrency = currencySelect.value;
        renderProducts(searchInput.value);
        const modalIsOpen = !document.getElementById('product-modal').classList.contains('hidden');
        if (modalIsOpen) {
            const packageId = document.getElementById('modal-buy').dataset.packageId;
            const pkg = allProducts.find(p => String(p.id) === String(packageId));
            if (pkg) {
                openProductModal(pkg);
            }
        }
    });

    document.getElementById('modal-close').addEventListener('click', closeProductModal);
    document.getElementById('modal-backdrop').addEventListener('click', closeProductModal);
    document.getElementById('modal-buy').addEventListener('click', () => {
        const packageId = document.getElementById('modal-buy').dataset.packageId;
        buyProduct(packageId);
    });
});