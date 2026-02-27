const RISOL_VARIANTS = [
  { name: "Risol Mayo Smoke Beef", price: 8000 },
  { name: "Risol Ragout Ayam", price: 7500 },
  { name: "Risol Keju", price: 7000 },
  { name: "Risol Coklat", price: 7000 },
  { name: "Risol Pedas Mercon", price: 8500 },
  { name: "Risol Tuna Mayo", price: 9000 },
  { name: "Risol Jamur Cream", price: 7800 },
  { name: "Risol Sosis Mozza", price: 9200 },
  { name: "Risol Sayur", price: 6500 },
  { name: "Risol Special Mix", price: 10000 },
];

const state = {
  role: "cashier",
  cart: [],
  orders: JSON.parse(localStorage.getItem("risolOrders") || "[]"),
};

const el = {
  roleSelect: document.getElementById("roleSelect"),
  customerName: document.getElementById("customerName"),
  variantSelect: document.getElementById("variantSelect"),
  qtyInput: document.getElementById("qtyInput"),
  addItemBtn: document.getElementById("addItemBtn"),
  cartBody: document.getElementById("cartBody"),
  discountInput: document.getElementById("discountInput"),
  taxInput: document.getElementById("taxInput"),
  paidInput: document.getElementById("paidInput"),
  subtotalText: document.getElementById("subtotalText"),
  totalText: document.getElementById("totalText"),
  changeText: document.getElementById("changeText"),
  saveUnpaidBtn: document.getElementById("saveUnpaidBtn"),
  payBtn: document.getElementById("payBtn"),
  clearBtn: document.getElementById("clearBtn"),
  historyBody: document.getElementById("historyBody"),
  searchInput: document.getElementById("searchInput"),
  statusFilter: document.getElementById("statusFilter"),
  adminPanel: document.getElementById("adminPanel"),
  orderRowTemplate: document.getElementById("orderRowTemplate"),
};

function currency(num) {
  return new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(
    Number(num) || 0
  );
}

function seedVariants() {
  RISOL_VARIANTS.forEach((variant, i) => {
    const option = document.createElement("option");
    option.value = i;
    option.textContent = `${variant.name} - ${currency(variant.price)}`;
    el.variantSelect.appendChild(option);
  });
}

function addToCart() {
  const idx = Number(el.variantSelect.value);
  const qty = Number(el.qtyInput.value);
  const variant = RISOL_VARIANTS[idx];
  if (!variant || qty < 1) return;

  const existing = state.cart.find((x) => x.name === variant.name);
  if (existing) {
    existing.qty += qty;
  } else {
    state.cart.push({ ...variant, qty });
  }
  renderCart();
}

function removeFromCart(name) {
  state.cart = state.cart.filter((item) => item.name !== name);
  renderCart();
}

function calculateTotals() {
  const subtotal = state.cart.reduce((sum, item) => sum + item.price * item.qty, 0);
  const discount = Number(el.discountInput.value) || 0;
  const taxPercent = Number(el.taxInput.value) || 0;
  const taxed = Math.max(0, subtotal - discount) * (taxPercent / 100);
  const total = Math.max(0, subtotal - discount + taxed);
  const paid = Number(el.paidInput.value) || 0;
  const change = paid - total;
  return { subtotal, total, change };
}

