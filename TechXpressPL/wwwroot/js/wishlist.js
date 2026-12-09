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
  let added = 0;
  let skipped = 0;
  const ids = getWishlist();

  // محاولة إضافة كل منتج في المفضلة للسلة
  ids.forEach(function (id) { 
    if (addToCart(id, 1)) {
      added++;
    } else {
      skipped++;
    }
  });

  refreshCounts();

  // الرسالة الذكية بناءً على النتيجة
  if (added > 0 && skipped > 0) {
    showToast(`✓ Added ${added} item(s) to cart. (${skipped} out of stock).`, "warning");
  } else if (added > 0) {
    showToast(`✓ Added ${added} item(s) to cart.`, "success");
  } else if (skipped > 0) {
    showToast("Could not add items. All selected items are out of stock.", "danger");
  }
});

if (requireLogin()) renderWishlist();