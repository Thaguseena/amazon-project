const productsGrid = document.querySelector('.products-grid');
const searchInput = document.querySelector('.search-bar');
const searchButton = document.querySelector('.search-button');

function createProductCard(product) {
  const card = document.createElement('div');
  card.className = 'product-container';

  const imageContainer = document.createElement('div');
  imageContainer.className = 'product-image-container';
  const image = document.createElement('img');
  image.className = 'product-image';
  image.src = product.image;
  image.alt = product.name;
  imageContainer.append(image);

  const name = document.createElement('div');
  name.className = 'product-name limit-text-to-2-lines';
  name.textContent = product.name;

  const rating = document.createElement('div');
  rating.className = 'product-rating-container';
  const stars = document.createElement('img');
  stars.className = 'product-rating-stars';
  stars.src = `images/ratings/rating-${Math.round(product.rating.stars * 10)}.png`;
  stars.alt = `${product.rating.stars} out of 5 stars`;
  const ratingCount = document.createElement('div');
  ratingCount.className = 'product-rating-count link-primary';
  ratingCount.textContent = product.rating.count;
  rating.append(stars, ratingCount);

  const price = document.createElement('div');
  price.className = 'product-price';
  price.textContent = `$${(product.priceCents / 100).toFixed(2)}`;

  const quantityContainer = document.createElement('div');
  quantityContainer.className = 'product-quantity-container';
  const quantity = document.createElement('select');
  quantity.setAttribute('aria-label', `Quantity for ${product.name}`);
  for (let count = 1; count <= 10; count += 1) {
    const option = document.createElement('option');
    option.value = count;
    option.textContent = count;
    quantity.append(option);
  }
  quantityContainer.append(quantity);

  const spacer = document.createElement('div');
  spacer.className = 'product-spacer';
  const message = document.createElement('div');
  message.className = 'added-to-cart';
  const checkmark = document.createElement('img');
  checkmark.src = 'images/icons/checkmark.png';
  checkmark.alt = '';
  message.append(checkmark, document.createTextNode('Added'));

  const button = document.createElement('button');
  button.className = 'add-to-cart-button button-primary';
  button.textContent = 'Add to Cart';
  button.addEventListener('click', async () => {
    button.disabled = true;
    message.style.opacity = '1';
    message.style.color = '';
    message.lastChild.textContent = 'Adding...';
    try {
      await window.cartRequest('/api/cart', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          productId: product.id,
          quantity: Number(quantity.value)
        })
      });
      await window.refreshCartCount();
      message.lastChild.textContent = 'Added';
    } catch (error) {
      message.style.color = 'rgb(177, 39, 4)';
      message.lastChild.textContent = error.message;
    } finally {
      button.disabled = false;
    }
  });

  card.append(imageContainer, name, rating, price, quantityContainer, spacer, message, button);
  return card;
}

async function loadProducts(search = '') {
  productsGrid.replaceChildren();
  const loadingMessage = document.createElement('p');
  loadingMessage.textContent = 'Loading products...';
  productsGrid.append(loadingMessage);
  try {
    const query = search ? `?search=${encodeURIComponent(search)}` : '';
    const products = await window.cartRequest(`/api/products${query}`);
    productsGrid.replaceChildren();
    if (products.length === 0) {
      const emptyMessage = document.createElement('p');
      emptyMessage.textContent = 'No products found.';
      productsGrid.append(emptyMessage);
      return;
    }
    products.forEach((product) => productsGrid.append(createProductCard(product)));
  } catch (error) {
    loadingMessage.textContent = `Unable to load products: ${error.message}`;
  }
}

async function searchProducts() {
  await loadProducts(searchInput.value.trim());
}

searchButton.addEventListener('click', searchProducts);
searchInput.addEventListener('keydown', (event) => {
  if (event.key === 'Enter') {
    searchProducts();
  }
});

loadProducts();
