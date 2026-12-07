initPage();

const params = new URLSearchParams(location.search);
const categoryName = params.get("cat") || "";
const searchText = (params.get("q") || "").trim();
const dealsOnly = params.get("deals") === "1";
const pageSize = 12;

let currentPage = 1;
let colClass = "col-12 col-md-6 col-xl-4";
let categoryId = null;     // resolved from ?cat=Name
let maxLimit = 100;        // price slider upper limit (comes from the API facets)
let staticEmpty = null;    // message when the page can never have products (deals / unknown category)
let requestId = 0;         // ignores answers of older requests when the user clicks fast
let catalogLoadId = 0;

const grid = document.getElementById("productGrid");
const range = document.getElementById("priceRange");
const noResults = document.getElementById("noResults");
const noResultsText = noResults.querySelector("p");
const defaultNoResultsText = noResultsText.textContent;

// titles
const title = dealsOnly ? "Deals" : (searchText ? 'Results for "' + searchText + '"' : (categoryName || "All products"));
document.getElementById("pageTitle").textContent = title;
document.title = title + " - TechXpress";

/* ---------- helpers ---------- */
function checkedBrands() {
  return Array.from(document.querySelectorAll(".brand-check:checked")).map(function (c) { return c.value; });
}

function currentParams() {
  const p = {
    search: searchText,
    categoryId: categoryId,
    brands: checkedBrands(),
    inStockOnly: document.getElementById("inStockOnly").checked,
    sort: document.getElementById("sortSelect").value,
    page: currentPage,
    pageSize: pageSize
  };
  if (Number(range.value) < maxLimit) p.maxPrice = Number(range.value);
  return p;
}

function setBusy(busy) {
  grid.setAttribute("aria-busy", String(busy));
  grid.style.opacity = busy ? "0.5" : "";
}

function renderPills(categories) {
  document.getElementById("categoryPills").innerHTML =
    '<a href="/Products/Catalog" class="btn btn-sm ' + (!categoryName && !searchText && !dealsOnly ? "btn-primary" : "btn-outline-primary") + ' me-1 mb-1">All</a>' +
    categories.map(function (c) {
      const active = categoryName.toLowerCase() === c.name.toLowerCase();
      return '<a href="/Products/Catalog?cat=' + encodeURIComponent(c.name) + '" class="btn btn-sm ' + (active ? "btn-primary" : "btn-outline-primary") + ' me-1 mb-1">' + esc(c.name) + '</a>';
    }).join("");
}

function renderFacets(facets) {
  document.getElementById("brandFilters").innerHTML = facets.brands.map(function (b, i) {
    return '<div class="form-check"><input class="form-check-input brand-check" type="checkbox" value="' + esc(b.brand) + '" id="brand' + i + '"><label class="form-check-label" for="brand' + i + '">' + esc(b.brand) + ' (' + b.count + ')</label></div>';
  }).join("");

  maxLimit = Math.ceil(Math.max(100, facets.maxPrice) / 100) * 100;
  range.max = maxLimit;
  range.value = maxLimit;
  document.getElementById("priceLabel").textContent = maxLimit;
}

function showEmpty(message) {
  setBusy(false);
  grid.innerHTML = "";
  noResultsText.textContent = message;
  noResults.classList.remove("d-none");
  document.getElementById("productCount").textContent = "0 products";
  document.getElementById("filterChips").innerHTML = "";
  document.getElementById("pagination").innerHTML = "";
}

function showError() {
  setBusy(false);
  noResults.classList.add("d-none");
  document.getElementById("productCount").textContent = "";
  document.getElementById("pagination").innerHTML = "";
  grid.innerHTML =
    '<div class="col-12"><div class="alert alert-danger" role="alert">Could not load products. ' +
    '<button class="btn btn-link p-0 align-baseline" type="button" id="retryBtn">Try again</button></div></div>';
}

function renderChips() {
  let chips = "";
  checkedBrands().forEach(function (b) {
    chips += '<button class="filter-chip chip" type="button" data-brand="' + esc(b) + '">' + esc(b) + ' ✕</button>';
  });
  if (Number(range.value) < maxLimit) chips += '<button class="filter-chip chip" type="button" data-price="1">Up to $' + range.value + ' ✕</button>';
  if (document.getElementById("inStockOnly").checked) chips += '<button class="filter-chip chip" type="button" data-stock="1">In stock ✕</button>';
  document.getElementById("filterChips").innerHTML = chips;
}

