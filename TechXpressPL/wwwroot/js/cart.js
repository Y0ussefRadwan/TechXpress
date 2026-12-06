initPage();

function renderCart() {
  const lines = cartLines();
  const active = lines.filter(function (l) { return !l.out; });
  const hasOut = lines.some(function (l) { return l.out; });

  document.getElementById("cartItems").innerHTML = lines.length === 0
    ? '<div class="empty-state py-4"><p class="text-muted">Your cart is empty</p><a href="/Products/Catalog" class="btn btn-outline-primary">Browse products</a></div>'
    : lines.map(function (l) {
        const p = l.product;
        return (
          '<div class="cart-line">' +
            '<a href="/Products/Details?id=' + p.id + '" class="tx-card product-thumb text-decoration-none p-2" aria-label="' + esc(p.name) + '">' + productArt(p) + "</a>" +
            '<div class="flex-grow-1"><a href="/Products/Details?id=' + p.id + '" class="fw-semibold text-reset text-decoration-none">' + esc(p.name) + "</a><br>" +
              (l.out ? '<span class="badge text-bg-danger">Insufficient stock — reduce quantity or remove</span>' : '<small class="text-muted">' + (p.stock <= 5 ? "Only " + p.stock + " left" : "In stock") + "</small>") +
            "</div>" +
            '<div class="input-group cart-qty" style="width:120px">' +
              '<button class="btn btn-outline-secondary btn-sm" type="button" data-id="' + p.id + '" data-action="minus" aria-label="Decrease quantity">−</button>' +
              '<span class="form-control form-control-sm text-center">' + l.qty + "</span>" +
              '<button class="btn btn-outline-secondary btn-sm" type="button" data-id="' + p.id + '" data-action="plus" aria-label="Increase quantity">+</button>' +
            "</div>" +
            '<strong class="cart-price" style="min-width:80px;text-align:right">' + money(p.price * l.qty) + "</strong>" +
            '<button class="btn btn-sm text-danger" type="button" data-id="' + p.id + '" data-action="remove" aria-label="Remove item">✕</button>' +
          "</div>"
        );
      }).join("");

  document.getElementById("itemsCount").textContent = cartCount() + " items";

  // totals (out-of-stock lines are not counted)
  const items = active.map(function (l) { return { price: l.product.price, qty: l.qty }; });
  const sub = items.reduce(function (s, i) { return s + i.price * i.qty; }, 0);
  const code = getCoupon();
  const t = calcTotals(items, code, shippingFor(sub, "standard"));

  document.getElementById("subtotal").textContent = money(t.subtotal);
  document.getElementById("shipping").textContent = t.shipping === 0 ? "Free" : money(t.shipping);
  document.getElementById("tax").textContent = money(t.tax);
  document.getElementById("total").textContent = money(t.total);
  document.getElementById("discountRow").classList.toggle("d-none", !t.discount);
  document.getElementById("discount").textContent = "-" + money(t.discount);
  document.getElementById("discountLabel").textContent = "Discount (" + (COUPONS[code] || 0) + "%)";
  document.getElementById("couponForm").classList.toggle("d-none", !!code);
  document.getElementById("couponApplied").classList.toggle("d-none", !code);
  document.getElementById("couponName").textContent = code + " applied";

  // checkout button
  const blocked = active.length === 0 || hasOut;
  const btn = document.getElementById("checkoutBtn");
  btn.classList.toggle("disabled", blocked);
  document.getElementById("checkoutNote").classList.toggle("d-none", !hasOut);
  refreshCounts();
}

document.getElementById("cartItems").addEventListener("click", function (e) {
  const btn = e.target.closest("button");
  if (!btn || !btn.dataset.action) return;
  const id = Number(btn.dataset.id);
  const item = getCart().find(function (i) { return i.id === id; });
  if (btn.dataset.action === "plus") setCartQty(id, item.qty + 1);
  if (btn.dataset.action === "minus") setCartQty(id, item.qty - 1);
  if (btn.dataset.action === "remove") removeFromCart(id);
  renderCart();
});

document.getElementById("couponBtn").addEventListener("click", function () {
  if (applyCoupon(document.getElementById("couponInput").value)) showToast("✓ Coupon applied");
  else showToast("Invalid coupon code", "danger");
  renderCart();
});
document.getElementById("removeCoupon").addEventListener("click", function (e) {
  e.preventDefault();
  removeCoupon();
  renderCart();
});

renderCart();
TX_CART_READY.then(renderCart);   // repaint once the cart from the database has arrived
