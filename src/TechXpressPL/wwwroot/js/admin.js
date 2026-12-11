
initDB();
applyTheme();

async function startAdmin() {
    document.getElementById("adminApp").classList.remove("d-none");
    document.getElementById("adminName").textContent = currentUser().name;
    document.getElementById("themeBtn").addEventListener("click", toggleTheme);
    applyTheme();

    const productModal = bootstrap.Modal.getOrCreateInstance(
        document.getElementById("productModal")
    );

    let adminProducts = [];
    let adminCategories = [];
    let adminOrders = [];
    let adminCustomers = [];

    // Helper for POST / PUT / PATCH requests to the Products API.
    async function sendApiRequest(url, method, data) {
        const options = {
            method: method,
            headers: {
                "Accept": "application/json",
                "Content-Type": "application/json"
            }
        };

        if (data !== undefined) {
            options.body = JSON.stringify(data);
        }

        const response = await fetch(url, options);

        if (!response.ok) {
            let message = "API request failed";

            try {
                const error = await response.json();
                message =
                    error.message ||
                    error.title ||
                    error.detail ||
                    message;
            } catch (_) {
                // Keep the default error message.
            }

            throw new Error(message);
        }

        if (response.status === 204) {
            return null;
        }

        const contentType = response.headers.get("content-type");

        if (contentType && contentType.includes("application/json")) {
            return await response.json();
        }

        return null;
    }

    // Safely read camelCase or PascalCase API properties.
    function getApiValue(obj, camelName, pascalName) {
        if (!obj) return undefined;

        if (obj[camelName] !== undefined) {
            return obj[camelName];
        }

        return obj[pascalName];
    }

    /* ---------- products API ---------- */

    async function loadAdminProducts() {
        try {
            const response = await Api.getProducts({
                page: 1,
                pageSize: 60
            });

            const products =
                Array.isArray(response)
                    ? response
                    : (response.items || response.Items || []);

            adminProducts = products.map(function (p) {
                return {
                    id: Number(getApiValue(p, "id", "Id")),
                    name: getApiValue(p, "name", "Name") || "",
                    brand: getApiValue(p, "brand", "Brand") || "",
                    cat: getApiValue(p, "categoryName", "CategoryName") || "",
                    categoryId: Number(
                        getApiValue(p, "categoryId", "CategoryId")
                    ),
                    price: Number(getApiValue(p, "price", "Price")) || 0,
                    stock: Number(
                        getApiValue(p, "stockQuantity", "StockQuantity")
                    ) || 0,
                    imageUrl: getApiValue(p, "imageUrl", "ImageUrl") || "",
                    desc: getApiValue(p, "description", "Description") || "",
                    icon: "📦",
                    old: 0,
                    badge: "",
                    specs: {},
                    isActive: getApiValue(p, "isActive", "IsActive") !== false
                };
            });

        } catch (error) {
            console.error(error);
            showToast("Failed to load products: " + error.message, "danger");
        }
    }

    async function loadAdminCategories() {
        try {
            const response = await fetch("/Admin/GetCategories", {
                headers: {
                    "Accept": "application/json"
                }
            });

            if (!response.ok) {
                throw new Error("Failed to load categories");
            }

            adminCategories = await response.json();

        } catch (error) {
            console.error(error);
            showToast("Failed to load categories", "danger");
        }
    }

    async function loadAdminOrders()
    {
        const response = await fetch("/api/orders/admin", {
            headers: {
                "Accept": "application/json"
            }
        });

        if (!response.ok) {
            throw new Error("Failed to load orders");
        }

        adminOrders = await response.json();
    }

    async function loadAdminCustomers() {
        const response = await fetch("/Admin/GetCustomers", {
            headers: {
                "Accept": "application/json"
            }
        });

        if (!response.ok) {
            throw new Error("Failed to load customers");
        }

        adminCustomers = await response.json();
    }

    async function updateAdminOrderStatus(orderId, newStatus) {
        const response = await fetch(
            "/api/orders/admin/" + encodeURIComponent(orderId) + "/status",
            {
                method: "PATCH",
                headers: {
                    "Accept": "application/json",
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({ status: newStatus })
            }
        );

        if (!response.ok) {
            let message = "Failed to update order status";

            try {
                const error = await response.json();
                message =
                    error.message ||
                    error.title ||
                    error.detail ||
                    message;
            } catch (_) {
                throw new Error("Failed to update order status");
            }

            throw new Error(message);
        }

        return true;
    }

    function loadCategoryDropdown() {
        document.getElementById("pCat").innerHTML =
            adminCategories.map(function (c) {
                return '<option value="' + esc(c.id) + '">' +
                    esc(c.name) +
                    '</option>';
            }).join("");
    }

    /* ---------- sections ---------- */

    function showSection() {
        let name = (location.hash || "#dashboard").slice(1);

        if (!document.getElementById("sec-" + name)) {
            name = "dashboard";
        }

        document.querySelectorAll(".admin-section").forEach(function (s) {
            s.classList.toggle("d-none", s.id !== "sec-" + name);
        });

        document.querySelectorAll(".admin-side a[data-section]").forEach(function (a) {
            a.classList.toggle("active", a.dataset.section === name);
        });
    }

    window.addEventListener("hashchange", showSection);

    /* ---------- dashboard ---------- */


    /* ---------- dashboard ---------- */

    function isRevenueOrder(order) {
        return (order.status || "").trim().toLowerCase() === "delivered";
    }

    function monthlyRevenue() {
        const months = [];
        const now = new Date();

        for (let i = 5; i >= 0; i--) {
            const d = new Date(
                now.getFullYear(),
                now.getMonth() - i,
                1
            );

            months.push({
                label: d.toLocaleString("en", { month: "short" }),
                year: d.getFullYear(),
                month: d.getMonth(),
                total: 0
            });
        }

        adminOrders
            .filter(isRevenueOrder)
            .forEach(function (o) {
                const date = new Date(o.orderDate);
                const total = Number(o.total) || 0;

                if (isNaN(date.getTime())) return;

                const month = months.find(function (m) {
                    return m.month === date.getMonth() &&
                        m.year === date.getFullYear();
                });

                if (month) {
                    month.total += total;
                }
            });

        return months;
    }

    function renderDashboard() {
        // Calculate total revenue from API orders
        const validOrders = adminOrders.filter(isRevenueOrder);

        const revenue = validOrders.reduce(function (sum, o) {
            return sum + (Number(o.total) || 0);
        }, 0);

        document.getElementById("kpiRevenue").textContent = money(revenue);

        document.getElementById("kpiOrders").textContent =
            adminOrders.length;

        document.getElementById("kpiCustomers").textContent =
            adminCustomers.length;

        document.getElementById("kpiLow").textContent =
            adminProducts.filter(function (p) {
                return p.stock <= 5;
            }).length;

        // Revenue chart
        const months = monthlyRevenue();

        const max = Math.max(
            1,
            ...months.map(function (m) {
                return m.total;
            })
        );

        document.getElementById("chartBars").innerHTML =
            months.map(function (m) {
                const height = m.total > 0
                    ? Math.max(5, Math.round(m.total / max * 140))
                    : 0;

                return `
                <div class="flex-fill text-center d-flex flex-column justify-content-end"
                     style="height:100%; min-width:0">

                    <small class="text-muted">
                        ${m.total > 0 ? money(m.total) : ""}
                    </small>

                    <div class="bar mx-auto"
                         style="height:${height}px; width:65%; min-height:${height > 0 ? 5 : 0}px">
                    </div>

                    <small>${m.label}</small>
                </div>
            `;
            }).join("");

        // Recent orders
            document.getElementById("recentOrders").innerHTML =
                adminOrders.slice(0, 5).map(function (o) {

                    return `
                    <div class="border-bottom py-2">
                        <strong>Order #${esc(o.id)}</strong>
                        <div>${esc(o.customerName || "Unknown")}</div>
                        <small class="text-muted">
                            ${fmtDate(o.orderDate)}
                        </small>
                        <div>${money(o.total)}</div>
                        ${statusBadge(o.status)}
                    </div>
            `;
            }).join("");
    }


    /* ---------- products ---------- */

    function stockColor(p) {
        return p.stock <= 0
            ? "danger"
            : (p.stock <= 5 ? "warning" : "success");
    }

    function renderProductsTable() {
        const text = document
            .getElementById("productSearch")
            .value.trim()
            .toLowerCase();

        document.getElementById("productsBody").innerHTML =
            adminProducts.filter(function (p) {
                return (p.name + " " + p.brand + " " + p.cat)
                    .toLowerCase()
                    .includes(text);
            }).map(function (p) {
                const inactiveLabel = p.isActive
                    ? ""
                    : ' <span class="badge text-bg-secondary">Inactive</span>';

                return '<tr><td>' +
                    esc(p.icon) + ' <strong>' +
                    esc(p.name) + '</strong>' +
                    inactiveLabel +
                    '</td><td>' + esc(p.cat) +
                    '</td><td>' + esc(p.brand) +
                    '</td><td><span class="badge text-bg-' +
                    stockColor(p) + '">' + p.stock +
                    '</span></td><td>' + money(p.price) +
                    '</td><td>' +
                    '<button class="btn btn-sm btn-link" data-edit="' +
                    p.id + '">Edit</button> ' +
                    '<button class="btn btn-sm btn-link text-danger" data-del="' +
                    p.id + '">Delete</button>' +
                    '</td></tr>';
            }).join("");
    }

    // Load full product details before editing.
    async function openProductForm(p) {
        let product = p;

        if (p && p.id) {
            try {
                const details = await Api.getProduct(p.id);

                product = {
                    ...p,
                    name: getApiValue(details, "name", "Name") || p.name,
                    brand: getApiValue(details, "brand", "Brand") || p.brand,
                    categoryId: Number(
                        getApiValue(details, "categoryId", "CategoryId") ||
                        p.categoryId
                    ),
                    price: Number(
                        getApiValue(details, "price", "Price") ?? p.price
                    ),
                    stock: Number(
                        getApiValue(details, "stockQuantity", "StockQuantity") ??
                        p.stock
                    ),
                    imageUrl:
                        getApiValue(details, "imageUrl", "ImageUrl") || p.imageUrl,
                    desc:
                        getApiValue(details, "description", "Description") || "",
                    isActive:
                        getApiValue(details, "isActive", "IsActive") !== false
                };

            } catch (error) {
                console.error(error);
                showToast("Could not load product details", "danger");
                return;
            }
        }

        document.getElementById("productModalTitle").textContent =
            product ? "Edit product" : "Add product";

        document.getElementById("pId").value =
            product ? product.id : "";

        document.getElementById("pName").value =
            product ? product.name : "";

        document.getElementById("pBrand").value =
            product ? product.brand : "";

        document.getElementById("pCat").value =
            product
                ? product.categoryId
                : (adminCategories.length > 0 ? adminCategories[0].id : "");

        document.getElementById("pPrice").value =
            product ? product.price : "";

        document.getElementById("pOld").value =
            product && product.old ? product.old : "";

        document.getElementById("pStock").value =
            product ? product.stock : "";

        document.getElementById("pIcon").value =
            product ? product.icon : "📦";

        document.getElementById("pBadge").value =
            product ? product.badge : "";

        document.getElementById("pDesc").value =
            product ? product.desc : "";

        document.getElementById("pSpecs").value =
            product
                ? Object.keys(product.specs || {}).map(function (k) {
                    return k + ": " + product.specs[k];
                }).join("\n")
                : "";

        document.getElementById("productForm").dataset.imageUrl =
            product ? (product.imageUrl || "") : "";

        document.getElementById("productForm").dataset.isActive =
            product ? String(product.isActive) : "true";

        document.querySelectorAll("#productForm .is-invalid").forEach(function (x) {
            x.classList.remove("is-invalid");
        });

        productModal.show();
    }

    document.getElementById("addProductBtn").addEventListener("click", function () {
        openProductForm(null);
    });

    document.getElementById("productSearch").addEventListener("input", renderProductsTable);

    document.getElementById("productsBody").addEventListener("click", async function (e) {
        const edit = e.target.closest("[data-edit]");
        const del = e.target.closest("[data-del]");

        if (edit) {
            const product = adminProducts.find(function (p) {
                return p.id === Number(edit.dataset.edit);
            });

            if (product) {
                await openProductForm(product);
            }
        }

        if (del && confirm("Deactivate this product?")) {
            try {
                await sendApiRequest(
                    "/api/products/" + encodeURIComponent(del.dataset.del) + "/active",
                    "PATCH",
                    { isActive: false }
                );

                await loadAdminProducts();
                renderAll();

                showToast("Product deactivated");

            } catch (error) {
                console.error(error);
                showToast("Failed to deactivate product: " + error.message, "danger");
            }
        }
    });

    document.getElementById("productForm").addEventListener("submit", async function (e) {
        e.preventDefault();

        const name = document.getElementById("pName");
        const brand = document.getElementById("pBrand");
        const price = document.getElementById("pPrice");
        const stock = document.getElementById("pStock");
        const category = document.getElementById("pCat");

        const bad = [
            setInvalid(name, name.value.trim() === ""),
            setInvalid(brand, brand.value.trim() === ""),
            setInvalid(price, !(Number(price.value) > 0)),
            setInvalid(stock, stock.value === "" || Number(stock.value) < 0),
            setInvalid(category, !(Number(category.value) > 0))
        ];

        if (bad.includes(true)) return;

        const specs = {};

        document.getElementById("pSpecs").value
            .split("\n")
            .forEach(function (line) {
                const i = line.indexOf(":");

                if (i > 0) {
                    specs[line.slice(0, i).trim()] =
                        line.slice(i + 1).trim();
                }
            });

        const id = Number(document.getElementById("pId").value) || 0;

        const payload = {
            name: name.value.trim(),
            description: document.getElementById("pDesc").value.trim(),
            price: Number(price.value),
            stockQuantity: Number(stock.value),
            brand: brand.value.trim(),
            imageUrl:
                document.getElementById("productForm").dataset.imageUrl || null,
            isActive:
                document.getElementById("productForm").dataset.isActive !== "false",
            categoryId: Number(category.value)
        };

        try {
            if (id) {
                await sendApiRequest(
                    "/api/products/" + encodeURIComponent(id),
                    "PUT",
                    payload
                );
            } else {
                await sendApiRequest(
                    "/api/products",
                    "POST",
                    payload
                );
            }

            productModal.hide();

            await loadAdminProducts();

            renderAll();

            showToast("✓ Product saved");

        } catch (error) {
            console.error(error);
            showToast("Failed to save product: " + error.message, "danger");
        }
    });

    /* ---------- categories + brands ---------- */

    function renderCategoriesBrands() {
        const list = adminProducts;

        document.getElementById("categoriesBody").innerHTML =
            adminCategories.map(function (c) {
                return '<tr><td>' +
                    (c.icon || "📁") + " " + esc(c.name) +
                    '</td><td>' +
                    list.filter(function (p) {
                        return Number(p.categoryId) === Number(c.id);
                    }).length +
                    '</td></tr>';
            }).join("");

        const counts = {};

        list.forEach(function (p) {
            counts[p.brand] = (counts[p.brand] || 0) + 1;
        });

        document.getElementById("brandsBody").innerHTML =
            Object.keys(counts).sort().map(function (b) {
                return '<tr><td>' + esc(b) +
                    '</td><td>' + counts[b] +
                    '</td></tr>';
            }).join("");
    }

    /* ---------- orders ---------- */

    function renderOrdersTable() {
        const statuses = [
            "Processing",
            "Shipped",
            "Delivered",
            "Cancelled"
        ];

        document.getElementById("ordersBody").innerHTML =
            adminOrders.map(function (o) {
                return '<tr><td><strong>#' + esc(o.id) +
                    '</strong></td><td>' +
                    esc(o.customerName || "Unknown") +
                    '</td><td>' + fmtDate(o.orderDate) +
                    '</td><td>' + money(o.total) +
                    '</td><td><select class="form-select form-select-sm status-select" data-id="' +
                    esc(o.id) +
                    '" style="width:140px">' +
                    statuses.map(function (s) {
                        return '<option ' +
                            (s === o.status ? "selected" : "") +
                            '>' + s + '</option>';
                    }).join("") +
                    '</select></td>' +
                    '<td><button class="btn btn-sm btn-outline-primary" data-view="' +
                    esc(o.id) +
                    '">Details</button></td></tr>';
            }).join("");
    }

    document.getElementById("ordersBody").addEventListener(
        "change",
        async function (e) {
            if (!e.target.classList.contains("status-select")) return;

            const select = e.target;
            const id = select.dataset.id;

            const order = adminOrders.find(function (o) {
                return Number(o.id) === Number(id);
            });

            if (!order) return;

            const oldStatus = order.status;
            const newStatus = select.value;

            if (oldStatus === newStatus) return;

            select.disabled = true;

            try {
                await updateAdminOrderStatus(id, newStatus);

                await loadAdminOrders();

                renderOrdersTable();
                showToast("Order status updated");

            } catch (error) {
                console.error(error);

                select.value = oldStatus;

                showToast(error.message, "danger");

            } finally {
                select.disabled = false;
            }
        }
    );

    document.getElementById("ordersBody").addEventListener(
        "click",
        async function (e) {
            const v = e.target.closest("[data-view]");

            if (!v) return;

            const orderId = Number(v.dataset.view);

            const order = adminOrders.find(function (o) {
                return Number(o.id) === orderId;
            });

            if (!order) {
                showToast("Order not found", "danger");
                return;
            }

            const modalBody = document.getElementById("orderModalBody");

            modalBody.innerHTML = `
            <div class="mb-3">
                <strong>Order ID:</strong> #${esc(order.id)}
            </div>
            <div class="mb-3">
                <strong>Customer:</strong> ${esc(order.customerName || "Unknown")}
            </div>
            <div class="mb-3">
                <strong>Order Date:</strong> ${fmtDate(order.orderDate)}
            </div>
            <div class="mb-3">
                <strong>Status:</strong> ${esc(order.status)}
            </div>
            <div class="mb-3">
                <strong>Total:</strong> ${money(order.total)}
            </div>
            <hr>
            <h6>Order Items</h6>
            ${Array.isArray(order.items) && order.items.length
                    ? `<ul>
                        ${order.items.map(function (item) {
                        return `<li>
                                ${esc(item.productName || item.name || "Product")}
                                - Quantity: ${esc(item.quantity)}
                            </li>`;
                    }).join("")}
                    </ul>`
                    : "<p>No order items available.</p>"
                }
        `;

            bootstrap.Modal.getOrCreateInstance(
                document.getElementById("orderModal")
            ).show();
        }
    );

    /* ---------- customers ---------- */

    function renderCustomers() {
        document.getElementById("customersBody").innerHTML =
            adminCustomers.map(function (c) {
                const u = getApiValue(c, "user", "User") || {};

                return '<tr>' +
                    '<td>' + esc(getApiValue(u, "fullName", "FullName") || "-") + '</td>' +
                    '<td>' + esc(getApiValue(u, "email", "Email") || "-") + '</td>' +
                    '<td>' + esc(getApiValue(u, "phoneNumber", "PhoneNumber") || "-") + '</td>' +
                    '<td>' + (getApiValue(c, "orderCount", "OrderCount") || 0) + '</td>' +
                    '<td>' + money(getApiValue(c, "totalSpent", "TotalSpent") || 0) + '</td>' +
                    '</tr>';
            }).join("");
    }

    /* ---------- stock ---------- */

    function renderStock() {
        const lowOnly = document.getElementById("lowOnly").checked;

        document.getElementById("stockBody").innerHTML =
            adminProducts
                .filter(function (p) {
                    return !lowOnly || p.stock <= 5;
                })
                .map(function (p) {
                    return '<tr><td>' +
                        esc(p.icon) + " " + esc(p.name) +
                        '</td><td>' + stockBadge(p) +
                        '</td><td><input type="number" min="0" class="form-control form-control-sm stock-input" id="stock' +
                        p.id + '" value="' + p.stock +
                        '"></td><td><button class="btn btn-sm btn-primary" data-save="' +
                        p.id + '">Save</button></td></tr>';
                }).join("");
    }

    document.getElementById("lowOnly").addEventListener("change", renderStock);

    document.getElementById("stockBody").addEventListener("click", async function (e) {
        const s = e.target.closest("[data-save]");

        if (!s) return;

        const p = adminProducts.find(function (product) {
            return product.id === Number(s.dataset.save);
        });

        if (!p) return;

        const newStock = Number(
            document.getElementById("stock" + p.id).value
        );

        if (!Number.isInteger(newStock) || newStock < 0) {
            showToast("Please enter a valid stock quantity", "danger");
            return;
        }

        try {
            const details = await Api.getProduct(p.id);

            const payload = {
                name: getApiValue(details, "name", "Name"),
                description:
                    getApiValue(details, "description", "Description") || "",
                price: Number(
                    getApiValue(details, "price", "Price")
                ),
                stockQuantity: newStock,
                brand: getApiValue(details, "brand", "Brand"),
                imageUrl:
                    getApiValue(details, "imageUrl", "ImageUrl") || null,
                isActive:
                    getApiValue(details, "isActive", "IsActive") !== false,
                categoryId: Number(
                    getApiValue(details, "categoryId", "CategoryId")
                )
            };

            await sendApiRequest(
                "/api/products/" + encodeURIComponent(p.id),
                "PUT",
                payload
            );

            await loadAdminProducts();
            renderAll();

            showToast("✓ Stock updated");

        } catch (error) {
            console.error(error);
            showToast("Failed to update stock: " + error.message, "danger");
        }
    });

    /* ---------- render all ---------- */

    function renderAll() {
        renderDashboard();
        renderProductsTable();
        renderCategoriesBrands();
        renderOrdersTable();
        renderCustomers();
        renderStock();
    }

    // Load API products and categories before rendering.
    await Promise.all([
        loadAdminProducts(),
        loadAdminCategories(),
        loadAdminOrders(),
        loadAdminCustomers()
        
    ]);

    loadCategoryDropdown();

    renderAll();
    showSection();
}

if (requireAdmin()) {
    startAdmin().catch(function (error) {
        console.error("Admin initialization failed:", error);
        showToast("Failed to initialize admin dashboard", "danger");
    });

    renderFooter("footer");
    setupBackToTop();
}
