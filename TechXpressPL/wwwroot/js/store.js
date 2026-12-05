/* =====================================================================
   store.js  -  the "fake backend"
   Everything (products, users, cart, orders...) is saved in localStorage.
   When you build the real backend, replace the body of each function
   below with a fetch() call to your API. The pages do not need to change.
   ===================================================================== */

const DB = {
  read(key, fallback) {
    try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback; }
    catch (e) { return fallback; }
  },
  write(key, value) { localStorage.setItem(key, JSON.stringify(value)); },
  remove(key) { localStorage.removeItem(key); }
};

const COUPONS = { TECH10: 10 };   // coupon code -> percent discount
const TAX_RATE = 0.08;
const CATEGORIES = [
  { name: "Laptops",   icon: "💻" },
  { name: "Phones",    icon: "📱" },
  { name: "Audio",     icon: "🎧" },
  { name: "Wearables", icon: "⌚" },
  { name: "Cameras",   icon: "📷" }
];

/* ---------- small helpers ---------- */
function esc(s) {   // protects the page from HTML injection
  return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
  });
}
function money(n) { return "$" + Number(n).toLocaleString("en-US", {minimumFractionDigits: 2, maximumFractionDigits: 2}); }
function fmtDate(iso) { return new Date(iso).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }); }

/* ---------- seed data (first run only) ---------- */
const SEED_USERS = [
  { name: "Admin",          email: "admin@techxpress.com", password: "admin123", role: "admin",    phone: "", addresses: [] },
  { name: "Youssef Farouk", email: "user@techxpress.com",  password: "123456",   role: "customer", phone: "01000000000", addresses: [{ id: 1, label: "Home", street: "12 Nile St", city: "Cairo, Egypt", phone: "01000000000", isDefault: true }] },
  { name: "Sara Ali",       email: "sara@example.com",     password: "123456",   role: "customer", phone: "01111111111", addresses: [] },
  { name: "Omar Hassan",    email: "omar@example.com",     password: "123456",   role: "customer", phone: "01222222222", addresses: [] }
];

function daysAgo(n) { return new Date(Date.now() - n * 86400000).toISOString(); }

function seedOrder(no, email, items, status, days, payment) {
  const lines = items.map(function (i) {
    const p = typeof IMPORTED_PRODUCTS === "undefined" ? null : IMPORTED_PRODUCTS[i[0]];
    return p ? { id: p.id, name: p.name, icon: p.icon, price: p.price, qty: i[1] } : null;
  }).filter(Boolean);
  if (!lines.length) return null;
  const sub = lines.reduce(function (s, l) { return s + l.price * l.qty; }, 0);
  const t = calcTotals(lines, "", 15);
  return { id: "TX-" + no, email: email, items: lines, subtotal: sub, discount: 0, shipping: 15, tax: t.tax, total: t.total,
           status: status, date: daysAgo(days), payment: payment, delivery: "express",
           address: { name: "Customer", phone: "01000000000", street: "12 Nile St", city: "Cairo, Egypt" } };
}

function initDB() {
  initBase();
  mergeImportedProducts();
}

/* Adds the cleaned dataset (js/imported-products.js) once, even on browsers that were already seeded.
   When the real backend exists, delete this function and the script tag: the data lives in SQL Server. */
function mergeImportedProducts() {
  const list = getProducts().filter(function (p) { return p.id < 1 || p.id > 13; });
  if (typeof IMPORTED_PRODUCTS === "undefined" || DB.read("tx_imported_v1", false)) {
    DB.write("tx_products", list);
    return;
  }
  const have = new Set(list.map(function (p) { return p.id; }));
  IMPORTED_PRODUCTS.forEach(function (p) { if (!have.has(p.id)) list.push(p); });
  DB.write("tx_products", list);
  DB.write("tx_imported_v1", true);
}

function initBase() {
  if (DB.read("tx_seeded_v1", false)) return;
  DB.write("tx_users", SEED_USERS);
  DB.write("tx_orders", [
    seedOrder(1042, "user@techxpress.com", [[1, 1], [4, 2]], "Shipped", 11, "card"),
    seedOrder(1031, "user@techxpress.com", [[4, 1]], "Delivered", 29, "card"),
    seedOrder(1019, "user@techxpress.com", [[5, 1]], "Cancelled", 50, "cash"),
    seedOrder(1040, "sara@example.com", [[2, 1]], "Processing", 2, "card"),
    seedOrder(1035, "omar@example.com", [[7, 1], [12, 2]], "Delivered", 20, "cash"),
    seedOrder(1030, "omar@example.com", [[9, 1]], "Delivered", 55, "card"),
    seedOrder(1025, "sara@example.com", [[10, 1]], "Delivered", 85, "card"),
    seedOrder(1020, "sara@example.com", [[6, 1], [13, 1]], "Delivered", 120, "card")
  ].filter(Boolean));
  DB.write("tx_seeded_v1", true);
}

