const ordersGrid = document.querySelector('.orders-grid');

function formatPrice(cents) {
  return `$${(cents / 100).toFixed(2)}`;
}

function renderOrder(order) {
  const container = document.createElement('div');
  container.className = 'order-container';

  const header = document.createElement('div');
  header.className = 'order-header';
  const leftSection = document.createElement('div');
  leftSection.className = 'order-header-left-section';

  const date = document.createElement('div');
  date.className = 'order-date';
  const dateLabel = document.createElement('div');
  dateLabel.className = 'order-header-label';
  dateLabel.textContent = 'Order placed:';
  const dateValue = document.createElement('div');
  dateValue.textContent = new Date(order.createdAt).toLocaleDateString();
  date.append(dateLabel, dateValue);

  const total = document.createElement('div');
  total.className = 'order-total';
  const totalLabel = document.createElement('div');
  totalLabel.className = 'order-header-label';
  totalLabel.textContent = 'Total:';
  const totalValue = document.createElement('div');
  totalValue.textContent = formatPrice(order.totalCents);
  total.append(totalLabel, totalValue);
  leftSection.append(date, total);

  const rightSection = document.createElement('div');
  rightSection.className = 'order-header-right-section';
  const idLabel = document.createElement('div');
  idLabel.className = 'order-header-label';
  idLabel.textContent = 'Order ID:';
  const idValue = document.createElement('div');
  idValue.textContent = order.id;
  rightSection.append(idLabel, idValue);
  header.append(leftSection, rightSection);

  const detailsGrid = document.createElement('div');
  detailsGrid.className = 'order-details-grid';
  order.items.forEach((item) => {
    const imageContainer = document.createElement('div');
    imageContainer.className = 'product-image-container';
    const image = document.createElement('img');
    image.src = item.product.image;
    image.alt = item.product.name;
    imageContainer.append(image);

    const details = document.createElement('div');
    details.className = 'product-details';
    const name = document.createElement('div');
    name.className = 'product-name';
    name.textContent = item.product.name;
    const orderedDate = document.createElement('div');
    orderedDate.className = 'product-delivery-date';
    orderedDate.textContent = `Ordered on: ${new Date(order.createdAt).toLocaleDateString()}`;
    const quantity = document.createElement('div');
    quantity.className = 'product-quantity';
    quantity.textContent = `Quantity: ${item.quantity}`;
    details.append(name, orderedDate, quantity);

    const status = document.createElement('div');
    status.className = 'product-actions';
    status.textContent = 'Order confirmed';
    detailsGrid.append(imageContainer, details, status);
  });

  container.append(header, detailsGrid);
  return container;
}

async function loadOrders() {
  try {
    const result = await window.cartRequest('/api/orders');
    ordersGrid.replaceChildren();

    const placedOrderId = new URLSearchParams(window.location.search).get('placed');
    const placedOrder = result.orders.find((order) => order.id === placedOrderId);
    if (placedOrder) {
      const confirmation = document.createElement('p');
      confirmation.className = 'order-confirmation';
      confirmation.setAttribute('role', 'status');
      confirmation.textContent = `Order placed successfully. Order ID: ${placedOrderId}`;
      ordersGrid.before(confirmation);
    }

    if (result.orders.length === 0) {
      const emptyMessage = document.createElement('p');
      emptyMessage.textContent = 'You have no orders yet.';
      ordersGrid.append(emptyMessage);
      return;
    }

    result.orders.forEach((order) => ordersGrid.append(renderOrder(order)));
  } catch (error) {
    ordersGrid.replaceChildren();
    const errorMessage = document.createElement('p');
    errorMessage.setAttribute('role', 'alert');
    errorMessage.textContent = `Unable to load orders: ${error.message}`;
    ordersGrid.append(errorMessage);
  }
}

loadOrders();
