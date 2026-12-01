
/* =====================================================================
   product-details.js
   Product details page with 4 empty image placeholders
   ===================================================================== */

   initPage();

   const productId = Number(new URLSearchParams(location.search).get("id"));
   const product = getProduct(productId);
   
   if (!product) {
     document.getElementById("detailsBox").innerHTML =
       '<div class="tx-card text-center"><h4>Product not found</h4><a href="catalog.html" class="btn btn-primary mt-2">Back to catalog</a></div>';
   } else {
     document.title = product.name + " - TechXpress";
   
     renderPageTrail([
       { label: product.cat, href: "catalog.html?cat=" + product.cat },
       { label: product.name }
     ]);
   
     document.getElementById("productName").textContent = product.name;
     document.getElementById("productBrand").textContent = product.brand;
     document.getElementById("productPrice").textContent = money(product.price);
     document.getElementById("oldPrice").textContent = product.old ? money(product.old) : "";
     document.getElementById("productDesc").textContent = product.desc || "";
   
     // Main product image
     document.getElementById("mainImg").innerHTML = productArt(product);
     document.getElementById("mainImg").setAttribute("aria-label", product.name);
   
     // Discount badge
     const dBadge = document.getElementById("discountBadge");
     dBadge.textContent = product.badge;
     dBadge.classList.toggle("d-none", !product.badge);
   
     // Four empty image placeholders
     document.getElementById("thumbs").innerHTML = Array.from(
       { length: 4 },
       function (_, index) {
         return `
           <button
             type="button"
             class="product-gallery-thumb"
             aria-label="Product image ${index + 1}"
             title="Image ${index + 1}"
           >
             <span>+</span>
           </button>
         `;
       }
     ).join("");
   
     // Stock status
     const sBadge = document.getElementById("stockBadge");
     const st = stockStatus(product);
   
     sBadge.className =
       "badge text-bg-" +
       (st === "out" ? "danger" : st === "low" ? "warning" : "success");
   
     sBadge.textContent =
       st === "out"
         ? "Out of stock"
         : st === "low"
           ? "Only " + product.stock + " left"
           : "In stock · ships in 24h";
   
     if (st === "out") {
       document.getElementById("addToCartBtn").disabled = true;
       document.getElementById("buyNowBtn").disabled = true;
     }
   
     // Product specifications
     document.getElementById("specsBody").innerHTML =
       Object.keys(product.specs || {}).map(function (k) {
         return (
           '<tr><td class="text-muted">' +
           esc(k) +
           '</td><td><strong>' +
           esc(product.specs[k]) +
           "</strong></td></tr>"
         );
       }).join("") ||
       '<tr><td class="text-muted">No specifications yet</td></tr>';
   
     // Quantity controls
     let qty = 1;
   
     document.getElementById("qtyPlus").addEventListener("click", function () {
       if (qty < product.stock) qty++;
       document.getElementById("qtyInput").value = qty;
     });
   
     document.getElementById("qtyMinus").addEventListener("click", function () {
       if (qty > 1) qty--;
       document.getElementById("qtyInput").value = qty;
     });
   
     // Add to cart
     document.getElementById("addToCartBtn").addEventListener("click", function () {
       if (!addToCart(product.id, qty)) {
         showToast("Requested quantity is not available", "warning");
         return;
       }
   
       refreshCounts();
       showToast("✓ Added " + qty + " to cart");
     });
   
     // Buy now
     document.getElementById("buyNowBtn").addEventListener("click", function () {
       if (!addToCart(product.id, qty)) {
         showToast("Requested quantity is not available", "warning");
         return;
       }
   
       location.href = "checkout.html";
     });
   
     // Wishlist
     const wishBtn = document.getElementById("wishBtn");
   
     wishBtn.textContent = inWishlist(product.id) ? "♥" : "♡";
     wishBtn.setAttribute(
       "aria-label",
       inWishlist(product.id) ? "Remove from wishlist" : "Add to wishlist"
     );
   
     wishBtn.addEventListener("click", function () {
       if (!currentUser()) {
         showToast("Please sign in to use your wishlist", "info");
         setTimeout(requireLogin, 900);
         return;
       }
   
       const on = toggleWishlist(product.id);
   
       wishBtn.textContent = on ? "♥" : "♡";
       wishBtn.setAttribute(
         "aria-label",
         on ? "Remove from wishlist" : "Add to wishlist"
       );
   
       refreshCounts();
       showToast(on ? "Added to wishlist" : "Removed from wishlist", "info");
     });
   
     // Compare
     const cmpLink = document.getElementById("compareLink");
   
     function updateCompareLink() {
       cmpLink.textContent =
         getCompare().indexOf(product.id) !== -1
           ? "✓ In compare (open compare page)"
           : "+ Add to compare";
     }
   
     updateCompareLink();
   
     cmpLink.addEventListener("click", function (e) {
       e.preventDefault();
   
       if (getCompare().indexOf(product.id) !== -1) {
         location.href = "compare.html";
         return;
       }
   
       const r = toggleCompare(product.id);
   
       if (r.full) {
         showToast("You can compare up to 3 products", "warning");
         return;
       }
   
       refreshCounts();
       updateCompareLink();
       showToast("Added to compare", "info");
     });
   
     // Related products: same category first
     const others = getProducts().filter(function (p) {
       return p.id !== product.id;
     });
   
     const same = others.filter(function (p) {
       return p.cat === product.cat;
     });
   
     const related = same
       .concat(
         others.filter(function (p) {
           return p.cat !== product.cat;
         })
       )
       .slice(0, 4);
   
     renderProducts(related, "related");
   }
   