function renderPagination(pages) {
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
      addPage(1); addPage(2); addPage(3); addEllipsis(); addPage(pages);
    } else if (currentPage >= pages - 2) {
      addPage(1); addEllipsis();
      for (let i = pages - 2; i <= pages; i++) addPage(i);
    } else {
      addPage(1); addEllipsis();
      addPage(currentPage - 1); addPage(currentPage); addPage(currentPage + 1);
      addEllipsis(); addPage(pages);
    }

    buttons += '<li class="page-item' + (currentPage === pages ? " disabled" : "") + '">' +
      '<button class="page-link" type="button" data-page="' + (currentPage + 1) + '" aria-label="Next page"' +
      (currentPage === pages ? " disabled" : "") + '>&raquo;</button></li>';
  }
  document.getElementById("pagination").innerHTML = buttons;
}

/* ---------- load products from the API ---------- */
async function render() {
  if (staticEmpty) { showEmpty(staticEmpty); return true; }

  const myRequest = ++requestId;
  setBusy(true);

  let data;
  try {
    data = await Api.getProducts(currentParams());
  } catch (e) {
    if (myRequest === requestId) console.warn("Could not load catalog products.", e);
    return false;
  }
  if (myRequest !== requestId) return true;   // a newer request is already running

  const pages = Math.max(1, data.totalPages);
  if (currentPage > pages) {             // e.g. filters shrank the result set
    currentPage = pages;
    return render();
  }

  const list = data.items.map(toUiProduct);
  cacheProducts(list);                   // temporary bridge for cart / wishlist / compare

  setBusy(false);
  noResultsText.textContent = defaultNoResultsText;
  noResults.classList.toggle("d-none", data.totalCount > 0);
  document.getElementById("productCount").textContent = data.totalCount + " products";
  renderProducts(list, "productGrid", colClass);
  renderChips();
  renderPagination(pages);
  return true;
}

async function loadCatalog() {
  const loadId = ++catalogLoadId;
  const retryDelays = [300, 900];
  staticEmpty = null;

  for (let attempt = 0; attempt <= retryDelays.length; attempt++) {
    setBusy(true);
    try {
      const categories = await Api.getCategories();
      if (loadId !== catalogLoadId) return;
      renderPills(categories);

      categoryId = null;
      if (categoryName) {
        const match = categories.find(function (c) { return c.name.toLowerCase() === categoryName.toLowerCase(); });
        if (!match) staticEmpty = "This category does not exist.";
        else categoryId = match.id;
      }
      if (dealsOnly) staticEmpty = "No deals available right now.";

      if (!staticEmpty) {
        const facets = await Api.getFacets({ categoryId: categoryId, search: searchText });
        if (loadId !== catalogLoadId) return;
        renderFacets(facets);
      }

      if (await render()) return;
      throw new Error("The product list request failed.");
    } catch (e) {
      if (loadId !== catalogLoadId) return;
      console.warn("Catalog load attempt " + (attempt + 1) + " failed.", e);
      if (attempt === retryDelays.length) {
        showError();
        return;
      }
      await new Promise(function (resolve) { setTimeout(resolve, retryDelays[attempt]); });
    }
  }
}

function clearFilters() {
  document.querySelectorAll(".brand-check").forEach(function (c) { c.checked = false; });
  range.value = maxLimit;
  document.getElementById("priceLabel").textContent = maxLimit;
  document.getElementById("inStockOnly").checked = false;
  currentPage = 1;
  render();
}

/* ---------- events ---------- */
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
  currentPage = 1;
  render();
});
grid.addEventListener("click", function (e) {
  if (e.target.closest("#retryBtn")) loadCatalog();
});
range.addEventListener("input", function () { document.getElementById("priceLabel").textContent = range.value; });
document.getElementById("brandFilters").addEventListener("change", function () { currentPage = 1; render(); });
document.getElementById("inStockOnly").addEventListener("change", function () { currentPage = 1; render(); });
range.addEventListener("change", function () { currentPage = 1; render(); });
document.getElementById("applyBtn").addEventListener("click", function () { currentPage = 1; render(); });
document.getElementById("sortSelect").addEventListener("change", function () { currentPage = 1; render(); });

function setView(mode) {
  const isGrid = mode === "grid";
  colClass = isGrid ? "col-12 col-md-6 col-xl-4" : "col-12";
  grid.classList.toggle("list-view", !isGrid);
  document.getElementById("gridBtn").classList.toggle("active", isGrid);
  document.getElementById("listBtn").classList.toggle("active", !isGrid);
  document.getElementById("gridBtn").setAttribute("aria-pressed", String(isGrid));
  document.getElementById("listBtn").setAttribute("aria-pressed", String(!isGrid));
  render();
}
document.getElementById("gridBtn").addEventListener("click", function () { setView("grid"); });
document.getElementById("listBtn").addEventListener("click", function () { setView("list"); });
document.getElementById("clearBtn").addEventListener("click", clearFilters);
document.getElementById("clearBtn2").addEventListener("click", clearFilters);

/* ---------- start ---------- */
loadCatalog();
