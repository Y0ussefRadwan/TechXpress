
/* =====================================================================
   layout.js - navbar, footer, product card, toast and page guards
   Every page calls initPage() first.
   ===================================================================== */

// Applies the saved light or dark theme to the page and updates the theme button.
function applyTheme() {
  const dark = DB.read("tx_dark", false);
  document.body.classList.toggle("dark", dark);
  document.documentElement.setAttribute("data-bs-theme", dark ? "dark" : "light");
  document.querySelectorAll("#themeBtn").forEach(function (btn) {
    btn.textContent = dark ? "☀️" : "🌙";
    btn.setAttribute("aria-label", dark ? "Switch to light theme" : "Switch to dark theme");
    btn.setAttribute("title", dark ? "Light theme" : "Dark theme");
  });
}

// Toggles the theme and saves the selected preference.
function toggleTheme() { DB.write("tx_dark", !DB.read("tx_dark", false)); applyTheme(); }

// Logs out the current user and redirects to the login page.
function doLogout() {
  const f = document.getElementById("logoutForm");
  if (f) { f.submit(); return; }          // server logout: clears the auth cookie, then redirects to /Account/Login
  logout(); location.href = "/Account/Login";
}

/* ---------- guards ---------- */

// Returns the current HTML page filename in lowercase.
// Known MVC routes (Controller/Action). Used to return the page in its canonical casing.
const PAGE_ROUTES = ["/Home/Index", "/Home/Support", "/Products/Catalog", "/Products/Details", "/Products/Compare", "/Cart/Index", "/Cart/Checkout", "/Account/Login", "/Account/Register", "/Account/ForgotPassword", "/Account/Index", "/Account/Wishlist", "/Admin/Index"];

// Returns the current MVC route as "/Controller/Action" (e.g. "/Products/Catalog").
// "/" is treated as "/Home/Index", and "/Cart" as "/Cart/Index".
function currentPageName() {
  const parts = location.pathname.split("/").filter(Boolean);
  const key = "/" + (parts[0] || "Home").toLowerCase() + "/" + (parts[1] || "Index").toLowerCase();
  return PAGE_ROUTES.find(function (r) { return r.toLowerCase() === key; }) || key;
}

// Returns the current page URL including its query string and hash.
function currentPageUrl() { return currentPageName() + location.search + location.hash; }

// Checks whether the current page is an authentication page.
function isAuthPage() {
  return ["/Account/Login", "/Account/Register", "/Account/ForgotPassword"].indexOf(currentPageName()) !== -1;
}

// Allows access to logged-in users or redirects guests to the login page.
function requireLogin() {
  if (currentUser()) return true;
  location.href = "/Account/Login?next=" + encodeURIComponent(currentPageUrl());
  return false;
}

// Allows access only to administrators.
function requireAdmin() {
  const u = currentUser();
  if (u && u.role === "admin") return true;
  location.href = "/Account/Login?next=/Admin/Index";
  return false;
}

