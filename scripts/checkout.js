const orderSummary = document.querySelector('.order-summary');
const paymentSummary = document.querySelector('.payment-summary');
const selectedShipping = new Map();
const shippingOptions = [
  { cents: 0, label: 'FREE Shipping - Arrives in 5-7 days' },
  { cents: 499, label: '$4.99 - Arrives in 3 days' },
  { cents: 999, label: '$9.99 - Arrives tomorrow' }
];

function formatPrice(cents) {
  return `$${(cents / 100).toFixed(2)}`;
}

function renderCartItem(item, index) {
  const { product, quantity } = item;
  const container = document.createElement('div');
  container.className = 'cart-item-container';

  const deliveryDate = document.createElement('div');
  deliveryDate.className = 'delivery-date';
  deliveryDate.textContent = 'Choose a delivery option';

  const detailsGrid = document.createElement('div');
  detailsGrid.className = 'cart-item-details-grid';
  const image = document.createElement('img');
  image.className = 'product-image';
  image.src = product.image;
  image.alt = product.name;

  const details = document.createElement('div');
  details.className = 'cart-item-details';
  const name = document.createElement('div');
  name.className = 'product-name';
  name.textContent = product.name;
  const price = document.createElement('div');
  price.className = 'product-price';
  price.textContent = formatPrice(product.priceCents);
  const quantityRow = document.createElement('div');
  quantityRow.className = 'product-quantity';
  const quantityLabel = document.createElement('label');
  quantityLabel.textContent = 'Quantity: ';
  const quantitySelect = document.createElement('select');
  quantitySelect.setAttribute('aria-label', `Quantity for ${product.name}`);
  for (let count = 1; count <= 10; count += 1) {
    const option = document.createElement('option');
    option.value = count;
    option.textContent = count;
    option.selected = count === quantity;
    quantitySelect.append(option);
  }
  quantityLabel.append(quantitySelect);

  const updateButton = document.createElement('button');
  updateButton.className = 'link-primary';
  updateButton.textContent = 'Update';
  updateButton.addEventListener('click', async () => {
    updateButton.disabled = true;
    try {
      await window.cartRequest(`/api/cart/${encodeURIComponent(product.id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ quantity: Number(quantitySelect.value) })
      });
      await renderCart();
    } catch (error) {
      showCheckoutError(error);
      updateButton.disabled = false;
    }
  });

  const deleteButton = document.createElement('button');
  deleteButton.className = 'link-primary';
  deleteButton.textContent = 'Delete';
  deleteButton.addEventListener('click', async () => {
    deleteButton.disabled = true;
    try {
      await window.cartRequest(`/api/cart/${encodeURIComponent(product.id)}`, {
        method: 'DELETE'
      });
      selectedShipping.delete(product.id);
      await renderCart();
    } catch (error) {
      showCheckoutError(error);
      deleteButton.disabled = false;
    }
  });

  quantityRow.append(quantityLabel, updateButton, deleteButton);
  details.append(name, price, quantityRow);

  const deliveryOptionsContainer = document.createElement('div');
  deliveryOptionsContainer.className = 'delivery-options';
  const deliveryTitle = document.createElement('div');
  deliveryTitle.className = 'delivery-options-title';
  deliveryTitle.textContent = 'Choose a delivery option:';
  deliveryOptionsContainer.append(deliveryTitle);

  shippingOptions.forEach((option, optionIndex) => {
    const deliveryOption = document.createElement('label');
    deliveryOption.className = 'delivery-option';
    const radio = document.createElement('input');
    radio.type = 'radio';
    radio.className = 'delivery-option-input';
    radio.name = `delivery-option-${index}`;
    radio.checked = (selectedShipping.get(product.id) || 0) === optionIndex;
    radio.addEventListener('change', () => {
      selectedShipping.set(product.id, optionIndex);
      renderPaymentSummary(currentItems);
    });
    const optionDetails = document.createElement('div');
    const date = document.createElement('div');
    date.className = 'delivery-option-date';
    date.textContent = optionIndex === 0 ? 'Arrives in 5-7 days' : optionIndex === 1 ? 'Arrives in 3 days' : 'Arrives tomorrow';
    const optionPrice = document.createElement('div');
    optionPrice.className = 'delivery-option-price';
    optionPrice.textContent = option.label;
    optionDetails.append(date, optionPrice);
    deliveryOption.append(radio, optionDetails);
    deliveryOptionsContainer.append(deliveryOption);
  });

  detailsGrid.append(image, details, deliveryOptionsContainer);
  container.append(deliveryDate, detailsGrid);
  return container;
}

let currentItems = [];

function renderPaymentSummary(items) {
  const itemCount = items.reduce((total, item) => total + item.quantity, 0);
  const subtotal = items.reduce((total, item) => total + item.product.priceCents * item.quantity, 0);
  const shipping = items.reduce((total, item) => {
    const optionIndex = selectedShipping.get(item.product.id) || 0;
    return total + shippingOptions[optionIndex].cents;
  }, 0);
  const beforeTax = subtotal + shipping;
  const tax = Math.round(beforeTax * 0.1);
  const total = beforeTax + tax;

  paymentSummary.replaceChildren();
  const title = document.createElement('div');
  title.className = 'payment-summary-title';
  title.textContent = 'Order Summary';
  paymentSummary.append(title);

  [
    [`Items (${itemCount}):`, subtotal],
    ['Shipping & handling:', shipping],
    ['Total before tax:', beforeTax],
    ['Estimated tax (10%):', tax],
    ['Order total:', total]
  ].forEach(([label, amount], index) => {
    const row = document.createElement('div');
    row.className = `payment-summary-row${index === 2 ? ' subtotal-row' : ''}${index === 4 ? ' total-row' : ''}`;
    const rowLabel = document.createElement('div');
    rowLabel.textContent = label;
    const money = document.createElement('div');
    money.className = 'payment-summary-money';
    money.textContent = formatPrice(amount);
    row.append(rowLabel, money);
    paymentSummary.append(row);
  });

  const placeOrderButton = document.createElement('button');
  placeOrderButton.className = 'place-order-button button-primary';
  placeOrderButton.textContent = 'Place your order';
  placeOrderButton.disabled = itemCount === 0;
  placeOrderButton.addEventListener('click', async () => {
    placeOrderButton.disabled = true;
    placeOrderButton.textContent = 'Placing order...';
    try {
      const deliveryOptions = Object.fromEntries(items.map((item) => [
        item.product.id,
        selectedShipping.get(item.product.id) || 0
      ]));
      const result = await window.cartRequest('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ deliveryOptions })
      });
      await window.refreshCartCount();
      window.location.href = `orders.html?placed=${encodeURIComponent(result.order.id)}`;
    } catch (error) {
      showCheckoutError(error);
      placeOrderButton.disabled = false;
      placeOrderButton.textContent = 'Place your order';
    }
  });
  paymentSummary.append(placeOrderButton);
}

function showCheckoutError(error) {
  let message = document.querySelector('.checkout-error');
  if (!message) {
    message = document.createElement('p');
    message.className = 'checkout-error';
    message.setAttribute('role', 'alert');
    orderSummary.prepend(message);
  }
  message.textContent = error.message;
}

async function renderCart() {
  try {
    const cart = await window.cartRequest('/api/cart');
    currentItems = cart.items;
    await window.refreshCartCount();
    orderSummary.replaceChildren();
    if (cart.items.length === 0) {
      const emptyMessage = document.createElement('p');
      emptyMessage.textContent = 'Your cart is empty.';
      const continueShopping = document.createElement('a');
      continueShopping.href = 'amazon.html';
      continueShopping.textContent = 'Continue shopping';
      orderSummary.append(emptyMessage, continueShopping);
    } else {
      cart.items.forEach((item, index) => {
        orderSummary.append(renderCartItem(item, index));
      });
    }
    renderPaymentSummary(cart.items);
  } catch (error) {
    showCheckoutError(error);
  }
}

renderCart();
