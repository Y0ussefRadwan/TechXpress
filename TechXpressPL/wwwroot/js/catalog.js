initPage();

const params = new URLSearchParams(location.search);
const category = params.get("cat") || "";
const query = (params.get("q") || "").trim().toLowerCase();
const dealsOnly = params.get("deals") === "1";
const pageSize = 6;
let currentPage = 1;
let colClass = "col-12 col-md-6 col-xl-4";

// products that match the page url (category / search / deals)
function basePool() {
  let list = getProducts();
  if (category) list = list.filter(function (p) { return p.cat === category; });
  if (query) list = list.filter(function (p) { return (p.name + " " + p.brand + " " + p.cat).toLowerCase().includes(query); });
  if (dealsOnly) list = list.filter(function (p) { return p.old > 0; });
  return list;
}
const pool = basePool();

// titles
const title = dealsOnly ? "Deals" : (query ? 'Results for "' + params.get("q") + '"' : (category || "All products"));
document.getElementById("pageTitle").textContent = title;
document.title = title + " - TechXpress";

// category pills
document.getElementById("categoryPills").innerHTML =
  '<a href="/Products/Catalog" class="btn btn-sm ' + (!category && !query && !dealsOnly ? "btn-primary" : "btn-outline-primary") + ' me-1 mb-1">All</a>' +
  CATEGORIES.map(function (c) {
    return '<a href="/Products/Catalog?cat=' + c.name + '" class="btn btn-sm ' + (category === c.name ? "btn-primary" : "btn-outline-primary") + ' me-1 mb-1">' + c.name + '</a>';
  }).join("");

// brand checkboxes with counts
const brandCounts = {};
pool.forEach(function (p) { brandCounts[p.brand] = (brandCounts[p.brand] || 0) + 1; });
document.getElementById("brandFilters").innerHTML = Object.keys(brandCounts).sort().map(function (b, i) {
  return '<div class="form-check"><input class="form-check-input brand-check" type="checkbox" value="' + esc(b) + '" id="brand' + i + '"><label class="form-check-label" for="brand' + i + '">' + esc(b) + ' (' + brandCounts[b] + ')</label></div>';
}).join("");

// price slider limit
const maxLimit = Math.ceil(Math.max(100, ...pool.map(function (p) { return p.price; })) / 100) * 100;
const range = document.getElementById("priceRange");
range.max = maxLimit;
range.value = maxLimit;
document.getElementById("priceLabel").textContent = maxLimit;

function getFiltered() {
  let list = pool.slice();
  const brands = Array.from(document.querySelectorAll(".brand-check:checked")).map(function (c) { return c.value; });
  if (brands.length) list = list.filter(function (p) { return brands.includes(p.brand); });
  list = list.filter(function (p) { return p.price <= Number(range.value); });
  if (document.getElementById("inStockOnly").checked) list = list.filter(function (p) { return p.stock > 0; });

  const sort = document.getElementById("sortSelect").value;
  if (sort === "low") list.sort(function (a, b) { return a.price - b.price; });
  if (sort === "high") list.sort(function (a, b) { return b.price - a.price; });
  if (sort === "name") list.sort(function (a, b) { return a.name.localeCompare(b.name); });
  if (sort === "newest") list.sort(function (a, b) { return b.id - a.id; });
  return list;
}