/* ---------- products ---------- */
function getProducts() { return DB.read("tx_products", []); }
function getProduct(id) { return getProducts().find(function (p) { return p.id === Number(id); }) || null; }
function stockStatus(p) { return p.stock <= 0 ? "out" : (p.stock <= 5 ? "low" : "in"); }

function saveProduct(p) {          // add (no id) or update (has id)
  const list = getProducts();
  if (p.id) {
    const i = list.findIndex(function (x) { return x.id === p.id; });
    if (i >= 0) list[i] = p;
  } else {
    p.id = list.reduce(function (m, x) { return Math.max(m, x.id); }, 0) + 1;
    list.push(p);
  }
  DB.write("tx_products", list);
  return p;
}
function deleteProduct(id) {
  DB.write("tx_products", getProducts().filter(function (p) { return p.id !== Number(id); }));
}

/* ---------- users / auth ---------- */
function getUsers() { return DB.read("tx_users", []); }
function currentUser() {
  if (typeof window.TX_AUTH !== "undefined") return window.TX_AUTH;   // real cookie-auth user from _Layout (null = guest)
  const s = DB.read("tx_session", null);
  if (!s) return null;
  return getUsers().find(function (u) { return u.email === s.email; }) || null;
}
function login(email, password) {
  const u = getUsers().find(function (x) { return x.email.toLowerCase() === email.toLowerCase() && x.password === password; });
  if (!u) return null;
  const guestCart = DB.read("tx_cart_guest", []);
  DB.write("tx_session", { email: u.email });
  guestCart.forEach(function (i) { const p = getProduct(i.id); const existing = getCart().find(x => x.id === i.id); const qty = p ? Math.min(i.qty, p.stock - (existing ? existing.qty : 0)) : 0; if (qty > 0) addToCart(i.id, qty); });   // keep what the guest added
  DB.remove("tx_cart_guest");
  return u;
}
function register(name, email, password) {
  const users = getUsers();
  if (users.some(function (u) { return u.email.toLowerCase() === email.toLowerCase(); })) return { error: "This email is already registered" };
  users.push({ name: name, email: email, password: password, role: "customer", phone: "", addresses: [] });
  DB.write("tx_users", users);
  return { user: login(email, password) };
}
function logout() { DB.remove("tx_session"); }
function updateUser(email, changes) {
  const users = getUsers();
  const u = users.find(function (x) { return x.email === email; });
  if (!u) return null;
  Object.assign(u, changes);
  DB.write("tx_users", users);
  return u;
}

/* ---------- cart (one per user, guests have their own) ---------- */
function cartKey() { const u = currentUser(); return "tx_cart_" + (u ? u.email : "guest"); }
function getCart() { return DB.read(cartKey(), []).filter(i => getProduct(i.id)); }
function saveCart(c) { DB.write(cartKey(), c); }

function addToCart(id, qty) {
  const p = getProduct(id);
  if (!p || p.stock <= 0) return false;
  const cart = getCart();
  const item = cart.find(function (i) { return i.id === p.id; });
  if (!Number.isInteger(qty) || qty < 1 || (item ? item.qty : 0) + qty > p.stock) return false;
  if (item) item.qty += qty;
  else cart.push({ id: p.id, qty: Math.min(qty, p.stock) });
  saveCart(cart);
  return true;
}
function setCartQty(id, qty) {
  const p = getProduct(id);
  const cart = getCart();
  const item = cart.find(function (i) { return i.id === Number(id); });
  if (item && p) item.qty = Math.max(1, Math.min(qty, Math.max(p.stock, 1)));
  saveCart(cart);
}
function removeFromCart(id) { saveCart(getCart().filter(function (i) { return i.id !== Number(id); })); }
function clearCart() { saveCart([]); }
function cartCount() { return getCart().reduce(function (s, i) { return s + i.qty; }, 0); }
function cartLines() {   // cart items + full product, "out" = no stock left
  return getCart().map(function (i) {
    const p = getProduct(i.id);
    return p ? { product: p, qty: i.qty, out: p.stock < i.qty } : null;
  }).filter(Boolean);
}

/* ---------- coupon + totals ---------- */
function getCoupon() { return DB.read("tx_coupon", ""); }
function applyCoupon(code) {
  code = String(code).trim().toUpperCase();
  if (!Object.prototype.hasOwnProperty.call(COUPONS, code)) return false;
  DB.write("tx_coupon", code);
  return true;
}
function removeCoupon() { DB.remove("tx_coupon"); }

