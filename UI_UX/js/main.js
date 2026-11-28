//Index
initPage();

document.getElementById("categoryCards").innerHTML = CATEGORIES.map(function (c) {
  return '<div class="col-6 col-md"><a href="catalog.html?cat=' + c.name + '" class="tx-card d-block text-decoration-none text-reset"><div class="fs-1">' + c.icon + '</div>' + c.name + '</a></div>';
}).join("");

renderProducts(getProducts().slice(0, 4), "featuredProducts");

document.getElementById("newsletterForm").addEventListener("submit", function (e) {
  e.preventDefault();
  const list = DB.read("tx_newsletter", []);
  list.push(document.getElementById("newsletterEmail").value);
  DB.write("tx_newsletter", list);
  showToast("✓ Subscribed successfully");
  this.reset();
});

//product-detail
