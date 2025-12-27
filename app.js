const api = {
  menu: '/api/menu',
  orders: '/api/orders',
  reports: '/api/reports/monthly'
};

let menuItems = [];
let cart = [];

function fetchMenu() {
  fetch(api.menu).then(r => r.json()).then(data => {
    menuItems = data;
    renderMenu();
    renderAdminList();
  });
}

function renderMenu() {
  const el = document.getElementById('menu-list');
  el.innerHTML = '';
  menuItems.forEach(item => {
    const card = document.createElement('div');
    card.className = 'card';
    card.innerHTML = `
      <img src="${item.image || 'https://picsum.photos/seed/default/400/300'}" alt="${item.name}">
      <h4>${item.name}</h4>
      <div>₹${item.price}</div>
      <button data-id="${item.id}">Add</button>
    `;
    card.querySelector('button').addEventListener('click', () => addToCart(item));
    el.appendChild(card);
  });
}

function addToCart(item) {
  const found = cart.find(c => c.id === item.id);
  if (found) found.qty++;
  else cart.push({ id: item.id, name: item.name, price: item.price, qty: 1 });
  renderCart();
}

function renderCart() {
  const el = document.getElementById('cart-items');
  el.innerHTML = '';
  let total = 0;
  cart.forEach(ci => {
    const row = document.createElement('div');
    row.className = 'cart-item';
    row.innerHTML = `<div>${ci.name} x ${ci.qty}</div><div>₹${ci.price * ci.qty}</div>`;
    el.appendChild(row);
    total += ci.price * ci.qty;
  });
  document.getElementById('cart-total').textContent = total.toFixed(2);
}

document.getElementById('clear-cart').addEventListener('click', () => { cart = []; renderCart(); });

document.getElementById('print-bill').addEventListener('click', () => {
  const total = document.getElementById('cart-total').textContent;
  const itemsHtml = cart.map(c => `<div>${c.name} x ${c.qty} - ₹${(c.price*c.qty).toFixed(2)}</div>`).join('');
  const html = `<html><head><title>Bill</title></head><body><h1>Bill</h1>${itemsHtml}<h3>Total: ₹${total}</h3></body></html>`;
  const w = window.open('', '_blank');
  w.document.write(html);
  w.document.close();
  w.print();
});

// Payment flow
const paymentModal = document.getElementById('payment-modal');
const paymentDetails = document.getElementById('payment-details');

document.getElementById('pay-now').addEventListener('click', () => {
  const total = document.getElementById('cart-total').textContent;
  if (!cart.length) return alert('Cart is empty');
  
  // Display order summary in payment modal
  const itemsHtml = cart.map(c => `<div style="padding: 5px 0; border-bottom: 1px solid #eee;">${c.name} x ${c.qty} - ₹${(c.price*c.qty).toFixed(2)}</div>`).join('');
  paymentDetails.innerHTML = `
    <div style="margin-bottom: 15px;">
      <h4>Order Summary:</h4>
      ${itemsHtml}
      <div style="margin-top: 10px; font-weight: bold; font-size: 18px;">Total: ₹${total}</div>
    </div>
  `;
  
  paymentModal.classList.remove('hidden');
});

document.getElementById('close-payment').addEventListener('click', () => {
  paymentModal.classList.add('hidden');
});

// Process Payment button
document.getElementById('process-payment').addEventListener('click', () => {
  const total = parseFloat(document.getElementById('cart-total').textContent);
  // Simulate payment processing
  alert(`Processing payment of ₹${total}...\nPayment successful!`);
  // After payment, enable confirm order
  document.getElementById('confirm-order').disabled = false;
  document.getElementById('process-payment').disabled = true;
  document.getElementById('process-payment').textContent = 'Payment Processed';
});

// Confirm Order button
document.getElementById('confirm-order').addEventListener('click', () => {
  const total = parseFloat(document.getElementById('cart-total').textContent);
  if (!cart.length) return alert('Cart is empty');
  
  fetch(api.orders, { 
    method: 'POST', 
    headers: { 'Content-Type': 'application/json' }, 
    body: JSON.stringify({ items: cart, total }) 
  })
    .then(r => r.json()).then(() => {
      alert('Order confirmed and saved successfully!');
      cart = [];
      renderCart();
      paymentModal.classList.add('hidden');
      // Reset payment button
      document.getElementById('process-payment').disabled = false;
      document.getElementById('process-payment').textContent = 'Process Payment';
      document.getElementById('confirm-order').disabled = false;
    }).catch(e => {
      alert('Failed to save order: ' + e.message);
    });
});

// Admin: manage menu
const menuForm = document.getElementById('menu-form');
const menuId = document.getElementById('menu-id');
menuForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const id = menuId.value;
  const name = document.getElementById('menu-name').value;
  const price = parseFloat(document.getElementById('menu-price').value);
  const image = document.getElementById('menu-image').value;
  const payload = { name, price, image };
  if (id) {
    fetch(`${api.menu}/${id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) })
      .then(() => { resetForm(); fetchMenu(); });
  } else {
    fetch(api.menu, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) })
      .then(() => { resetForm(); fetchMenu(); });
  }
});

function resetForm() {
  menuId.value = '';
  document.getElementById('menu-name').value = '';
  document.getElementById('menu-price').value = '';
  document.getElementById('menu-image').value = '';
}
document.getElementById('menu-reset').addEventListener('click', resetForm);

function renderAdminList() {
  const el = document.getElementById('admin-list');
  el.innerHTML = '';
  menuItems.forEach(it => {
    const d = document.createElement('div');
    d.style.display = 'flex';
    d.style.justifyContent = 'space-between';
    d.style.padding = '6px 0';
    d.innerHTML = `<div>${it.name} - ₹${it.price}</div>`;
    const actions = document.createElement('div');
    const edit = document.createElement('button'); edit.textContent = 'Edit';
    const del = document.createElement('button'); del.textContent = 'Delete';
    edit.addEventListener('click', () => { menuId.value = it.id; document.getElementById('menu-name').value = it.name; document.getElementById('menu-price').value = it.price; document.getElementById('menu-image').value = it.image || ''; });
    del.addEventListener('click', () => { if (confirm('Delete item?')) fetch(`${api.menu}/${it.id}`, { method: 'DELETE' }).then(() => fetchMenu()); });
    actions.appendChild(edit); actions.appendChild(del);
    d.appendChild(actions);
    el.appendChild(d);
  });
}

// initial load
fetchMenu();