function shippingFor(subtotal, delivery) {
  if (subtotal <= 0) return 0;
  if (delivery === "express") return 15;
  return subtotal >= 100 ? 0 : 9;     // free standard delivery over $100
}
function calcTotals(items, couponCode, shipping) {   // items: [{price, qty}]
  const subtotal = items.reduce(function (s, i) { return s + i.price * i.qty; }, 0);
  const percent = Object.prototype.hasOwnProperty.call(COUPONS, couponCode) ? COUPONS[couponCode] : 0;
  const discount = Math.round(subtotal * percent) / 100;
  const tax = Math.round((subtotal - discount) * TAX_RATE * 100) / 100;
  const total = subtotal - discount + shipping + tax;
  return { subtotal: subtotal, discount: discount, shipping: shipping, tax: tax, total: total };
}

/* ---------- wishlist (needs a signed-in user) ---------- */
function wishKey() { const u = currentUser(); return u ? "tx_wish_" + u.email : null; }
function getWishlist() { const k = wishKey(); return k ? DB.read(k, []) : []; }
function inWishlist(id) { return getWishlist().includes(Number(id)); }
function toggleWishlist(id) {   // returns true if now in wishlist
  const k = wishKey();
  if (!k) return false;
  id = Number(id);
  let list = getWishlist();
  const on = !list.includes(id);
  list = on ? list.concat([id]) : list.filter(function (x) { return x !== id; });
  DB.write(k, list);
  return on;
}

/* ---------- compare (max 3 products) ---------- */
function getCompare() {
  return DB.read("tx_compare", []).map(Number).filter(function (n) { return n && !isNaN(n); });
}
function toggleCompare(id) {    // returns {on, full}
  id = Number(id);
  let list = getCompare();
  const i = list.indexOf(id);
  if (i !== -1) {
    list.splice(i, 1);
    DB.write("tx_compare", list);
    return { on: false, full: false };
  }
  if (list.length >= 3) return { on: false, full: true };
  list.push(id);
  DB.write("tx_compare", list);
  return { on: true, full: false };
}
function clearCompare() { DB.write("tx_compare", []); }

/* ---------- orders ---------- */
function getAllOrders() { return DB.read("tx_orders", []).sort(function (a, b) { return new Date(b.date) - new Date(a.date); }); }
function getOrders(email) { return getAllOrders().filter(function (o) { return o.email === email; }); }
function getOrder(id) { return getAllOrders().find(function (o) { return o.id === id; }) || null; }

function createOrder(data) {    // data: {address, delivery, payment}  -> builds the order from the cart
  const user = currentUser();
  const lines = cartLines().filter(function (l) { return !l.out; });
  if (!user || user.role === "admin" || lines.length === 0 || lines.length !== getCart().length) return null;

  const items = lines.map(function (l) {
    return { id: l.product.id, name: l.product.name, icon: l.product.icon, price: l.product.price, qty: Math.min(l.qty, l.product.stock) };
  });
  const sub = items.reduce(function (s, i) { return s + i.price * i.qty; }, 0);
  const code = getCoupon();
  const t = calcTotals(items, code, shippingFor(sub, data.delivery));

  const orders = DB.read("tx_orders", []);
  const nextNo = orders.reduce(function (m, o) { return Math.max(m, Number(o.id.replace("TX-", ""))); }, 1000) + 1;
  const order = { id: "TX-" + nextNo, email: user.email, items: items, subtotal: t.subtotal, discount: t.discount, coupon: code,
                  shipping: t.shipping, tax: t.tax, total: t.total, status: "Processing", date: new Date().toISOString(),
                  payment: data.payment, delivery: data.delivery, address: data.address };
  orders.push(order);
  DB.write("tx_orders", orders);
  changeStock(order, -1);
  clearCart();
  removeCoupon();
  return order;
}
function changeStock(order, direction) {   // -1 = take from stock, +1 = give back
  const list = getProducts();
  order.items.forEach(function (i) {
    const p = list.find(function (x) { return x.id === i.id; });
    if (p) p.stock = Math.max(0, p.stock + direction * i.qty);
  });
  DB.write("tx_products", list);
}
function updateOrderStatus(id, status) {
  const orders = DB.read("tx_orders", []);
  const o = orders.find(function (x) { return x.id === id; });
  if (!o || o.status === status) return;
  if (status === "Cancelled") changeStock(o, +1);
  if (o.status === "Cancelled") changeStock(o, -1);
  o.status = status;
  DB.write("tx_orders", orders);
}

initDB();
