initPage();

function startAccount() {
    const sections = ["dashboard", "profile", "orders", "addresses", "password"];
    let pendingPhoto = null;
    let myOrders = [];

    function paintPhoto(user) {
        const el = document.getElementById("profPhotoPreview");
        if (!el) return;

        const src = pendingPhoto !== null ? pendingPhoto : (user.photo || "");

        if (src) {
            el.classList.add("has-photo");
            el.style.backgroundImage = "url('" + src.replace(/'/g, "") + "')";
            el.textContent = "";
        } else {
            el.classList.remove("has-photo");
            el.style.backgroundImage = "";
            el.textContent = (user.name || "?").charAt(0).toUpperCase();
        }
    }

    function compressPhoto(file, done) {
        if (!file || file.type.indexOf("image/") !== 0) {
            showToast("Please choose an image file", "warning");
            return;
        }

        const img = new Image();
        const url = URL.createObjectURL(file);

        img.onload = function () {
            const canvas = document.createElement("canvas");
            const size = 240;

            canvas.width = size;
            canvas.height = size;

            const ctx = canvas.getContext("2d");
            const min = Math.min(img.width, img.height);

            ctx.drawImage(
                img,
                (img.width - min) / 2,
                (img.height - min) / 2,
                min,
                min,
                0,
                0,
                size,
                size
            );

            URL.revokeObjectURL(url);
            done(canvas.toDataURL("image/jpeg", 0.82));
        };

        img.onerror = function () {
            URL.revokeObjectURL(url);
            showToast("Could not read that image", "danger");
        };

        img.src = url;
    }

    function renderAll() {
        const user = currentUser();
        const orders = myOrders;

        // dashboard
        document.getElementById("userName").textContent =
            user.name.split(" ")[0];

        document.getElementById("statOrders").textContent = orders.length;
        document.getElementById("statWish").textContent = getWishlist().length;
        document.getElementById("statAddr").textContent =
            (user.addresses || []).length;

        document.getElementById("recentOrders").innerHTML =
            orders.slice(0, 3).map(function (o) {
                return '<tr><td><strong>#' + esc(o.id) +
                    '</strong></td><td>' + fmtDate(o.date) +
                    '</td><td>' + statusBadge(o.status) +
                    '</td><td>' + money(o.total) + '</td></tr>';
            }).join("") ||
            '<tr><td colspan="4" class="text-muted">No orders yet</td></tr>';

        const def = (user.addresses || []).find(function (a) {
            return a.isDefault;
        });

        document.getElementById("defaultAddress").textContent =
            def ? def.street + ", " + def.city : "No saved address yet";


        // profile
        // Full name, email and phone are loaded from ProfileViewModel.
        // Do not overwrite server data using localStorage.


        // orders
        document.getElementById("ordersBody").innerHTML =
            orders.map(function (o) {
                return '<tr><td><strong>#' + esc(o.id) +
                    '</strong></td><td>' + fmtDate(o.date) +
                    '</td><td>' + statusBadge(o.status) +
                    '</td><td>' + money(o.total) +
                    '</td><td class="text-end">' +
                    '<button class="btn btn-sm btn-outline-primary" data-view="' +
                    esc(o.id) + '">Details</button> ' +
                    (o.status === "Processing"
                        ? '<button class="btn btn-sm btn-outline-danger" data-cancel="' +
                        esc(o.id) + '">Cancel</button>'
                        : '') +
                    '</td></tr>';
            }).join("");

        document.getElementById("noOrders").classList.toggle(
            "d-none",
            orders.length > 0
        );


        // addresses
        document.getElementById("addressList").innerHTML =
            (user.addresses || []).map(function (a) {
                return '<div class="col-md-6"><div class="tx-card h-100">' +
                    '<div class="d-flex justify-content-between"><strong>' +
                    esc(a.label || "Address") + '</strong>' +
                    (a.isDefault
                        ? '<span class="badge text-bg-primary">Default</span>'
                        : '') +
                    '</div>' +
                    '<div class="text-muted small my-2">' +
                    esc(a.street) + ', ' + esc(a.city) + '<br>' +
                    esc(a.phone) + '</div>' +
                    (a.isDefault
                        ? ''
                        : '<button class="btn btn-sm btn-outline-primary" data-default="' +
                        a.id + '">Make default</button> ') +
                    '<button class="btn btn-sm btn-outline-danger" data-delete="' +
                    a.id + '">Delete</button></div></div>';
            }).join("") ||
            '<div class="col-12"><p class="text-muted">No saved addresses yet.</p></div>';
    }


    // sections by #hash
    function showSection() {
        let name = (location.hash || "#dashboard").slice(1);

        if (!sections.includes(name))
            name = "dashboard";

        document.querySelectorAll(".acc-section").forEach(function (s) {
            s.classList.toggle("d-none", s.id !== "sec-" + name);
        });

        document.querySelectorAll("#accountMenu a[data-section]").forEach(function (a) {
            a.classList.toggle("active", a.dataset.section === name);
        });

        renderPageTrail();
    }

    window.addEventListener("hashchange", showSection);


    // profile photo - still local until backend photo upload is implemented
    document.getElementById("profPhoto").addEventListener("change", function () {
        const file = this.files && this.files[0];

        if (!file)
            return;

        compressPhoto(file, function (data) {
            pendingPhoto = data;
            paintPhoto({ name: document.getElementById("profName").value });
        });
    });

    document.getElementById("removePhotoBtn").addEventListener("click", function () {
        pendingPhoto = "";
        document.getElementById("profPhoto").value = "";

        paintPhoto({
            name: document.getElementById("profName").value
        });
    });


    // profile - submit to AccountController
    document.getElementById("profileForm").addEventListener("submit", function (e) {
        const name = document.getElementById("profName");

        const isInvalid = setInvalid(
            name,
            name.value.trim() === ""
        );

        if (isInvalid) {
            e.preventDefault();
            return;
        }

        // Allow normal form submission to AccountController.
    });


    // orders: details + cancel
    document.getElementById("ordersBody").addEventListener("click", function (e) {
        const view = e.target.closest("[data-view]");
        const cancel = e.target.closest("[data-cancel]");

        if (view) {
            document.getElementById("orderModalBody").innerHTML =
                orderDetailsHtml(myOrders.find(function (o) { return o.id === view.dataset.view; }));

            bootstrap.Modal.getOrCreateInstance(
                document.getElementById("orderModal")
            ).show();
        }

        if (cancel && confirm("Cancel this order?")) {
            const target = myOrders.find(function (o) { return o.id === cancel.dataset.cancel; });
            if (!target) return;
            Api.cancelOrder(target.orderId)
                .then(function () { showToast("Order cancelled", "warning"); return loadOrders(); })
                .catch(function (err) { showToast(err.message || "Could not cancel the order", "danger"); });
        }
    });


    // addresses
    document.getElementById("addressForm").addEventListener("submit", function (e) {
        e.preventDefault();

        const street = document.getElementById("addrStreet");
        const city = document.getElementById("addrCity");

        const bad = [
            setInvalid(street, street.value.trim() === ""),
            setInvalid(city, city.value.trim() === "")
        ];

        if (bad.includes(true))
            return;

        const user = currentUser();
        const list = user.addresses || [];

        const nextId = list.reduce(function (m, a) {
            return Math.max(m, a.id);
        }, 0) + 1;

        list.push({
            id: nextId,
            label: document.getElementById("addrLabel").value.trim() || "Address",
            street: street.value.trim(),
            city: city.value.trim(),
            phone: document.getElementById("addrPhone").value.trim(),
            isDefault: list.length === 0
        });

        updateUser(user.email, { addresses: list });

        this.reset();
        renderAll();
        showToast("✓ Address saved");
    });

    document.getElementById("addressList").addEventListener("click", function (e) {
        const user = currentUser();
        let list = user.addresses || [];

        const def = e.target.closest("[data-default]");
        const del = e.target.closest("[data-delete]");

        if (def) {
            list.forEach(function (a) {
                a.isDefault = String(a.id) === def.dataset.default;
            });
        }

        if (del) {
            list = list.filter(function (a) {
                return String(a.id) !== del.dataset.delete;
            });

            if (list.length && !list.some(function (a) {
                return a.isDefault;
            })) {
                list[0].isDefault = true;
            }
        }

        if (def || del) {
            updateUser(user.email, { addresses: list });
            renderAll();
        }
    });


    // password - still local until backend password change is implemented
    document.getElementById("passForm").addEventListener("submit", function (e) {
        e.preventDefault();

        const cur = document.getElementById("curPass");
        const n1 = document.getElementById("newPass");
        const n2 = document.getElementById("newPass2");

        const bad = [
            setInvalid(cur, cur.value !== currentUser().password),
            setInvalid(n1, n1.value.length < 6),
            setInvalid(n2, n2.value !== n1.value)
        ];

        if (bad.includes(true))
            return;

        updateUser(currentUser().email, { password: n1.value });

        this.reset();
        showToast("✓ Password updated");
    });


    renderAll();

    async function loadOrders() {
        try { myOrders = (await Api.getOrders()).map(function (o) { return toUiOrder(o); }); }
        catch (e) { myOrders = []; showToast("Could not load your orders", "danger"); }
        renderAll();
    }
    loadOrders();

    showSection();
}

if (requireLogin())
    startAccount();