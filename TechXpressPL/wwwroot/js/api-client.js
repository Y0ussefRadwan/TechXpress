
const Api = (function () {
    async function request(url, options = {}) {
        const res = await fetch(url, {
            ...options,
            headers: {
                "Accept": "application/json",
                ...(options.body ? { "Content-Type": "application/json" } : {}),
                ...options.headers
            }
        });

        if (!res.ok) {
            let message = "Request failed (" + res.status + ")";

            try {
                const body = await res.json();
                if (body && body.message) message = body.message;
                else if (body && body.title) message = body.title;
                else if (body && body.errors) {
                    message = Object.values(body.errors).flat().join("\n");
                }
            } catch (e) {
                // Response had no JSON body
            }

            const err = new Error(message);
            err.status = res.status;
            throw err;
        }

        return res.status === 204 ? null : res.json();
    }

    function qs(params) {
        const q = new URLSearchParams();

        Object.keys(params || {}).forEach(function (key) {
            const v = params[key];

            if (v === null || v === undefined || v === "" || v === false) return;

            if (Array.isArray(v)) {
                v.forEach(function (x) { q.append(key, x); });
            } else {
                q.append(key, v);
            }
        });

        const s = q.toString();
        return s ? "?" + s : "";
    }

    return {
        // Read
        getProducts: function (params) {
            return request("/api/products" + qs(params));
        },

        getFacets: function (params) {
            return request("/api/products/facets" + qs(params));
        },

        getProduct: function (id) {
            return request("/api/products/" + encodeURIComponent(id));
        },

        getProductsByIds: function (ids) {
            return request("/api/products/by-ids" + qs({ ids: ids }));
        },

        getCategories: function () {
            return request("/api/categories");
        },

        // Create
        createProduct: function (product) {
            return request("/api/products", {
                method: "POST",
                body: JSON.stringify(product)
            });
        },

        // Update
        updateProduct: function (id, product) {
            return request("/api/products/" + encodeURIComponent(id), {
                method: "PUT",
                body: JSON.stringify(product)
            });
        },

        // Activate / deactivate
        setProductActive: function (id, isActive) {
            return request("/api/products/" + encodeURIComponent(id) + "/active", {
                method: "PATCH",
                body: JSON.stringify({ isActive: isActive })
            });
        }
    };
})();

/* API product -> existing UI shape */
function toUiProduct(d) {
    const cat = CATEGORIES.find(function (c) {
        return c.name === d.categoryName;
    });

    return {
        id: d.id,
        name: d.name,
        brand: d.brand,
        cat: d.categoryName,
        categoryId: d.categoryId,
        price: d.price,
        old: 0,
        icon: cat ? cat.icon : "📦",
        stock: d.stockQuantity,
        badge: "",
        desc: d.description || "",
        specs: {},
        imageUrl: d.imageUrl || "",
        isActive: d.isActive
    };
}

/* Temporary bridge for cart / wishlist / compare */
function cacheProducts(list) {
    try {
        const byId = new Map(
            getProducts().map(function (p) {
                return [p.id, p];
            })
        );

        list.forEach(function (p) {
            byId.set(p.id, p);
        });

        DB.write("tx_products", Array.from(byId.values()));
    } catch (e) {
        // Storage unavailable
    }
}