// Validates the next redirect URL to allow only internal MVC routes (/Controller/Action).
function safeNext(fallback) {
  const n = new URLSearchParams(location.search).get("next");
  return n && /^\/[A-Za-z0-9_\-]+\/[A-Za-z0-9_\-]+([?#].*)?$/.test(n) ? n : fallback;
}

// Determines whether a navigation link belongs to the current page or category.
function navActive(href) {
  const page = currentPageName();
  const cat = new URLSearchParams(location.search).get("cat") || "";
  if (href === "/Home/Index") return page === "/Home/Index" || page === "";
  if (href.indexOf("/Products/Catalog?cat=") === 0) {
    return page === "/Products/Catalog" && cat === href.split("cat=")[1];
  }
  if (href === "/Products/Catalog") return page === "/Products/Catalog" && !cat && !location.search;
  return page === href.split("?")[0].split("#")[0];
}

// Generates a navigation link and marks it as active when appropriate.
function navLink(href, label, extraClass) {
  const active = navActive(href);
  return (
    '<a href="' + href + '" class="nav-link' + (extraClass ? " " + extraClass : "") + (active ? " active" : "") + '"' +
    (active ? ' aria-current="page"' : "") + ">" + label + "</a>"
  );
}

/* ---------- navbar ---------- */

// Returns the SVG icon markup for the requested navigation item.
function navIcon(name) {
  const paths = {account:'<circle cx="12" cy="8" r="3"/><path d="M5 21v-2a7 7 0 0 1 14 0v2"/>',compare:'<path d="M4 7h15l-4-4m5 14H5l4 4M19 7l-4 4M5 17l4-4"/>',wish:'<path d="M20.8 8.6c0 4.1-8.8 10-8.8 10s-8.8-5.9-8.8-10a4.7 4.7 0 0 1 8.8-2.2 4.7 4.7 0 0 1 8.8 2.2Z"/>',cart:'<path d="M2 3h3l2.5 12h11l3-9H6"/><circle cx="9" cy="20" r="1"/><circle cx="18" cy="20" r="1"/>'};
  return '<svg class="nav-icon" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + paths[name] + '</svg>';
}

// Generates the Compare navigation link with the current comparison count.
function compareNavBtn() {
  const n = getCompare().length;
  return (
    '<a href="/Products/Compare" class="nav-link compare-nav-btn' + (n ? " has-items" : "") + '"' +
      (currentPageName() === "/Products/Compare" ? ' aria-current="page"' : "") + ">" +
      (currentPageName() === "/Home/Index" ? navIcon("compare") : "") + 'Compare <span class="badge rounded-pill compare-count">' + n + "</span>" +
    "</a>"
  );
}

// Generates the Cart navigation link with the current cart item count.
function cartNavLink() {
  if (currentPageName() === "/Home/Index") return '<a href="/Cart/Index" class="nav-link">' + navIcon("cart") + 'Cart <span class="badge rounded-pill cart-count">' + cartCount() + '</span></a>';
  return '<a href="/Cart/Index" class="nav-link' + (currentPageName() === "/Cart/Index" ? " active" : "") + '">Cart (<span class="cart-count">' + cartCount() + "</span>)</a>";
}

// Builds and initializes the complete responsive navigation bar.
function renderNavbar(targetId) {
  const user = currentUser();
  let right = "";
  if (!user) {
    right =
      compareNavBtn() + cartNavLink() +
      navLink("/Account/Login", "Sign In") +
      navLink("/Account/Register", "Create Account", "nav-cta");
  } else if (user.role === "admin") {
    right =
      compareNavBtn() +
      navLink("/Admin/Index", "Admin Panel") +
      '<span class="badge rounded-pill text-bg-primary admin-pill">ADMIN</span>' +
      '<a href="#" class="nav-link" onclick="doLogout(); return false;">Sign Out</a>';
  } else {
    right =
      compareNavBtn() +
      '<a href="/Account/Wishlist" class="nav-link' + (currentPageName() === "/Account/Wishlist" ? " active" : "") + '">Wishlist (<span class="wish-count">' + getWishlist().length + "</span>)</a>" +
      cartNavLink() +
      '<div class="dropdown">' +
        '<a class="nav-link dropdown-toggle user-menu-toggle d-flex align-items-center gap-2" href="#" data-bs-toggle="dropdown" aria-expanded="false">' +
          userAvatarHtml(user) + '<span class="user-first-name">' + esc(user.name.split(" ")[0]) + "</span>" +
        "</a>" +
        '<ul class="dropdown-menu dropdown-menu-end">' +
          '<li><a class="dropdown-item" href="/Account/Index">Dashboard</a></li>' +
          '<li><a class="dropdown-item" href="/Account/Index#orders">My Orders</a></li>' +
          '<li><a class="dropdown-item" href="/Account/Wishlist">Wishlist</a></li>' +
          '<li><a class="dropdown-item" href="/Products/Compare">Compare</a></li>' +
          '<li><hr class="dropdown-divider"></li>' +
          '<li><button class="dropdown-item" type="button" onclick="doLogout()">Sign Out</button></li>' +
        "</ul>" +
      "</div>";
  }

  const dealsOn = new URLSearchParams(location.search).get("deals") === "1";
  const catLinks =
    navLink("/Home/Index", "Home") +
    navLink("/Products/Catalog", "All") +
    CATEGORIES.map(function (c) {
      return navLink("/Products/Catalog?cat=" + c.name, c.name);
    }).join("") +
    '<a href="/Products/Catalog?deals=1" class="nav-link' + (dealsOn ? " active" : "") + '">Deals</a>';

  const searchForm = '<form id="searchForm" class="search-box" role="search">' +
          '<label class="visually-hidden" for="searchInput">Search products</label>' +
          '<input id="searchInput" type="search" class="form-control" placeholder="Search products..." autocomplete="off" role="combobox" aria-expanded="false" aria-autocomplete="list" aria-controls="searchSuggestions">' +
          '<ul id="searchSuggestions" class="suggestions" role="listbox"></ul>' +
        "</form>";
  const themeButton = '<button id="themeBtn" class="theme-btn" type="button" aria-label="Toggle theme">🌙</button>';
  const menuToggle = '<button id="navToggle" class="nav-toggle" type="button" aria-label="Open menu" aria-controls="txNavMenu" aria-expanded="false">' +
          '<span></span><span></span><span></span>' +
        "</button>";
  const brand = '<a class="brand" href="/Home/Index">Tech<span>Xpress</span></a>';
  const skip = '<a class="skip-link" href="#main">Skip to content</a>';

  if (currentPageName() === "/Home/Index") {
    
document.getElementById(targetId).innerHTML =
skip +
'<nav class="tx-navbar" aria-label="Main">' +
  '<div class="container tx-nav-row">' +
    brand +
    '<div id="txNavMenu" class="tx-nav-menu">' +
      '<div class="tx-cats-scroll">' + catLinks + '</div>' +
      '<div class="nav-actions">' + right + '</div>' +
    '</div>' +
    searchForm +
    themeButton +
    menuToggle +
  '</div>' +
'</nav>';
} else {
    document.getElementById(targetId).innerHTML = skip + '<nav class="tx-navbar" aria-label="Main"><div class="container tx-nav-row">' + brand +
      '<div id="txNavMenu" class="tx-nav-menu"><div class="tx-cats-scroll">' + catLinks + '</div><div class="nav-actions">' + right + '</div></div>' +
      searchForm + themeButton + menuToggle + '</div></nav>';
  }

  document.getElementById("themeBtn").addEventListener("click", toggleTheme);
  applyTheme();
  setupSearch();
  setupMobileNav();
  syncNavOffset();
}

// Closes the mobile navigation menu and resets its accessibility attributes.
function closeMobileNav() {
  const btn = document.getElementById("navToggle");
  const menu = document.getElementById("txNavMenu");
  if (!btn || !menu) return;
  menu.classList.remove("is-open");
  btn.setAttribute("aria-expanded", "false");
  btn.setAttribute("aria-label", "Open menu");
  document.body.classList.remove("nav-open");
}

// Sets up mobile navigation interactions, link closing, and Escape key handling.
function setupMobileNav() {
  const btn = document.getElementById("navToggle");
  const menu = document.getElementById("txNavMenu");
  if (!btn || !menu) return;
  btn.addEventListener("click", function () {
    const open = !menu.classList.contains("is-open");
    menu.classList.toggle("is-open", open);
    btn.setAttribute("aria-expanded", open ? "true" : "false");
    btn.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    document.body.classList.toggle("nav-open", open);
  });
  menu.querySelectorAll("a").forEach(function (link) {
    link.addEventListener("click", function () {
      if (!link.matches("[data-bs-toggle=dropdown]") && window.matchMedia("(max-width: 1199.98px)").matches) closeMobileNav();
    });
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") closeMobileNav();
  });
}

// Updates the page offset according to the current navbar height.
function syncNavOffset() {
  const nav = document.getElementById("navbar");
  document.body.classList.toggle("has-fixed-nav", !!nav);
  if (!nav) return;
  document.documentElement.style.setProperty("--nav-h", nav.offsetHeight + "px");
}

// Returns the appropriate parent page link for the current page.
function parentPageHref() {
  const page = currentPageName();
  const params = new URLSearchParams(location.search);
  if (page === "/Products/Details") {
    const p = getProduct(params.get("id"));
    return p ? "/Products/Catalog?cat=" + encodeURIComponent(p.cat) : "/Products/Catalog";
  }
  if (page === "/Cart/Checkout") return "/Cart/Index";
  if (page === "/Cart/Index" || page === "/Account/Wishlist" || page === "/Products/Compare") return "/Products/Catalog";
  if (page === "/Products/Catalog") return "/Home/Index";
  if (page === "/Account/Index") {
    const hash = (location.hash || "").slice(1);
    if (hash && hash !== "dashboard") return "/Account/Index";
    return "/Home/Index";
  }
  if (page === "/Account/Register" || page === "/Account/ForgotPassword") return "/Account/Login";
  return "/Home/Index";
}

// Generates the default breadcrumb items based on the current page and URL.
function defaultCrumbs() {
  const page = currentPageName();
  const params = new URLSearchParams(location.search);
  const cat = params.get("cat") || "";
  const q = params.get("q") || "";
  const crumbs = [{ label: "Home", href: "/Home/Index" }];
  if (page === "/Products/Catalog") {
    crumbs.push({ label: "Catalog", href: "/Products/Catalog" });
    if (params.get("deals") === "1") crumbs.push({ label: "Deals" });
    else if (q) crumbs.push({ label: 'Search: "' + q + '"' });
    else if (cat) crumbs.push({ label: cat });
  } else if (page === "/Products/Details") {
    crumbs.push({ label: "Catalog", href: "/Products/Catalog" });
  } else if (page === "/Cart/Index") {
    crumbs.push({ label: "Cart" });
  } else if (page === "/Cart/Checkout") {
    crumbs.push({ label: "Cart", href: "/Cart/Index" });
    crumbs.push({ label: "Checkout" });
  } else if (page === "/Account/Wishlist") {
    crumbs.push({ label: "Wishlist" });
  } else if (page === "/Products/Compare") {
    crumbs.push({ label: "Compare" });
  } else if (page === "/Account/Index") {
    crumbs.push({ label: "Account", href: "/Account/Index" });
    const names = { dashboard: "Dashboard", profile: "Profile", orders: "Orders", addresses: "Addresses", password: "Password" };
    const hash = (location.hash || "#dashboard").slice(1);
    if (names[hash] && hash !== "dashboard") crumbs.push({ label: names[hash] });
  } else if (page === "/Home/Support") {
    crumbs.push({ label: "Support", href: "/Home/Support" });
    const id = (location.hash || "").slice(1);
    if (id === "shipping") crumbs.push({ label: "Shipping" });
    else if (id === "returns") crumbs.push({ label: "Returns" });
    else if (id === "contact") crumbs.push({ label: "Contact" });
  } else if (page === "/Account/Login") {
    crumbs.push({ label: "Sign In" });
  } else if (page === "/Account/Register") {
    crumbs.push({ label: "Sign In", href: "/Account/Login" });
    crumbs.push({ label: "Create Account" });
  } else if (page === "/Account/ForgotPassword") {
    crumbs.push({ label: "Sign In", href: "/Account/Login" });
    crumbs.push({ label: "Forgot password" });
  }
  return crumbs;
}

// Renders the breadcrumb navigation and handles the Back link behavior.
function renderPageTrail(extraCrumbs) {
  const page = currentPageName();
  let host = document.getElementById("pageTrail");
  if (page === "/Home/Index" || page === "" || page === "/Admin/Index") {
    if (host) host.remove();
    return;
  }
  if (!host) {
    host = document.createElement("div");
    host.id = "pageTrail";
    const main = document.getElementById("main");
    if (main) main.insertBefore(host, main.firstChild);
    else return;
  }
  const crumbs = defaultCrumbs().concat(extraCrumbs || []);
  const crumbHtml = crumbs.map(function (c, i) {
    const last = i === crumbs.length - 1;
    if (last || !c.href) return '<span class="crumb-current">' + esc(c.label) + "</span>";
    return '<a href="' + c.href + '">' + esc(c.label) + "</a>";
  }).join('<span class="crumb-sep">/</span>');
  host.innerHTML =
    '<div class="page-trail">' +
      '<a class="back-link" id="backLink" href="' + parentPageHref() + '">← Back</a>' +
      '<nav class="crumbs" aria-label="Breadcrumb">' + crumbHtml + "</nav>" +
    "</div>";
  document.getElementById("backLink").addEventListener("click", function (e) {
    if (history.length < 2 || !document.referrer) return;
    try {
      const ref = new URL(document.referrer);
      if (ref.origin === location.origin && ref.href !== location.href) {
        e.preventDefault();
        history.back();
      }
    } catch (err) {}
  });
}

// Configures product search suggestions, keyboard navigation, and search submission.
function setupSearch() {
  const form = document.getElementById("searchForm");
  const input = document.getElementById("searchInput");
  const list = document.getElementById("searchSuggestions");
  if (!form || !input || !list) return;
  let activeIndex = -1;
  let items = [];

  function hide() { list.style.display = "none"; activeIndex = -1; input.setAttribute("aria-expanded", "false"); input.removeAttribute("aria-activedescendant"); }
  function paint() {
    list.querySelectorAll("li").forEach(function (li, i) {
      li.classList.toggle("is-active", i === activeIndex); li.setAttribute("aria-selected", String(i === activeIndex));
    });
    if (activeIndex >= 0) input.setAttribute("aria-activedescendant", "sug-" + activeIndex);
  }

  let suggestTimer = null;
  let suggestRequest = 0;
  input.addEventListener("input", function () {
    const text = input.value.trim();
    activeIndex = -1;
    clearTimeout(suggestTimer);
    suggestRequest++;                       // invalidates any request still in flight
    if (text === "") { hide(); return; }
    suggestTimer = setTimeout(async function () {
      const mine = ++suggestRequest;
      let data;
      try { data = await Api.getProducts({ search: text, pageSize: 5 }); }
      catch (e) { if (mine === suggestRequest) hide(); return; }
      if (mine !== suggestRequest || input.value.trim() !== text) return;   // user kept typing
      items = data.items.map(toUiProduct);
      list.innerHTML = items.map(function (p, i) {
        return '<li role="option" data-id="' + p.id + '" id="sug-' + i + '"><span>' + esc(p.name) + '</span><small class="text-muted">' + esc(p.cat) + "</small></li>";
      }).join("");
      list.style.display = items.length ? "block" : "none"; input.setAttribute("aria-expanded", String(!!items.length)); input.removeAttribute("aria-activedescendant");
    }, 250);
  });
  list.addEventListener("mousedown", function (e) {
    const li = e.target.closest("li");
    if (li) location.href = "/Products/Details?id=" + li.dataset.id;
  });
  input.addEventListener("keydown", function (e) {
    if (list.style.display !== "block" || !items.length) return;
    if (e.key === "ArrowDown") { e.preventDefault(); activeIndex = (activeIndex + 1) % items.length; paint(); }
    else if (e.key === "ArrowUp") { e.preventDefault(); activeIndex = (activeIndex - 1 + items.length) % items.length; paint(); }
    else if (e.key === "Enter" && activeIndex >= 0) {
      e.preventDefault();
      location.href = "/Products/Details?id=" + items[activeIndex].id;
    } else if (e.key === "Escape") hide();
  });
  input.addEventListener("blur", function () { setTimeout(hide, 150); });
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    const q = input.value.trim();
    if (q) location.href = "/Products/Catalog?q=" + encodeURIComponent(q);
  });
}