function renderCart() {
  el.cartBody.innerHTML = "";
  state.cart.forEach((item) => {
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td>${item.name}</td>
      <td>${currency(item.price)}</td>
      <td>${item.qty}</td>
      <td>${currency(item.price * item.qty)}</td>
      <td><button class="small-btn secondary" data-remove="${item.name}">X</button></td>
    `;
    el.cartBody.appendChild(tr);
  });
  const totals = calculateTotals();
  el.subtotalText.textContent = currency(totals.subtotal);
  el.totalText.textContent = currency(totals.total);
  el.changeText.textContent = currency(totals.change);
}

function clearOrder() {
  state.cart = [];
  el.customerName.value = "";
  el.discountInput.value = 0;
  el.taxInput.value = 0;
  el.paidInput.value = 0;
  renderCart();
}

function saveOrder(status = "unpaid") {
  const customer = el.customerName.value.trim();
  if (!customer || state.cart.length === 0) {
    alert("Please input customer and add at least one item.");
    return;
  }

  const { subtotal, total } = calculateTotals();
  const paidAmount = Number(el.paidInput.value) || 0;
  const order = {
    id: `RSL-${Date.now().toString().slice(-6)}`,
    customer,
    items: state.cart.map((x) => ({ ...x })),
    subtotal,
    total,
    status,
    paidAmount,
    createdAt: new Date().toISOString(),
  };

  state.orders.unshift(order);
  localStorage.setItem("risolOrders", JSON.stringify(state.orders));
  renderOrders();
  clearOrder();
}

function markPaid(orderId) {
  const order = state.orders.find((o) => o.id === orderId);
  if (!order) return;
  order.status = "paid";
  order.paidAmount = order.total;
  localStorage.setItem("risolOrders", JSON.stringify(state.orders));
  renderOrders();
}

function renderOrders() {
  const search = el.searchInput.value.trim().toLowerCase();
  const filter = el.statusFilter.value;
  el.historyBody.innerHTML = "";

  state.orders
    .filter((order) => {
      const text = `${order.id} ${order.customer}`.toLowerCase();
      const bySearch = !search || text.includes(search);
      const byStatus = filter === "all" || order.status === filter;
      return bySearch && byStatus;
    })
    .forEach((order) => {
      const row = el.orderRowTemplate.content.cloneNode(true);
      row.querySelector(".order-id").textContent = order.id;
      row.querySelector(".customer").textContent = order.customer;
      row.querySelector(".items").textContent = order.items.map((i) => `${i.name} x${i.qty}`).join(", ");
      row.querySelector(".total").textContent = currency(order.total);
      row.querySelector(
        ".status"
      ).innerHTML = `<span class="badge ${order.status}">${order.status.toUpperCase()}</span>`;
      row.querySelector(".created").textContent = new Date(order.createdAt).toLocaleString("id-ID");

      const actionCell = row.querySelector(".action");
      if (order.status === "unpaid") {
        const btn = document.createElement("button");
        btn.className = "small-btn";
        btn.dataset.payId = order.id;
        btn.textContent = "Mark Paid";
        actionCell.appendChild(btn);
      } else {
        actionCell.textContent = "-";
      }

      el.historyBody.appendChild(row);
    });
}

function updateRole(role) {
  state.role = role;
  const isAdmin = role === "admin";
  el.adminPanel.style.display = "block";
  el.statusFilter.disabled = !isAdmin;
  el.searchInput.disabled = !isAdmin;
  if (!isAdmin) {
    el.statusFilter.value = "all";
    el.searchInput.value = "";
  }
  renderOrders();
}

el.addItemBtn.addEventListener("click", addToCart);
el.discountInput.addEventListener("input", renderCart);
el.taxInput.addEventListener("input", renderCart);
el.paidInput.addEventListener("input", renderCart);
el.clearBtn.addEventListener("click", clearOrder);
el.saveUnpaidBtn.addEventListener("click", () => saveOrder("unpaid"));
el.payBtn.addEventListener("click", () => saveOrder("paid"));
el.roleSelect.addEventListener("change", (e) => updateRole(e.target.value));
el.searchInput.addEventListener("input", renderOrders);
el.statusFilter.addEventListener("change", renderOrders);

el.cartBody.addEventListener("click", (e) => {
  const target = e.target;
  if (target.matches("[data-remove]")) {
    removeFromCart(target.dataset.remove);
  }
});

el.historyBody.addEventListener("click", (e) => {
  const target = e.target;
  if (target.matches("[data-pay-id]")) {
    markPaid(target.dataset.payId);
  }
});

seedVariants();
renderCart();
renderOrders();
updateRole(state.role);
