initPage();

if (document.getElementById("navbar")) {
  if (isAuthPage()) {
    renderSimpleNavbar("navbar");
  } else {
    renderNavbar("navbar");
  }
}


document.getElementById("loginForm").addEventListener("submit", function (e) {
  e.preventDefault();
  const email = document.getElementById("loginEmail");
  const password = document.getElementById("loginPassword");
  const error = document.getElementById("loginError");
  error.classList.add("d-none");

  const bad1 = setInvalid(email, !isEmail(email.value.trim()));
  const bad2 = setInvalid(password, password.value === "");
  if (bad1 || bad2) return;

  const user = login(email.value.trim(), password.value);
  if (!user) { error.classList.remove("d-none"); return; }
  location.href = safeNext(user.role === "admin" ? "/Admin/Index" : "/Account/Index");
});
