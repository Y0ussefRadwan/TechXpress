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

    // ADDED: Helper for POST / PUT / PATCH requests to the Products API.
    // Api.getProducts and Api.getProduct already handle GET requests.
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

    // ADDED: Safely read camelCase or PascalCase API properties.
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
            // CHANGED: Api.getProducts already returns parsed JSON.
            // ProductService has a maximum page size of 60.
            const response = await Api.getProducts({
                page: 1,
                pageSize: 60
            });

            // CHANGED: Do not call response.json() here.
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
            // KEPT: Existing Admin categories endpoint.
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

    function loadCategoryDropdown() {
        // CHANGED: Category option value must be CategoryId.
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

    // KEPT: Dashboard still uses the existing localStorage orders.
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

        getAllOrders()
            .filter(function (o) {
                return o.status !== "Cancelled";
            })
            .forEach(function (o) {
                const d = new Date(o.date);

                const m = months.find(function (x) {
                    return x.month === d.getMonth() &&
                        x.year === d.getFullYear();
                });

                if (m) {
                    m.total += o.total;
                }
            });

        return months;
    }

    function renderDashboard() {
        const orders = getAllOrders();

        const revenue = orders
            .filter(function (o) {
                return o.status !== "Cancelled";
            })
            .reduce(function (s, o) {
                return s + o.total;
            }, 0);

        document.getElementById("kpiRevenue").textContent = money(revenue);
        document.getElementById("kpiOrders").textContent = orders.length;

        document.getElementById("kpiCustomers").textContent =
            getUsers().filter(function (u) {
                return u.role === "customer";
            }).length;

        // CHANGED: Low-stock count now comes from API-loaded products.
        document.getElementById("kpiLow").textContent =
            adminProducts.filter(function (p) {
                return p.stock <= 5;
            }).length;

        const months = monthlyRevenue();

        const max = Math.max(
            1,
            ...months.map(function (m) {
                return m.total;
            })
        );

        document.getElementById("chartBars").innerHTML =
            months.map(function (m) {
                return '<div class="flex-fill text-center d-flex flex-column justify-content-end" style="height:100%">' +
                    '<small class="text-muted">' +
                    (m.total ? money(m.total) : "") +
                    '</small>' +
                    '<div class="bar" style="height:' +
                    Math.max(3, Math.round(m.total / max * 140)) +
                    'px"></div>' +
                    '<small>' + m.label + '</small>' +
                    '</div>';
            }).join("");

        document.getElementById("recentOrders").innerHTML =
            orders.slice(0, 5).map(function (o) {
                return '<div class="d-flex justify-content-between border-bottom py-2">' +
                    '<div><strong>#' + esc(o.id) + '</strong><br>' +
                    '<small class="text-muted">' + money(o.total) + '</small></div>' +
                    '<span class="align-self-center">' +
                    statusBadge(o.status) +
                    '</span></div>';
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
                // ADDED: Show inactive products clearly if returned by the API.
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

    // CHANGED: Load full product details before editing.
    // This prevents missing fields in the list DTO from being overwritten.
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

        // CHANGED: Use the category ID, not category name.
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

        // CHANGED: Keep the existing image URL in memory.
        // No Razor change is required for this.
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
                // CHANGED: Soft delete using the existing PATCH endpoint.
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
            // ADDED: CategoryId is required by ProductSaveDto.
            setInvalid(category, !(Number(category.value) > 0))
        ];

        if (bad.includes(true)) return;

        // KEPT: Parse specifications for the existing UI.
        // ProductSaveDto does not currently store specifications.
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

        // CHANGED: Build payload according to ProductSaveDto.
        // Old price, icon, badge and specs are not database fields in this DTO.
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
                // CHANGED: Update product in SQL through the API.
                await sendApiRequest(
                    "/api/products/" + encodeURIComponent(id),
                    "PUT",
                    payload
                );
            } else {
                // CHANGED: Create product in SQL through the API.
                await sendApiRequest(
                    "/api/products",
                    "POST",
                    payload
                );
            }

            productModal.hide();

            // CHANGED: Reload products from the API after saving.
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
                        // CHANGED: Compare category IDs as numbers.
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

    // KEPT: Orders still use the existing localStorage functions.
    function renderOrdersTable() {
        const users = getUsers();
        const statuses = [
            "Processing",
            "Shipped",
            "Delivered",
            "Cancelled"
        ];

        document.getElementById("ordersBody").innerHTML =
            getAllOrders().map(function (o) {
                const u = users.find(function (x) {
                    return x.email === o.email;
                });

                return '<tr><td><strong>#' + esc(o.id) +
                    '</strong></td><td>' +
                    esc(u ? u.name : o.email) +
                    '<br><small class="text-muted">' +
                    esc(o.email) +
                    '</small></td>' +
                    '<td>' + fmtDate(o.date) + '</td>' +
                    '<td>' + money(o.total) + '</td>' +
                    '<td><select class="form-select form-select-sm status-select" data-id="' +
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

    document.getElementById("ordersBody").addEventListener("change", function (e) {
        if (!e.target.classList.contains("status-select")) return;

        updateOrderStatus(e.target.dataset.id, e.target.value);
        renderAll();
        showToast("✓ Order status updated");
    });

    document.getElementById("ordersBody").addEventListener("click", function (e) {
        const v = e.target.closest("[data-view]");

        if (!v) return;

        document.getElementById("orderModalBody").innerHTML =
            orderDetailsHtml(getOrder(v.dataset.view));

        bootstrap.Modal.getOrCreateInstance(
            document.getElementById("orderModal")
        ).show();
    });

    /* ---------- customers ---------- */

    // KEPT: Customers still use the existing localStorage functions.
    function renderCustomers() {
        const orders = getAllOrders();

        document.getElementById("customersBody").innerHTML =
            getUsers()
                .filter(function (u) {
                    return u.role === "customer";
                })
                .map(function (u) {
                    const mine = orders.filter(function (o) {
                        return o.email === u.email;
                    });

                    const spent = mine
                        .filter(function (o) {
                            return o.status !== "Cancelled";
                        })
                        .reduce(function (s, o) {
                            return s + o.total;
                        }, 0);

                    return '<tr><td>' + esc(u.name) +
                        '</td><td>' + esc(u.email) +
                        '</td><td>' + esc(u.phone || "-") +
                        '</td><td>' + mine.length +
                        '</td><td>' + money(spent) +
                        '</td></tr>';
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
            // CHANGED: Get the full product first.
            // Product list DTO may not contain every field required by ProductSaveDto.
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

            // CHANGED: Update stock through the existing PUT endpoint.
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

    // CHANGED: Load API products and existing Admin categories before rendering.
    await Promise.all([
        loadAdminProducts(),
        loadAdminCategories()
    ]);

    loadCategoryDropdown();

    renderAll();
    showSection();
}

if (requireAdmin()) {
    startAdmin();
    renderFooter("footer");
    setupBackToTop();
}