initPage();

function startCheckout() {
  const user = currentUser();
  if (user.role === "admin") { location.href = "/Admin/Index"; return; }

  let step = 1;
  let delivery = "standard";
  let payment = "card";
  const activeLines = function () { return cartLines().filter(function (l) { return !l.out; }); };

  if (activeLines().length === 0) { location.href = "/Cart/Index"; return; }
  if (cartLines().some(function (l) { return l.out; })) { location.href = "/Cart/Index"; return; }

  // pre-fill from the saved default address
  const addr = (user.addresses || []).find(function (a) { return a.isDefault; }) || (user.addresses || [])[0] || {};
  document.getElementById("fullName").value = user.name;
  document.getElementById("email").value = user.email;
  document.getElementById("phone").value = addr.phone || user.phone || "";
  document.getElementById("street").value = addr.street || "";
  document.getElementById("city").value = addr.city || "";

  function totals() {
    const items = activeLines().map(function (l) { return { price: l.product.price, qty: l.qty }; });
    const sub = items.reduce(function (s, i) { return s + i.price * i.qty; }, 0);
    return calcTotals(items, getCoupon(), shippingFor(sub, delivery));
  }

  function renderSummary() {
    const t = totals();
    const rows = activeLines().map(function (l) {
      return '<div class="d-flex justify-content-between"><span>' + esc(l.product.name) + ' x' + l.qty + '</span><span>' + money(l.product.price * l.qty) + '</span></div>';
    }).join("");
    document.getElementById("summaryBox").innerHTML = rows +
      (t.discount ? '<div class="d-flex justify-content-between text-success"><span>Discount</span><span>-' + money(t.discount) + '</span></div>' : "") +
      '<div class="d-flex justify-content-between"><span>' + (delivery === "express" ? "Express" : "Standard") + ' delivery</span><span>' + (t.shipping === 0 ? "Free" : money(t.shipping)) + '</span></div>' +
      '<div class="d-flex justify-content-between"><span>Tax</span><span>' + money(t.tax) + '</span></div><hr>' +
      '<div class="d-flex justify-content-between fw-bold fs-5"><span>Total</span><span>' + money(t.total) + '</span></div>';
    document.getElementById("payBtn").textContent = "Pay " + money(t.total);
    const sub = t.subtotal;
    document.getElementById("standardPrice").textContent = shippingFor(sub, "standard") === 0 ? "Free" : money(shippingFor(sub, "standard"));
  }

  function showStep(n) {
    step = n;
    for (let i = 1; i <= 4; i++) {
      document.getElementById("panel" + i).classList.toggle("d-none", i !== n);
      document.getElementById("stepBadge" + i).className = "badge rounded-pill text-bg-" + (i <= n ? "primary" : "secondary");
    }
    document.getElementById("summaryCol").classList.toggle("d-none", n === 4);
    window.scrollTo(0, 0);
  }

  // step 1
  document.getElementById("infoForm").addEventListener("submit", function (e) {
    e.preventDefault();
    const bad = [
      setInvalid(document.getElementById("fullName"), document.getElementById("fullName").value.trim() === ""),
      setInvalid(document.getElementById("email"), !isEmail(document.getElementById("email").value.trim())),
      setInvalid(document.getElementById("phone"), document.getElementById("phone").value.trim() === ""),
      setInvalid(document.getElementById("city"), document.getElementById("city").value.trim() === ""),
      setInvalid(document.getElementById("street"), document.getElementById("street").value.trim() === "")
    ];
    if (!bad.includes(true)) showStep(2);
  });

  // step 2
  document.querySelectorAll('input[name="delivery"]').forEach(function (r) {
    r.addEventListener("change", function () { delivery = r.value; renderSummary(); });
  });
  document.getElementById("backTo1").addEventListener("click", function () { showStep(1); });
  document.getElementById("toPayment").addEventListener("click", function () { showStep(3); });

  // step 3
  document.getElementById("backTo2").addEventListener("click", function () { showStep(2); });
  document.getElementById("cardTab").addEventListener("click", function () {
    payment = "card";
    this.classList.add("active");
    document.getElementById("cashTab").classList.remove("active");
    document.getElementById("cardForm").classList.remove("d-none");
    document.getElementById("cashBox").classList.add("d-none");
  });
  document.getElementById("cashTab").addEventListener("click", function () {
    payment = "cash";
    this.classList.add("active");
    document.getElementById("cardTab").classList.remove("active");
    document.getElementById("cardForm").classList.add("d-none");
    document.getElementById("cashBox").classList.remove("d-none");
  });

    let placing = false;

    async function placeOrder() {
        if (step !== 3 || placing) return;
        const address = {
            name: document.getElementById("fullName").value.trim(),
            phone: document.getElementById("phone").value.trim(),
            street: document.getElementById("street").value.trim(),
            city: document.getElementById("city").value.trim()
        };
        placing = true;
        try {
            // The server recalculates prices, stock, shipping, tax and coupon itself.
            // The demo card number is checked in the browser only and is never sent.
            const result = await Api.checkout({
                phone: address.phone,
                street: address.street,
                city: address.city,
                delivery: delivery,
                paymentMethod: payment,
                couponCode: getCoupon() || null
            });
            removeCoupon();
            await syncCartFromServer();           // the server emptied the cart
            const order = toUiOrder(result.order, {
                name: address.name, delivery: delivery,
                discount: result.discount, shipping: result.shipping, tax: result.tax
            });
            refreshCounts();
            document.getElementById("confirmDetails").innerHTML = orderDetailsHtml(order);
            showStep(4);
        } catch (err) {
            showToast(err.message || "Could not place the order", "danger");
            if (err.status === 400 || err.status === 409) setTimeout(function () { location.href = "/Cart/Index"; }, 1500);
        } finally {
            placing = false;
        }
    }

  document.getElementById("cardForm").addEventListener("submit", function (e) {
    e.preventDefault();
    const digits = document.getElementById("cardNumber").value.replace(/\s/g, "");
    const bad = [
      setInvalid(document.getElementById("cardNumber"), !/^\d{16}$/.test(digits)),
      setInvalid(document.getElementById("cardExpiry"), !/^(0[1-9]|1[0-2])\s?\/\s?\d{2}$/.test(document.getElementById("cardExpiry").value.trim())),
      setInvalid(document.getElementById("cardCvc"), !/^\d{3,4}$/.test(document.getElementById("cardCvc").value.trim())),
      setInvalid(document.getElementById("cardName"), document.getElementById("cardName").value.trim() === "")
    ];
    if (bad.includes(true)) return;
    if (!["4242424242424242", "4000000000000002"].includes(digits)) { showToast("Use demo card numbers only", "warning"); return; }
    if (digits === "4000000000000002") { document.getElementById("payError").classList.remove("d-none"); return; }
    document.getElementById("payError").classList.add("d-none");
    placeOrder();
  });
  document.getElementById("cashConfirmBtn").addEventListener("click", placeOrder);

  renderSummary();
  showStep(1);
}

if (requireLogin()) TX_CART_READY.then(startCheckout);