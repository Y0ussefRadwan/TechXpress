initPage();

const productId = Number(new URLSearchParams(location.search).get("id"));
const product = getProduct(productId);

if (!product) {
  document.getElementById("detailsBox").innerHTML = '<div class="tx-card text-center"><h4>Product not found</h4><a href="catalog.html" class="btn btn-primary mt-2">Back to catalog</a></div>';
} else {
  document.title = product.name + " - TechXpress";
  const crumb = document.getElementById("crumbCat");
  crumb.textContent = product.cat;
  crumb.href = "catalog.html?cat=" + product.cat;
  document.getElementById("crumbName").textContent = product.name;
  document.getElementById("productName").textContent = product.name;
  document.getElementById("productBrand").textContent = product.brand;
  document.getElementById("productPrice").textContent = money(product.price);
  document.getElementById("oldPrice").textContent = product.old ? money(product.old) : "";
  document.getElementById("productDesc").textContent = product.desc || "";
  document.getElementById("mainImg").textContent = product.icon;
  const dBadge = document.getElementById("discountBadge");
  dBadge.textContent = product.badge;
  dBadge.classList.toggle("d-none", !product.badge);

  // thumbnails
  document.getElementById("thumbs").innerHTML = [1, 2, 3, 4].map(function (i) {
    return '<div class="tx-card thumb fs-2 text-center" style="width:70px;cursor:pointer;' + (i === 1 ? "border-color:#1f6bff" : "") + '">' + product.icon + '</div>';
  }).join("");
  document.getElementById("thumbs").addEventListener("click", function (e) {
    const t = e.target.closest(".thumb");
    if (!t) return;
    document.querySelectorAll(".thumb").forEach(function (x) { x.style.borderColor = ""; });
    t.style.borderColor = "#1f6bff";
  });

  // stock
  const sBadge = document.getElementById("stockBadge");
  const st = stockStatus(product);
  sBadge.className = "badge text-bg-" + (st === "out" ? "danger" : st === "low" ? "warning" : "success");
  sBadge.textContent = st === "out" ? "Out of stock" : st === "low" ? "Only " + product.stock + " left" : "In stock · ships in 24h";
  if (st === "out") {
    document.getElementById("addToCartBtn").disabled = true;
    document.getElementById("buyNowBtn").disabled = true;
  }

  // specs
  document.getElementById("specsBody").innerHTML = Object.keys(product.specs || {}).map(function (k) {
    return '<tr><td class="text-muted">' + esc(k) + '</td><td><strong>' + esc(product.specs[k]) + '</strong></td></tr>';
  }).join("") || '<tr><td class="text-muted">No specifications yet</td></tr>';

  // quantity
  let qty = 1;
  document.getElementById("qtyPlus").addEventListener("click", function () {
    if (qty < product.stock) qty++;
    document.getElementById("qtyInput").value = qty;
  });
  document.getElementById("qtyMinus").addEventListener("click", function () {
    if (qty > 1) qty--;
    document.getElementById("qtyInput").value = qty;
  });

  document.getElementById("addToCartBtn").addEventListener("click", function () {
    addToCart(product.id, qty);
    refreshCounts();
    showToast("✓ Added " + qty + " to cart");
  });
  document.getElementById("buyNowBtn").addEventListener("click", function () {
    addToCart(product.id, qty);
    location.href = "checkout.html";
  });

  // wishlist
  const wishBtn = document.getElementById("wishBtn");
  wishBtn.textContent = inWishlist(product.id) ? "♥" : "♡";
  wishBtn.addEventListener("click", function () {
    if (!currentUser()) { showToast("Please sign in to use your wishlist", "info"); setTimeout(requireLogin, 900); return; }
    const on = toggleWishlist(product.id);
    wishBtn.textContent = on ? "♥" : "♡";
    refreshCounts();
    showToast(on ? "Added to wishlist" : "Removed from wishlist", "info");
  });

  // compare
  const cmpLink = document.getElementById("compareLink");
  function updateCompareLink() {
    cmpLink.textContent = getCompare().includes(product.id) ? "✓ In compare (open compare page)" : "+ Add to compare";
  }
  updateCompareLink();
  cmpLink.addEventListener("click", function (e) {
    e.preventDefault();
    if (getCompare().includes(product.id)) { location.href = "compare.html"; return; }
    const r = toggleCompare(product.id);
    if (r.full) showToast("You can compare up to 3 products", "warning");
    else showToast("Added to compare", "info");
    updateCompareLink();
  });

  // related products: same category first
  const others = getProducts().filter(function (p) { return p.id !== product.id; });
  const same = others.filter(function (p) { return p.cat === product.cat; });
  const related = same.concat(others.filter(function (p) { return p.cat !== product.cat; })).slice(0, 4);
  renderProducts(related, "related");
}