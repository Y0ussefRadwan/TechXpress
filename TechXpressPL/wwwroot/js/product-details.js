
/* =====================================================================
   product-details.js
   Product details page (data comes from /api/products/{id})
   ===================================================================== */

initPage();

const productId = Number(new URLSearchParams(location.search).get("id"));
const detailsBox = document.getElementById("detailsBox");

function showMessage(title, text) {
  detailsBox.innerHTML =
    '<div class="tx-card text-center"><h4>' + esc(title) + '</h4>' +
    (text ? '<p class="text-muted">' + esc(text) + '</p>' : '') +
    '<a href="/Products/Catalog" class="btn btn-primary mt-2">Back to catalog</a></div>';
}

(async function load() {
  if (!Number.isInteger(productId) || productId < 1) { showMessage("Product not found"); return; }

  let dto;
  try {
    dto = await Api.getProduct(productId);
  } catch (e) {
    if (e.status === 404) showMessage("Product not found");
    else showMessage("Something went wrong", "We could not load this product. Please try again.");
    return;
  }

  const product = toUiProduct(dto);
  cacheProducts([product]);   // temporary bridge so cart / wishlist / compare can find it
  renderProduct(product);
  loadRelated(product);
})();

function renderProduct(product) {
  document.title = product.name + " - TechXpress";

  renderPageTrail([
    { label: product.cat, href: "/Products/Catalog?cat=" + encodeURIComponent(product.cat) },
    { label: product.name }
  ]);

  const backLink = document.getElementById("backLink");   // built by initPage() before the product was known
  if (backLink) backLink.href = "/Products/Catalog?cat=" + encodeURIComponent(product.cat);

  document.getElementById("productName").textContent = product.name;
  document.getElementById("productBrand").textContent = product.brand;
  document.getElementById("productPrice").textContent = money(product.price);
  document.getElementById("oldPrice").textContent = product.old ? money(product.old) : "";
  document.getElementById("productDesc").textContent = product.desc || "";

  // Main product image
  document.getElementById("mainImg").innerHTML = productArt(product);
  document.getElementById("mainImg").setAttribute("aria-label", product.name);

  // Discount badge
  const dBadge = document.getElementById("discountBadge");
  dBadge.textContent = product.badge;
  dBadge.classList.toggle("d-none", !product.badge);

  // Stock status
  const sBadge = document.getElementById("stockBadge");
  const st = stockStatus(product);

  sBadge.className = "badge text-bg-" + (st === "out" ? "danger" : st === "low" ? "warning" : "success");
  sBadge.textContent =
    st === "out" ? "Out of stock"
      : st === "low" ? "Only " + product.stock + " left"
        : "In stock · ships in 24h";

  if (st === "out") {
    document.getElementById("addToCartBtn").disabled = true;
    document.getElementById("buyNowBtn").disabled = true;
  }

  // Product specifications (the database has no specs yet, so this shows the empty message)
  document.getElementById("specsBody").innerHTML =
    Object.keys(product.specs || {}).map(function (k) {
      return '<tr><td class="text-muted">' + esc(k) + '</td><td><strong>' + esc(product.specs[k]) + "</strong></td></tr>";
    }).join("") ||
    '<tr><td class="text-muted">No specifications yet</td></tr>';

  // Quantity controls
  let qty = 1;

  document.getElementById("qtyPlus").addEventListener("click", function () {
    if (qty < product.stock) qty++;
    document.getElementById("qtyInput").value = qty;
  });

  document.getElementById("qtyMinus").addEventListener("click", function () {
    if (qty > 1) qty--;
    document.getElementById("qtyInput").value = qty;
  });

  // Add to cart
  document.getElementById("addToCartBtn").addEventListener("click", function () {
    if (!addToCart(product.id, qty)) {
      showToast("Requested quantity is not available", "warning");
      return;
    }
    refreshCounts();
    showToast("✓ Added " + qty + " to cart");
  });

  // Buy now
  document.getElementById("buyNowBtn").addEventListener("click", function () {
    if (!addToCart(product.id, qty)) {
      showToast("Requested quantity is not available", "warning");
      return;
    }
    location.href = "/Cart/Checkout";
  });

  // Wishlist
  const wishBtn = document.getElementById("wishBtn");

  wishBtn.textContent = inWishlist(product.id) ? "♥" : "♡";
  wishBtn.setAttribute("aria-label", inWishlist(product.id) ? "Remove from wishlist" : "Add to wishlist");

  wishBtn.addEventListener("click", function () {
    if (!currentUser()) {
      showToast("Please sign in to use your wishlist", "info");
      setTimeout(requireLogin, 900);
      return;
    }

    const on = toggleWishlist(product.id);

    wishBtn.textContent = on ? "♥" : "♡";
    wishBtn.setAttribute("aria-label", on ? "Remove from wishlist" : "Add to wishlist");

    refreshCounts();
    showToast(on ? "Added to wishlist" : "Removed from wishlist", "info");
  });

  // Compare
  const cmpLink = document.getElementById("compareLink");

  function updateCompareLink() {
    cmpLink.textContent =
      getCompare().indexOf(product.id) !== -1
        ? "✓ In compare (open compare page)"
        : "+ Add to compare";
  }

  updateCompareLink();

  cmpLink.addEventListener("click", function (e) {
    e.preventDefault();

    if (getCompare().indexOf(product.id) !== -1) {
      location.href = "/Products/Compare";
      return;
    }

    const r = toggleCompare(product.id);

    if (r.full) {
      showToast("You can compare up to 3 products", "warning");
      return;
    }

    refreshCounts();
    updateCompareLink();
    showToast("Added to compare", "info");
  });
}

// Related products: other products from the same category
async function loadRelated(product) {
  try {
    const data = await Api.getProducts({ categoryId: product.categoryId, pageSize: 5 });
    const related = data.items
      .filter(function (p) { return p.id !== product.id; })
      .slice(0, 4)
      .map(toUiProduct);
    cacheProducts(related);
    renderProducts(related, "related");
  } catch (e) {
    document.getElementById("related").innerHTML = "";
  }
}
