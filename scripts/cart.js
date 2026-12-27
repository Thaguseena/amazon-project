async function cartRequest(url, options = {}) {
  const response = await fetch(url, options);
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.error || `Request failed (${response.status})`);
  }
  return data;
}

async function refreshCartCount() {
  const cart = await cartRequest('/api/cart');
  document.querySelectorAll('.cart-quantity').forEach((element) => {
    element.textContent = cart.itemCount;
  });
  document.querySelectorAll('.cart-item-count').forEach((element) => {
    element.textContent = cart.itemCount;
  });
  document.querySelectorAll('.cart-item-label').forEach((element) => {
    element.textContent = cart.itemCount === 1 ? 'item' : 'items';
  });
  return cart;
}

window.cartRequest = cartRequest;
window.refreshCartCount = refreshCartCount;

refreshCartCount().catch((error) => {
  console.error('Unable to load cart count:', error);
});