// Updates cart, wishlist, and compare counters without rebuilding the navbar.
function refreshCounts() {
  const compareList = getCompare();
  const compareN = compareList.length;
  document.querySelectorAll(".cart-count").forEach(function (el) { el.textContent = cartCount(); });
  document.querySelectorAll(".wish-count").forEach(function (el) { el.textContent = getWishlist().length; });
  document.querySelectorAll(".compare-count").forEach(function (el) { el.textContent = compareN; });
  document.querySelectorAll(".compare-nav-btn").forEach(function (el) { el.classList.toggle("has-items", compareN > 0); });
  document.querySelectorAll(".compare-btn").forEach(function (el) {
    el.classList.toggle("active", compareList.indexOf(Number(el.dataset.id)) !== -1);
    el.setAttribute("aria-pressed", String(compareList.includes(Number(el.dataset.id))));
  });
}

// Generates the user's avatar using their profile photo or first name initial.
function userAvatarHtml(user, extraClass) {
  const cls = "user-avatar" + (extraClass ? " " + extraClass : "");
  if (user && user.photo) {
    return '<span class="' + cls + ' has-photo" style="background-image:url(\'' + String(user.photo).replace(/'/g, "") + '\')"></span>';
  }
  const letter = user && user.name ? esc(user.name.charAt(0).toUpperCase()) : "";
  return '<span class="' + cls + '">' + letter + "</span>";
}

/* ---------- footer ---------- */

// Generates the shared website footer with shopping, support, and account links.
function renderFooter(targetId) {
  document.getElementById(targetId).innerHTML =
    '<footer class="footer-tx"><div class="container">' +
      '<div class="row g-4">' +
        '<div class="col-12 col-sm-12 col-lg-4 footer-brand">' +
          '<h2 class="h5 text-white mb-2">Tech<span style="color:#4f8cff">Xpress</span></h2>' +
          "<p class=\"mb-0\">Premium electronics, delivered.</p>" +
        "</div>" +
        '<div class="col-6 col-sm-4 col-lg-2"><h3 class="h6">Shop</h3>' +
          '<a href="/Products/Catalog">All products</a>' +
          '<a href="/Products/Catalog?cat=Laptops">Laptops</a>' +
          '<a href="/Products/Catalog?cat=Phones">Phones</a>' +
          '<a href="/Products/Catalog?cat=Audio">Audio</a>' +
          '<a href="/Products/Catalog?cat=Wearables">Wearables</a>' +
          '<a href="/Products/Catalog?cat=Cameras">Cameras</a>' +
        "</div>" +
        '<div class="col-6 col-sm-4 col-lg-2"><h3 class="h6">Support</h3>' +
          '<a href="/Home/Support#shipping">Shipping</a>' +
          '<a href="/Home/Support#returns">Returns</a>' +
          '<a href="/Home/Support#contact">Contact</a>' +
        "</div>" +
        '<div class="col-6 col-sm-4 col-lg-2"><h3 class="h6">Account</h3>' +
          '<a href="/Account/Index#orders">Orders</a>' +
          '<a href="/Account/Wishlist">Wishlist</a>' +
          '<a href="/Products/Compare">Compare</a>' +
          '<a href="/Account/Login">Sign in</a>' +
        "</div>" +
      "</div>" +
      '<hr class="footer-hr">' +
      '<div class="footer-copy"><small>© 2026 TechXpress</small></div>' +
    "</div></footer>";
}

/* ---------- toast ---------- */

// Displays a temporary notification message using the selected Bootstrap alert type.
function showToast(message, type) {
  type = type || "success";
  let box = document.getElementById("toastBox");
  if (!box) {
    box = document.createElement("div");
    box.id = "toastBox";
    box.className = "toast-stack";
    box.setAttribute("aria-live", "polite");
    box.setAttribute("aria-atomic", "true");
    document.body.appendChild(box);
  }
  const t = document.createElement("div");
  t.className = "alert alert-" + type + " shadow-sm mb-2 py-2 px-3";
  t.textContent = message;
  box.appendChild(t);
  setTimeout(function () { t.remove(); }, 2500);
}

/* ---------- product card ---------- */

// Returns the appropriate stock status badge for a product.
function stockBadge(p) {
  const s = stockStatus(p);
  if (s === "out") return '<span class="badge text-bg-danger">Out of stock</span>';
  if (s === "low") return '<span class="badge text-bg-warning">Only ' + p.stock + " left</span>";
  return '<span class="badge text-bg-success">In stock</span>';
}

function productImagePath(p) {
  return p.imageUrl && /^https:\/\//.test(p.imageUrl) ? p.imageUrl : null;
}

// Generates the product image or an unavailable-image placeholder.
function productArt(p, cls = "device-art") {
  const cat = CATEGORIES.find(c => c.name === p.cat);
  const src = p.id == null && cat ? '/assets/' + cat.name.toLowerCase() + '.svg' : productImagePath(p);
  if (!src) return '<span class="product-image-placeholder">Image unavailable</span>';
  const alt = p.name ? p.name + (p.imageUrl ? '' : ' — illustrative product image') : '';
  return '<img class="' + cls + '" src="' + esc(src) + '" alt="' + esc(alt) + '" loading="lazy" width="320" height="220">';
}

// Replaces failed product images with a clear placeholder.
document.addEventListener("error", function (e) {
  if (e.target.matches && e.target.matches("img.device-art")) {
    const fallback = document.createElement("span");
    fallback.className = "product-image-placeholder";
    fallback.textContent = "Image unavailable";
    e.target.replaceWith(fallback);
  }
}, true);

// Builds the complete product card, including price, stock, wishlist, and comparison controls.
function productCard(p) {
  const badge = p.badge ? '<span class="badge text-bg-dark position-absolute top-0 start-0 m-2">' + esc(p.badge) + "</span>" : "";
  const oldPrice = p.old ? ' <small class="text-muted text-decoration-line-through">' + money(p.old) + "</small>" : "";
  const wished = inWishlist(p.id);
  const compared = getCompare().includes(p.id);
  const alertSaved = DB.read("tx_stock_alerts", []).includes(p.id);
  const buy = p.stock <= 0
    ? '<button class="btn btn-outline-secondary btn-sm flex-fill notify-btn" type="button" data-id="' + p.id + '"' + (alertSaved ? " disabled" : "") + ' >' + (alertSaved ? "Alert saved" : "Save alert") + '</button>'
    : '<button class="btn btn-primary btn-sm flex-fill add-btn" type="button" data-id="' + p.id + '">Add to Cart</button>';

  return (
    '<article class="tx-card product-card h-100">' +
      '<div class="product-card-media position-relative">' +
        '<a href="/Products/Details?id=' + p.id + '" class="text-decoration-none text-reset">' +
          '<div class="product-img" aria-hidden="true">' + badge + productArt(p) + "</div>" +
        "</a>" +
        '<button class="wish-btn" type="button" data-id="' + p.id + '" aria-label="' + (wished ? "Remove from wishlist" : "Add to wishlist") + '">' + (wished ? "♥" : "♡") + "</button>" +
      "</div>" +
      '<div class="product-card-body">' +
        '<small class="text-muted">' + esc(p.brand) + "</small>" +
        '<div class="product-name"><a href="/Products/Details?id=' + p.id + '" class="text-reset text-decoration-none">' + esc(p.name) + "</a></div>" +
        '<div class="d-flex justify-content-between align-items-center my-2 flex-wrap gap-1"><span><strong>' + money(p.price) + "</strong>" + oldPrice + "</span>" + stockBadge(p) + "</div>" +
        '<div class="d-flex gap-2 product-card-actions">' + buy +
          '<a class="btn btn-outline-primary btn-sm" href="/Products/Details?id=' + p.id + '">Details</a>' +
          '<button class="btn btn-outline-secondary btn-sm compare-btn ' + (compared ? "active" : "") + '" type="button" data-id="' + p.id + '" title="Compare" aria-label="Compare" aria-pressed="' + compared + '">⇄</button>' +
        "</div>" +
      "</div>" +
    "</article>"
  );
}

// Renders a list of product cards inside the specified container.
function renderProducts(list, targetId, colClass) {
  colClass = colClass || "col-6 col-md-3";
  const el = document.getElementById(targetId);
  if (!el) return;
  el.innerHTML = list.map(function (p) {
    return '<div class="' + colClass + '">' + productCard(p) + "</div>";
  }).join("");
}

/* buttons that exist inside any product card */

// Handles product card actions such as adding to cart, wishlist, comparison, and password visibility.
document.addEventListener("click", function (e) {
  const add = e.target.closest(".add-btn");
  if (add) {
    if (addToCart(Number(add.dataset.id), 1)) { showToast("✓ Added to cart"); refreshCounts(); }
    else showToast("Stock limit reached or product unavailable", "warning");
    return;
  }
  const notify = e.target.closest(".notify-btn");
  if (notify) {
    const id = Number(notify.dataset.id), alerts = DB.read("tx_stock_alerts", []);
    if (!alerts.includes(id)) DB.write("tx_stock_alerts", alerts.concat(id));
    notify.textContent = "Alert saved"; notify.disabled = true;
    showToast("Saved on this device. Email alerts are not connected.", "info"); return;
  }

  const wish = e.target.closest(".wish-btn");
  if (wish) {
    if (!currentUser()) { showToast("Please sign in to use your wishlist", "info"); setTimeout(requireLogin, 900); return; }
    const on = toggleWishlist(wish.dataset.id);
    wish.textContent = on ? "♥" : "♡";
    wish.setAttribute("aria-label", on ? "Remove from wishlist" : "Add to wishlist");
    refreshCounts();
    showToast(on ? "Added to wishlist" : "Removed from wishlist", "info");
    if (typeof onWishlistChange === "function") onWishlistChange();
    return;
  }

  const cmp = e.target.closest(".compare-btn");
  if (cmp) {
    const r = toggleCompare(cmp.dataset.id);
    if (r.full) { showToast("You can compare up to 3 products", "warning"); return; }
    refreshCounts();
    showToast(r.on ? "Added to compare" : "Removed from compare", "info");
  }

  const toggle = e.target.closest("[data-toggle-password]");
  if (toggle) {
    const input = document.getElementById(toggle.getAttribute("data-toggle-password"));
    if (!input) return;
  
    input.type = input.type === "password" ? "text" : "password";
  
    toggle.setAttribute(
      "aria-label",
      input.type === "password" ? "Show password" : "Hide password"
    );
  }
});

/* ---------- order helpers (used by account + admin + checkout) ---------- */

// Returns a Bootstrap badge representing the current order status.
function statusBadge(status) {
  const colors = { Processing: "primary", Shipped: "warning", Delivered: "success", Cancelled: "danger" };
  return '<span class="badge text-bg-' + (colors[status] || "secondary") + '">' + esc(status) + "</span>";
}

// Generates the order progress timeline based on its current status.
function timelineHtml(status) {
  if (status === "Cancelled") return '<div class="alert alert-danger py-2">This order was cancelled</div>';
  const steps = ["Processing", "Shipped", "Delivered"];
  const idx = steps.indexOf(status);
  return '<div class="d-flex text-center my-3">' + steps.map(function (s, i) {
    return '<div class="flex-fill"><span class="badge rounded-pill text-bg-' + (i <= idx ? "primary" : "secondary") + '">' + (i + 1) + "</span><br><small>" + s + "</small></div>";
  }).join("") + "</div>";
}

// Generates the detailed HTML summary of an order, including items and totals.
function orderDetailsHtml(o) {
  const rows = o.items.map(function (i) {
    return "<tr><td>" + esc(i.icon) + " " + esc(i.name) + "</td><td>x" + i.qty + '</td><td class="text-end">' + money(i.price * i.qty) + "</td></tr>";
  }).join("");
  const a = o.address || {};
  return (
    '<div class="d-flex justify-content-between"><strong>#' + esc(o.id) + "</strong>" + statusBadge(o.status) + "</div>" +
    '<small class="text-muted">' + fmtDate(o.date) + " · " + (o.payment === "cash" ? "Cash on delivery" : "Card") + " · " + (o.delivery === "express" ? "Express" : "Standard") + " delivery</small>" +
    timelineHtml(o.status) +
    '<table class="table table-sm"><tbody>' + rows + "</tbody></table>" +
    '<div class="d-flex justify-content-between"><span>Subtotal</span><span>' + money(o.subtotal) + "</span></div>" +
    (o.discount ? '<div class="d-flex justify-content-between text-success"><span>Discount</span><span>-' + money(o.discount) + "</span></div>" : "") +
    '<div class="d-flex justify-content-between"><span>Shipping</span><span>' + money(o.shipping) + "</span></div>" +
    '<div class="d-flex justify-content-between"><span>Tax</span><span>' + money(o.tax) + "</span></div>" +
    '<div class="d-flex justify-content-between fw-bold fs-5 mt-1"><span>Total</span><span>' + money(o.total) + "</span></div>" +
    '<hr><small class="text-muted">Ship to: ' + esc(a.name) + ", " + esc(a.street) + ", " + esc(a.city) + " · " + esc(a.phone) + "</small>"
  );
}

// Toggles the invalid styling of a form input and returns its validation state.
function setInvalid(input, bad) { input.classList.toggle("is-invalid", bad); return bad; }

// Checks whether a string matches the basic email address format.
function isEmail(v) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v); }

