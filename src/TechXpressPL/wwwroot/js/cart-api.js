/* =====================================================================
   cart-api.js
   Connects the cart, checkout and orders pages to the real backend.
   Loaded after store.js, layout.js and api-client.js (see _Layout.cshtml).
   - Signed-in customers: the database is the source of truth. The local cart
     (localStorage) is only a fast copy that is refreshed from /api/cart.
   - Guests keep using the local cart until they sign in.
   ===================================================================== */
(function () {
    "use strict";

    function isCustomer() {
        const u = window.TX_AUTH;
        return !!u && u.role !== "admin";
    }

    /* ---------- HTTP ---------- */

    async function request(method, url, body) {
        const headers = { "Accept": "application/json" };
        if (body !== undefined) headers["Content-Type"] = "application/json";
        const res = await fetch(url, {
            method: method,
            headers: headers,
            body: body !== undefined ? JSON.stringify(body) : undefined
        });
        let data = null;
        try { data = res.status === 204 ? null : await res.json(); } catch (e) { /* no JSON body */ }
        if (!res.ok) {
            const err = new Error((data && data.message) || "Request failed (" + res.status + ")");
            err.status = res.status;
            throw err;
        }
        return data;
    }

    Object.assign(Api, {
        getCart: function () { return request("GET", "/api/cart"); },
        addToCart: function (productId, quantity) { return request("POST", "/api/cart/items", { productId: productId, quantity: quantity }); },
        setCartQuantity: function (productId, quantity) { return request("PUT", "/api/cart/items/" + productId, { quantity: quantity }); },
        removeCartItem: function (productId) { return request("DELETE", "/api/cart/items/" + productId); },
        clearCart: function () { return request("DELETE", "/api/cart"); },
        checkout: function (payload) { return request("POST", "/api/orders/checkout", payload); },
        getOrders: function () { return request("GET", "/api/orders"); },
        cancelOrder: function (orderId) { return request("POST", "/api/orders/" + orderId + "/cancel"); }
    });

    /* ---------- local copy of the server cart ---------- */

    function hydrate(cart) {
        if (!isCustomer() || !cart) return;
        const items = cart.items || [];
        const usable = items.filter(function (i) { return i.isAvailable; });

        // cartLines() needs the product info: keep what the catalog cached, refresh price/stock from the server
        const byId = new Map(getProducts().map(function (p) { return [p.id, p]; }));
        usable.forEach(function (i) {
            const known = byId.get(i.productId) ||
            { brand: "", cat: "", categoryId: 0, old: 0, icon: "📦", badge: "", desc: "", specs: {} };
            byId.set(i.productId, Object.assign({}, known, {
                id: i.productId, name: i.name, price: i.unitPrice, stock: i.availableStock, imageUrl: i.imageUrl || ""
            }));
        });
        try { DB.write("tx_products", Array.from(byId.values())); } catch (e) { /* storage full */ }

        saveCart(usable.map(function (i) { return { id: i.productId, qty: i.quantity }; }));

        // products an admin disabled cannot be bought: drop them so they do not block checkout
        items.filter(function (i) { return !i.isAvailable; }).forEach(function (i) {
            Api.removeCartItem(i.productId).catch(function () { /* ignore */ });
        });
        refreshCounts();
    }

    function rerender() { if (typeof renderCart === "function") renderCart(); }

    // Changes are sent one after the other so the last answer from the server is always the newest state.
    let queue = Promise.resolve();
    function enqueue(call) {
        queue = queue
            .then(call)
            .then(hydrate)
            .catch(function (err) {
                showToast(err.message || "Cart update failed", "warning");
                return Api.getCart().then(hydrate).then(rerender).catch(function () { /* offline */ });
            });
    }

    /* ---------- cart functions used by every page (same names as store.js) ---------- */

    const localAdd = window.addToCart;
    const localSetQty = window.setCartQty;
    const localRemove = window.removeFromCart;
    const localClear = window.clearCart;

    window.addToCart = function (id, qty) {
        if (!localAdd(id, qty)) return false;      // same instant checks as before
        if (isCustomer()) enqueue(function () { return Api.addToCart(Number(id), qty); });
        return true;
    };
    window.setCartQty = function (id, qty) {
        localSetQty(id, qty);
        if (!isCustomer()) return;
        const item = getCart().find(function (i) { return i.id === Number(id); });
        if (item) enqueue(function () { return Api.setCartQuantity(item.id, item.qty); });
    };
    window.removeFromCart = function (id) {
        localRemove(id);
        if (isCustomer()) enqueue(function () { return Api.removeCartItem(Number(id)); });
    };
    window.clearCart = function () {
        localClear();
        if (isCustomer()) enqueue(function () { return Api.clearCart().then(function () { return { items: [] }; }); });
    };

    window.syncCartFromServer = async function () {
        if (isCustomer()) hydrate(await Api.getCart());
    };

    // A guest who signs in keeps what they added before.
    async function mergeGuestCart() {
        const guest = DB.read("tx_cart_guest", []);
        if (!guest.length) return;
        for (const i of guest) {
            try { await Api.addToCart(i.id, i.qty); } catch (e) { /* skip items that cannot be added */ }
        }
        DB.remove("tx_cart_guest");
    }

    // Pages that need the real cart wait for this (cart.js, checkout.js).
    window.TX_CART_READY = (async function () {
        if (!isCustomer()) return;
        try {
            await mergeGuestCart();
            hydrate(await Api.getCart());
        } catch (e) { /* server unreachable: pages keep working with the local copy */ }
    })();

    /* ---------- orders ---------- */

    // API order -> the shape the existing pages (orderDetailsHtml, account tables) already understand.
    window.toUiOrder = function (dto, extras) {
        extras = extras || {};
        return {
            id: dto.code,              // "TX-12": what the pages already show
            orderId: dto.id,           // the number the API needs
            fromApi: true,
            hasBreakdown: extras.shipping !== undefined,   // only known right after checkout
            items: (dto.items || []).map(function (i) {
                return { id: i.productId, name: i.name, icon: "", price: i.unitPrice, qty: i.quantity };
            }),
            subtotal: dto.subtotal,
            discount: extras.discount || 0,
            shipping: extras.shipping || 0,
            tax: extras.tax || 0,
            total: dto.total,
            status: dto.status,
            date: dto.orderDate,
            payment: dto.paymentMethod,
            delivery: extras.delivery || "",
            address: { name: extras.name || "", phone: dto.phoneNumber, street: dto.shippingAddress, city: dto.shippingCity }
        };
    };

    // The database stores the total but not the shipping/tax/discount split, so old orders show them as one line.
    const originalOrderDetailsHtml = window.orderDetailsHtml;
    window.orderDetailsHtml = function (o) {
        if (!o || !o.fromApi || o.hasBreakdown) return originalOrderDetailsHtml(o);
        const rows = o.items.map(function (i) {
            return "<tr><td>" + esc(i.name) + "</td><td>x" + i.qty + '</td><td class="text-end">' + money(i.price * i.qty) + "</td></tr>";
        }).join("");
        const a = o.address;
        const extras = Math.round((o.total - o.subtotal) * 100) / 100;
        return (
            '<div class="d-flex justify-content-between"><strong>#' + esc(o.id) + "</strong>" + statusBadge(o.status) + "</div>" +
            '<small class="text-muted">' + fmtDate(o.date) + " · " + (o.payment === "cash" ? "Cash on delivery" : "Card") + "</small>" +
            timelineHtml(o.status) +
            '<table class="table table-sm"><tbody>' + rows + "</tbody></table>" +
            '<div class="d-flex justify-content-between"><span>Subtotal</span><span>' + money(o.subtotal) + "</span></div>" +
            '<div class="d-flex justify-content-between"><span>Shipping, tax &amp; discount</span><span>' + (extras < 0 ? "-" : "") + money(Math.abs(extras)) + "</span></div>" +
            '<div class="d-flex justify-content-between fw-bold fs-5 mt-1"><span>Total</span><span>' + money(o.total) + "</span></div>" +
            '<hr><small class="text-muted">Ship to: ' + esc(a.street) + ", " + esc(a.city) + " · " + esc(a.phone) + "</small>"
        );
    };
})();