<<<<<<< HEAD
/* =====================================================================
   api-client.js
   Talks to the real backend (/api/products, /api/categories).
   Must be loaded AFTER store.js / layout.js (it uses CATEGORIES and DB).
   ===================================================================== */

const Api = (function () {
  async function request(url) {
    const res = await fetch(url, { headers: { "Accept": "application/json" } });
    if (!res.ok) {
      let message = "Request failed (" + res.status + ")";
      try {
        const body = await res.json();
        if (body && body.message) message = body.message;
      } catch (e) { /* response had no JSON body */ }
      const err = new Error(message);
      err.status = res.status;
      throw err;
    }
    return res.status === 204 ? null : res.json();
  }

  // Builds ?a=1&b=2&b=3 and skips empty values. Arrays repeat the key (brands=a&brands=b).
  function qs(params) {
    const q = new URLSearchParams();
    Object.keys(params || {}).forEach(function (key) {
      const v = params[key];
      if (v === null || v === undefined || v === "" || v === false) return;
      if (Array.isArray(v)) v.forEach(function (x) { q.append(key, x); });
      else q.append(key, v);
    });
    const s = q.toString();
    return s ? "?" + s : "";
  }

  return {
    getProducts: function (params) { return request("/api/products" + qs(params)); },
    getFacets: function (params) { return request("/api/products/facets" + qs(params)); },
    getProduct: function (id) { return request("/api/products/" + encodeURIComponent(id)); },
    getProductsByIds: function (ids) { return request("/api/products/by-ids" + qs({ ids: ids })); },
    getCategories: function () { return request("/api/categories"); }
  };
})();

/* API product -> the product shape the existing UI (productCard, details, cart) already understands. */
function toUiProduct(d) {
  const cat = CATEGORIES.find(function (c) { return c.name === d.categoryName; });
  return {
    id: d.id,
    name: d.name,
    brand: d.brand,
    cat: d.categoryName,
    categoryId: d.categoryId,
    price: d.price,
    old: 0,                       // the database has no "old price" column yet
    icon: cat ? cat.icon : "📦",
    stock: d.stockQuantity,
    badge: "",
    desc: d.description || "",
    specs: {},                    // the database has no specs column yet
    imageUrl: d.imageUrl || ""
  };
}

/* TEMPORARY BRIDGE
   Cart, wishlist and compare still read products from localStorage (getProduct).
   Every product the catalog/details pages receive from the API is copied there so those
   features keep working. Remove this once cart/wishlist/compare use the API too. */
function cacheProducts(list) {
  try {
    const byId = new Map(getProducts().map(function (p) { return [p.id, p]; }));
    list.forEach(function (p) { byId.set(p.id, p); });
    DB.write("tx_products", Array.from(byId.values()));
  } catch (e) { /* storage full or blocked: the page still works, cart just won't see new items */ }
}
=======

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
>>>>>>> origin/feature/admin-dashboard