// Creates and initializes the Back to Top button with reduced-motion support.
function setupBackToTop() {
  let btn = document.getElementById("backToTop");
  if (!btn) {
    btn = document.createElement("button");
    btn.id = "backToTop";
    btn.className = "back-to-top";
    btn.type = "button";
    btn.setAttribute("aria-label", "Back to top");
    btn.textContent = "↑";
    document.body.appendChild(btn);
  }
  function sync() { btn.classList.toggle("is-visible", window.scrollY > 400); }
  window.addEventListener("scroll", sync, { passive: true });
  btn.addEventListener("click", function () {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
  });
  sync();
}

/* ---------- start of every page ---------- */

// Initializes the database, shared layout components, navigation, breadcrumbs, and page utilities.
function initPage() {
  initDB();
  applyTheme();
  if (document.getElementById("navbar")) renderNavbar("navbar");
  if (document.getElementById("footer")) renderFooter("footer");
  syncNavOffset();
  window.addEventListener("resize", function () {
    if (window.matchMedia("(min-width: 1200px)").matches) closeMobileNav();
    syncNavOffset();
  });
  renderPageTrail();
  window.addEventListener("hashchange", function () {
    if (currentPageName() === "/Home/Support") renderPageTrail();
  });
  refreshCounts();
  setupBackToTop();
}

// Renders a simplified navigation bar containing only the website brand.
function renderSimpleNavbar(targetId) {
  const target = document.getElementById(targetId);
  if (!target) return;

  const skip = '<a class="skip-link" href="#main">Skip to content</a>';
  const brand = '<a class="brand" href="/Home/Index">Tech<span>Xpress</span></a>';

  target.innerHTML =
    skip +
    '<nav class="tx-navbar simple-navbar" aria-label="Main">' +
      '<div class="container-fluid simple-nav-row">' +
        brand +
      '</div>' +
    '</nav>';

  syncNavOffset();
}