function render() {
  const list = getFiltered();
  document.getElementById("productCount").textContent = list.length + " products";
  document.getElementById("noResults").classList.toggle("d-none", list.length > 0);

  const pages = Math.max(1, Math.ceil(list.length / pageSize));
  if (currentPage > pages) currentPage = 1;
  const start = (currentPage - 1) * pageSize;
  renderProducts(list.slice(start, start + pageSize), "productGrid", colClass);

  // active filter chips (click to remove)
  let chips = "";
  document.querySelectorAll(".brand-check:checked").forEach(function (c) {
    chips += '<button class="filter-chip chip" type="button" data-brand="' + esc(c.value) + '">' + esc(c.value) + ' ✕</button>';
  });
  if (Number(range.value) < maxLimit) chips += '<button class="filter-chip chip" type="button" data-price="1">Up to $' + range.value + ' ✕</button>';
  if (document.getElementById("inStockOnly").checked) chips += '<button class="filter-chip chip" type="button" data-stock="1">In stock ✕</button>';
  document.getElementById("filterChips").innerHTML = chips;

  // pagination
  let buttons = "";
  function addPage(page) {
    buttons += '<li class="page-item ' + (page === currentPage ? "active" : "") + '">' +
      '<button class="page-link" type="button" data-page="' + page + '" aria-label="Page ' + page + '"' +
      (page === currentPage ? ' aria-current="page"' : "") + '>' + page + '</button></li>';
  }
  function addEllipsis() {
    buttons += '<li class="page-item disabled"><span class="page-link" aria-hidden="true">&hellip;</span></li>';
  }

  if (pages > 1) {
    buttons += '<li class="page-item' + (currentPage === 1 ? " disabled" : "") + '">' +
      '<button class="page-link" type="button" data-page="' + (currentPage - 1) + '" aria-label="Previous page"' +
      (currentPage === 1 ? " disabled" : "") + '>&laquo;</button></li>';

    if (pages <= 5) {
      for (let i = 1; i <= pages; i++) addPage(i);
    } else if (currentPage <= 3) {
      addPage(1);
      addPage(2);
      addPage(3);
      addEllipsis();
      addPage(pages);
    } else if (currentPage >= pages - 2) {
      addPage(1);
      addEllipsis();
      for (let i = pages - 2; i <= pages; i++) addPage(i);
    } else {
      addPage(1);
      addEllipsis();
      addPage(currentPage - 1);
      addPage(currentPage);
      addPage(currentPage + 1);
      addEllipsis();
      addPage(pages);
    }

    buttons += '<li class="page-item' + (currentPage === pages ? " disabled" : "") + '">' +
      '<button class="page-link" type="button" data-page="' + (currentPage + 1) + '" aria-label="Next page"' +
      (currentPage === pages ? " disabled" : "") + '>&raquo;</button></li>';
  }
  document.getElementById("pagination").innerHTML = buttons;
}

function clearFilters() {
  document.querySelectorAll(".brand-check").forEach(function (c) { c.checked = false; });
  range.value = maxLimit;
  document.getElementById("priceLabel").textContent = maxLimit;
  document.getElementById("inStockOnly").checked = false;
  currentPage = 1;
  render();
}

document.getElementById("pagination").addEventListener("click", function (e) {
  const button = e.target.closest("[data-page]");
  if (!button || button.disabled) return;
  currentPage = Number(button.dataset.page);
  render();
  window.scrollTo(0, 0);
});
document.getElementById("filterChips").addEventListener("click", function (e) {
  const chip = e.target.closest(".chip");
  if (!chip) return;
  if (chip.dataset.brand) document.querySelectorAll(".brand-check").forEach(function (c) { if (c.value === chip.dataset.brand) c.checked = false; });
  if (chip.dataset.price) { range.value = maxLimit; document.getElementById("priceLabel").textContent = maxLimit; }
  if (chip.dataset.stock) document.getElementById("inStockOnly").checked = false;
  render();
});
range.addEventListener("input", function () { document.getElementById("priceLabel").textContent = range.value; });
["change"].forEach(function (ev) {
  document.getElementById("brandFilters").addEventListener(ev, function () { currentPage = 1; render(); });
  document.getElementById("inStockOnly").addEventListener(ev, function () { currentPage = 1; render(); });
  range.addEventListener(ev, function () { currentPage = 1; render(); });
});
document.getElementById("applyBtn").addEventListener("click", function () { currentPage = 1; render(); });
document.getElementById("sortSelect").addEventListener("change", render);
function setView(mode) {
  const grid = mode === "grid";
  colClass = grid ? "col-12 col-md-6 col-xl-4" : "col-12";
  document.getElementById("productGrid").classList.toggle("list-view", !grid);
  document.getElementById("gridBtn").classList.toggle("active", grid);
  document.getElementById("listBtn").classList.toggle("active", !grid);
  document.getElementById("gridBtn").setAttribute("aria-pressed", String(grid));
  document.getElementById("listBtn").setAttribute("aria-pressed", String(!grid));
  render();
}
document.getElementById("gridBtn").addEventListener("click", function () { setView("grid"); });
document.getElementById("listBtn").addEventListener("click", function () { setView("list"); });
document.getElementById("clearBtn").addEventListener("click", clearFilters);
document.getElementById("clearBtn2").addEventListener("click", clearFilters);

render();
