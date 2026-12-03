initPage();

document.getElementById("categoryCards").innerHTML = CATEGORIES.map(function (c) {
  return '<div class="col-6 col-md"><a href="/Products/Catalog?cat=' + c.name + '" class="tx-card category-card d-block text-decoration-none text-reset"><div class="fs-1" aria-hidden="true">' + productArt({cat:c.name}) + '</div>' + c.name + '</a></div>';
}).join("");

renderProducts(getProducts().slice(0, 4), "featuredProducts");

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
