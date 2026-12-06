initDB();
applyTheme();

function startAdmin() {
  document.getElementById("adminApp").classList.remove("d-none");
  document.getElementById("adminName").textContent = currentUser().name;
  document.getElementById("themeBtn").addEventListener("click", toggleTheme);
  applyTheme();

  const productModal = bootstrap.Modal.getOrCreateInstance(document.getElementById("productModal"));
  document.getElementById("pCat").innerHTML = CATEGORIES.map(function (c) { return '<option>' + c.name + '</option>'; }).join("");

  /* ---------- sections ---------- */
  function showSection() {
    let name = (location.hash || "#dashboard").slice(1);
    if (!document.getElementById("sec-" + name)) name = "dashboard";
    document.querySelectorAll(".admin-section").forEach(function (s) { s.classList.toggle("d-none", s.id !== "sec-" + name); });
    document.querySelectorAll(".admin-side a[data-section]").forEach(function (a) { a.classList.toggle("active", a.dataset.section === name); });
  }
  window.addEventListener("hashchange", showSection);

  /* ---------- dashboard ---------- */
  function monthlyRevenue() {
    const months = [];
    const now = new Date();
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      months.push({ label: d.toLocaleString("en", { month: "short" }), year: d.getFullYear(), month: d.getMonth(), total: 0 });
    }
    getAllOrders().filter(function (o) { return o.status !== "Cancelled"; }).forEach(function (o) {
      const d = new Date(o.date);
      const m = months.find(function (x) { return x.month === d.getMonth() && x.year === d.getFullYear(); });
      if (m) m.total += o.total;
    });
    return months;
  }

  function renderDashboard() {
    const orders = getAllOrders();
    const revenue = orders.filter(function (o) { return o.status !== "Cancelled"; }).reduce(function (s, o) { return s + o.total; }, 0);
    document.getElementById("kpiRevenue").textContent = money(revenue);
    document.getElementById("kpiOrders").textContent = orders.length;
    document.getElementById("kpiCustomers").textContent = getUsers().filter(function (u) { return u.role === "customer"; }).length;
    document.getElementById("kpiLow").textContent = getProducts().filter(function (p) { return p.stock <= 5; }).length;

    const months = monthlyRevenue();
    const max = Math.max(1, ...months.map(function (m) { return m.total; }));
    document.getElementById("chartBars").innerHTML = months.map(function (m) {
      return '<div class="flex-fill text-center d-flex flex-column justify-content-end" style="height:100%">' +
        '<small class="text-muted">' + (m.total ? money(m.total) : "") + '</small>' +
        '<div class="bar" style="height:' + Math.max(3, Math.round(m.total / max * 140)) + 'px"></div><small>' + m.label + '</small></div>';
    }).join("");

    document.getElementById("recentOrders").innerHTML = orders.slice(0, 5).map(function (o) {
      return '<div class="d-flex justify-content-between border-bottom py-2"><div><strong>#' + esc(o.id) + '</strong><br><small class="text-muted">' + money(o.total) + '</small></div><span class="align-self-center">' + statusBadge(o.status) + '</span></div>';
    }).join("");
  }

  /* ---------- products ---------- */
  function stockColor(p) { return p.stock <= 0 ? "danger" : (p.stock <= 5 ? "warning" : "success"); }

  function renderProductsTable() {
    const text = document.getElementById("productSearch").value.trim().toLowerCase();
    document.getElementById("productsBody").innerHTML = getProducts().filter(function (p) {
      return (p.name + " " + p.brand + " " + p.cat).toLowerCase().includes(text);
    }).map(function (p) {
      return '<tr><td>' + esc(p.icon) + ' <strong>' + esc(p.name) + '</strong></td><td>' + esc(p.cat) + '</td><td>' + esc(p.brand) + '</td>' +
        '<td><span class="badge text-bg-' + stockColor(p) + '">' + p.stock + '</span></td><td>' + money(p.price) + '</td>' +
        '<td><button class="btn btn-sm btn-link" data-edit="' + p.id + '">Edit</button> <button class="btn btn-sm btn-link text-danger" data-del="' + p.id + '">Delete</button></td></tr>';
    }).join("");
  }

  function openProductForm(p) {
    document.getElementById("productModalTitle").textContent = p ? "Edit product" : "Add product";
    document.getElementById("pId").value = p ? p.id : "";
    document.getElementById("pName").value = p ? p.name : "";
    document.getElementById("pBrand").value = p ? p.brand : "";
    document.getElementById("pCat").value = p ? p.cat : CATEGORIES[0].name;
    document.getElementById("pPrice").value = p ? p.price : "";
    document.getElementById("pOld").value = p && p.old ? p.old : "";
    document.getElementById("pStock").value = p ? p.stock : "";
    document.getElementById("pIcon").value = p ? p.icon : "📦";
    document.getElementById("pBadge").value = p ? p.badge : "";
    document.getElementById("pDesc").value = p ? p.desc : "";
    document.getElementById("pSpecs").value = p ? Object.keys(p.specs || {}).map(function (k) { return k + ": " + p.specs[k]; }).join("\n") : "";
    document.querySelectorAll("#productForm .is-invalid").forEach(function (x) { x.classList.remove("is-invalid"); });
    productModal.show();
  }

  document.getElementById("addProductBtn").addEventListener("click", function () { openProductForm(null); });
  document.getElementById("productSearch").addEventListener("input", renderProductsTable);
  document.getElementById("productsBody").addEventListener("click", function (e) {
    const edit = e.target.closest("[data-edit]");
    const del = e.target.closest("[data-del]");
    if (edit) openProductForm(getProduct(edit.dataset.edit));
    if (del && confirm("Delete this product? This cannot be undone.")) {
      deleteProduct(del.dataset.del);
      renderAll();
      showToast("Product deleted", "danger");
    }
  });

  document.getElementById("productForm").addEventListener("submit", function (e) {
    e.preventDefault();
    const name = document.getElementById("pName");
    const brand = document.getElementById("pBrand");
    const price = document.getElementById("pPrice");
    const stock = document.getElementById("pStock");
    const bad = [
      setInvalid(name, name.value.trim() === ""),
      setInvalid(brand, brand.value.trim() === ""),
      setInvalid(price, !(Number(price.value) > 0)),
      setInvalid(stock, stock.value === "" || Number(stock.value) < 0)
    ];
    if (bad.includes(true)) return;

    const specs = {};
    document.getElementById("pSpecs").value.split("\n").forEach(function (line) {
      const i = line.indexOf(":");
      if (i > 0) specs[line.slice(0, i).trim()] = line.slice(i + 1).trim();
    });
    const id = Number(document.getElementById("pId").value) || 0;
    saveProduct({
      id: id, name: name.value.trim(), brand: brand.value.trim(), cat: document.getElementById("pCat").value,
      price: Number(price.value), old: Number(document.getElementById("pOld").value) || 0, stock: Number(stock.value),
      icon: document.getElementById("pIcon").value.trim() || "📦", badge: document.getElementById("pBadge").value.trim(),
      desc: document.getElementById("pDesc").value.trim(), specs: specs,
      imageUrl: id ? (getProduct(id) || {}).imageUrl : undefined
    });
    productModal.hide();
    renderAll();
    showToast("✓ Product saved");
  });

  /* ---------- categories + brands ---------- */
  function renderCategoriesBrands() {
    const list = getProducts();
    document.getElementById("categoriesBody").innerHTML = CATEGORIES.map(function (c) {
      return '<tr><td>' + c.icon + ' ' + c.name + '</td><td>' + list.filter(function (p) { return p.cat === c.name; }).length + '</td></tr>';
    }).join("");
    const counts = {};
    list.forEach(function (p) { counts[p.brand] = (counts[p.brand] || 0) + 1; });
    document.getElementById("brandsBody").innerHTML = Object.keys(counts).sort().map(function (b) {
      return '<tr><td>' + esc(b) + '</td><td>' + counts[b] + '</td></tr>';
    }).join("");
  }

  /* ---------- orders ---------- */
  function renderOrdersTable() {
    const users = getUsers();
    const statuses = ["Processing", "Shipped", "Delivered", "Cancelled"];
    document.getElementById("ordersBody").innerHTML = getAllOrders().map(function (o) {
      const u = users.find(function (x) { return x.email === o.email; });
      return '<tr><td><strong>#' + esc(o.id) + '</strong></td><td>' + esc(u ? u.name : o.email) + '<br><small class="text-muted">' + esc(o.email) + '</small></td>' +
        '<td>' + fmtDate(o.date) + '</td><td>' + money(o.total) + '</td>' +
        '<td><select class="form-select form-select-sm status-select" data-id="' + esc(o.id) + '" style="width:140px">' +
          statuses.map(function (s) { return '<option ' + (s === o.status ? "selected" : "") + '>' + s + '</option>'; }).join("") + '</select></td>' +
        '<td><button class="btn btn-sm btn-outline-primary" data-view="' + esc(o.id) + '">Details</button></td></tr>';
    }).join("");
  }
  document.getElementById("ordersBody").addEventListener("change", function (e) {
    if (!e.target.classList.contains("status-select")) return;
    updateOrderStatus(e.target.dataset.id, e.target.value);   // the customer sees the new status in My Orders
    renderAll();
    showToast("✓ Order status updated");
  });
  document.getElementById("ordersBody").addEventListener("click", function (e) {
    const v = e.target.closest("[data-view]");
    if (!v) return;
    document.getElementById("orderModalBody").innerHTML = orderDetailsHtml(getOrder(v.dataset.view));
    bootstrap.Modal.getOrCreateInstance(document.getElementById("orderModal")).show();
  });

  /* ---------- customers ---------- */
  function renderCustomers() {
    const orders = getAllOrders();
    document.getElementById("customersBody").innerHTML = getUsers().filter(function (u) { return u.role === "customer"; }).map(function (u) {
      const mine = orders.filter(function (o) { return o.email === u.email; });
      const spent = mine.filter(function (o) { return o.status !== "Cancelled"; }).reduce(function (s, o) { return s + o.total; }, 0);
      return '<tr><td>' + esc(u.name) + '</td><td>' + esc(u.email) + '</td><td>' + esc(u.phone || "-") + '</td><td>' + mine.length + '</td><td>' + money(spent) + '</td></tr>';
    }).join("");
  }

  /* ---------- stock ---------- */
  function renderStock() {
    const lowOnly = document.getElementById("lowOnly").checked;
    document.getElementById("stockBody").innerHTML = getProducts().filter(function (p) { return !lowOnly || p.stock <= 5; }).map(function (p) {
      return '<tr><td>' + esc(p.icon) + ' ' + esc(p.name) + '</td><td>' + stockBadge(p) + '</td>' +
        '<td><input type="number" min="0" class="form-control form-control-sm stock-input" id="stock' + p.id + '" value="' + p.stock + '"></td>' +
        '<td><button class="btn btn-sm btn-primary" data-save="' + p.id + '">Save</button></td></tr>';
    }).join("");
  }
  document.getElementById("lowOnly").addEventListener("change", renderStock);
  document.getElementById("stockBody").addEventListener("click", function (e) {
    const s = e.target.closest("[data-save]");
    if (!s) return;
    const p = getProduct(s.dataset.save);
    p.stock = Math.max(0, Number(document.getElementById("stock" + p.id).value) || 0);
    saveProduct(p);
    renderAll();
    showToast("✓ Stock updated");
  });

  function renderAll() {
    renderDashboard();
    renderProductsTable();
    renderCategoriesBrands();
    renderOrdersTable();
    renderCustomers();
    renderStock();
  }

  renderAll();
  showSection();
}

if (requireAdmin()) {
  startAdmin();
  renderFooter("footer");
  setupBackToTop();
}
