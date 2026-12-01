
Demo : https://techxpressoriginal.vercel.app/

TechXpress - front-end (HTML + CSS + JavaScript + Bootstrap)
============================================================
Open index.html in the browser (or use VS Code Live Server).

Pages
  index.html            Home
  catalog.html          Catalog (?cat=Laptops  ?q=search  ?deals=1)
  product-details.html  Product details (?id=1)
  cart.html             Shopping cart
  checkout.html         Checkout (4 steps)
  login.html / register.html / forgot-password.html
  account.html          Dashboard, profile, orders, addresses, password
  wishlist.html / compare.html
  support.html          Shipping, returns, contact
  admin.html            Admin panel (products, orders, customers, stock)

Demo accounts
  Customer: user@techxpress.com / 123456
  Admin:    admin@techxpress.com / admin123

Shared files
  css/style.css   colors and shared styles
  js/store.js     the FAKE BACKEND (localStorage). Replace each function with fetch() calls later.
  js/layout.js    navbar, footer, product card, toast, page guards

To reset all demo data: open the browser console and run  localStorage.clear()

Enhanced edition: see AUDIT.md for changes, verification and limitations.
Bootstrap 5.3.6 is bundled locally. Use Live Server for consistent localStorage.
All accounts and payments are simulated; never enter real credentials or card details.
Regression tests: node tests/store.test.cjs
