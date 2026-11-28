initPage();

function startAccount() {
  const sections = ["dashboard", "profile", "orders", "addresses", "password"];

  function renderAll() {
    const user = currentUser();
    const orders = getOrders(user.email);

    // dashboard
    document.getElementById("userName").textContent = user.name.split(" ")[0];
    document.getElementById("statOrders").textContent = orders.length;
    document.getElementById("statWish").textContent = getWishlist().length;
    document.getElementById("statAddr").textContent = (user.addresses || []).length;
    document.getElementById("recentOrders").innerHTML = orders.slice(0, 3).map(function (o) {
      return '<tr><td><strong>#' + esc(o.id) + '</strong></td><td>' + fmtDate(o.date) + '</td><td>' + statusBadge(o.status) + '</td><td>' + money(o.total) + '</td></tr>';
    }).join("") || '<tr><td colspan="4" class="text-muted">No orders yet</td></tr>';
    const def = (user.addresses || []).find(function (a) { return a.isDefault; });
    document.getElementById("defaultAddress").textContent = def ? def.street + ", " + def.city : "No saved address yet";

    // profile
    document.getElementById("profName").value = user.name;
    document.getElementById("profEmail").value = user.email;
    document.getElementById("profPhone").value = user.phone || "";

    // orders
    document.getElementById("ordersBody").innerHTML = orders.map(function (o) {
      return '<tr><td><strong>#' + esc(o.id) + '</strong></td><td>' + fmtDate(o.date) + '</td><td>' + statusBadge(o.status) + '</td><td>' + money(o.total) + '</td>' +
        '<td class="text-end"><button class="btn btn-sm btn-outline-primary" data-view="' + esc(o.id) + '">Details</button> ' +
        (o.status === "Processing" ? '<button class="btn btn-sm btn-outline-danger" data-cancel="' + esc(o.id) + '">Cancel</button>' : '') + '</td></tr>';
    }).join("");
    document.getElementById("noOrders").classList.toggle("d-none", orders.length > 0);

    // addresses
    document.getElementById("addressList").innerHTML = (user.addresses || []).map(function (a) {
      return '<div class="col-md-6"><div class="tx-card h-100"><div class="d-flex justify-content-between"><strong>' + esc(a.label || "Address") + '</strong>' +
        (a.isDefault ? '<span class="badge text-bg-primary">Default</span>' : '') + '</div>' +
        '<div class="text-muted small my-2">' + esc(a.street) + ', ' + esc(a.city) + '<br>' + esc(a.phone) + '</div>' +
        (a.isDefault ? '' : '<button class="btn btn-sm btn-outline-primary" data-default="' + a.id + '">Make default</button> ') +
        '<button class="btn btn-sm btn-outline-danger" data-delete="' + a.id + '">Delete</button></div></div>';
    }).join("") || '<div class="col-12"><p class="text-muted">No saved addresses yet.</p></div>';
  }

  // sections by #hash
  function showSection() {
    let name = (location.hash || "#dashboard").slice(1);
    if (!sections.includes(name)) name = "dashboard";
    document.querySelectorAll(".acc-section").forEach(function (s) { s.classList.toggle("d-none", s.id !== "sec-" + name); });
    document.querySelectorAll("#accountMenu a[data-section]").forEach(function (a) { a.classList.toggle("active", a.dataset.section === name); });
  }
  window.addEventListener("hashchange", showSection);

  // profile
  document.getElementById("profileForm").addEventListener("submit", function (e) {
    e.preventDefault();
    const name = document.getElementById("profName");
    if (setInvalid(name, name.value.trim() === "")) return;
    updateUser(currentUser().email, { name: name.value.trim(), phone: document.getElementById("profPhone").value.trim() });
    renderNavbar("navbar");
    renderAll();
    showToast("✓ Profile saved");
  });

  // orders: details + cancel
  document.getElementById("ordersBody").addEventListener("click", function (e) {
    const view = e.target.closest("[data-view]");
    const cancel = e.target.closest("[data-cancel]");
    if (view) {
      document.getElementById("orderModalBody").innerHTML = orderDetailsHtml(getOrder(view.dataset.view));
      bootstrap.Modal.getOrCreateInstance(document.getElementById("orderModal")).show();
    }
    if (cancel && confirm("Cancel this order?")) {
      updateOrderStatus(cancel.dataset.cancel, "Cancelled");
      showToast("Order cancelled", "warning");
      renderAll();
    }
  });

  // addresses
  document.getElementById("addressForm").addEventListener("submit", function (e) {
    e.preventDefault();
    const street = document.getElementById("addrStreet");
    const city = document.getElementById("addrCity");
    const bad = [setInvalid(street, street.value.trim() === ""), setInvalid(city, city.value.trim() === "")];
    if (bad.includes(true)) return;
    const user = currentUser();
    const list = user.addresses || [];
    const nextId = list.reduce(function (m, a) { return Math.max(m, a.id); }, 0) + 1;
    list.push({ id: nextId, label: document.getElementById("addrLabel").value.trim() || "Address", street: street.value.trim(), city: city.value.trim(), phone: document.getElementById("addrPhone").value.trim(), isDefault: list.length === 0 });
    updateUser(user.email, { addresses: list });
    this.reset();
    renderAll();
    showToast("✓ Address saved");
  });
  document.getElementById("addressList").addEventListener("click", function (e) {
    const user = currentUser();
    let list = user.addresses || [];
    const def = e.target.closest("[data-default]");
    const del = e.target.closest("[data-delete]");
    if (def) list.forEach(function (a) { a.isDefault = String(a.id) === def.dataset.default; });
    if (del) {
      list = list.filter(function (a) { return String(a.id) !== del.dataset.delete; });
      if (list.length && !list.some(function (a) { return a.isDefault; })) list[0].isDefault = true;
    }
    if (def || del) { updateUser(user.email, { addresses: list }); renderAll(); }
  });

  // password
  document.getElementById("passForm").addEventListener("submit", function (e) {
    e.preventDefault();
    const cur = document.getElementById("curPass");
    const n1 = document.getElementById("newPass");
    const n2 = document.getElementById("newPass2");
    const bad = [setInvalid(cur, cur.value !== currentUser().password), setInvalid(n1, n1.value.length < 6), setInvalid(n2, n2.value !== n1.value)];
    if (bad.includes(true)) return;
    updateUser(currentUser().email, { password: n1.value });
    this.reset();
    showToast("✓ Password updated");
  });

  renderAll();
  showSection();
}

if (requireLogin()) startAccount();