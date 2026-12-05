initPage();

document.getElementById("categoryCards").innerHTML = CATEGORIES.map(function (c) {
  return '<div class="col-6 col-md"><a href="/Products/Catalog?cat=' + c.name + '" class="tx-card category-card d-block text-decoration-none text-reset"><div class="fs-1" aria-hidden="true">' + productArt({cat:c.name}) + '</div>' + c.name + '</a></div>';
}).join("");

// Featured = newest products that are in stock
(async function loadFeatured() {
  try {
    const data = await Api.getProducts({ inStockOnly: true, sort: "newest", pageSize: 4 });
    const list = data.items.map(toUiProduct);
    cacheProducts(list);   // temporary bridge for cart / wishlist / compare
    renderProducts(list, "featuredProducts");
  } catch (e) {
    document.getElementById("featuredProducts").innerHTML =
      '<div class="col-12 text-muted">Featured products are unavailable right now.</div>';
  }
})();

document.getElementById("newsletterForm").addEventListener("submit", function (e) {
  e.preventDefault();
  const input = document.getElementById("newsletterEmail");
  if (setInvalid(input, !isEmail(input.value.trim()))) return;
  const list = DB.read("tx_newsletter", []);
  if (!list.includes(input.value.trim().toLowerCase())) list.push(input.value.trim().toLowerCase());
  DB.write("tx_newsletter", list);
  showToast("Email preference saved locally (demo)");
  this.reset();
  input.classList.remove("is-invalid");
});
