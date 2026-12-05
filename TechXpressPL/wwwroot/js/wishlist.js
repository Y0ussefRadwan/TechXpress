initPage();

function renderWishlist() {
  const list = getWishlist().map(getProduct).filter(Boolean);
  document.getElementById("wishTotal").textContent = list.length + " items";
  document.getElementById("wishEmpty").classList.toggle("d-none", list.length > 0);
  document.getElementById("addAllBtn").classList.toggle("d-none", list.length === 0);
  renderProducts(list, "wishGrid", "col-6 col-md-3");
}
// called by layout.js when a heart is clicked
function onWishlistChange() { renderWishlist(); }

document.getElementById("addAllBtn").addEventListener("click", function () {
  let count = 0;
  getWishlist().forEach(function (id) { if (addToCart(id, 1)) count++; });
  refreshCounts();
  showToast(count ? "✓ " + count + " items added to cart" : "Nothing in stock to add", count ? "success" : "warning");
});

if (requireLogin()) renderWishlist();
