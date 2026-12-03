// Registration functions
initPage();

if (document.getElementById("navbar")) {
  if (isAuthPage()) {
    renderSimpleNavbar("navbar");
  } else {
    renderNavbar("navbar");
  }
}

document.getElementById("registerForm").addEventListener("submit", function (e) {
  e.preventDefault();
  const name = document.getElementById("regName");
  const email = document.getElementById("regEmail");
  const pass = document.getElementById("regPassword");
  const confirmPass = document.getElementById("regConfirm");
  const error = document.getElementById("registerError");
  error.classList.add("d-none");

  const bad = [
    setInvalid(name, name.value.trim() === ""),
    setInvalid(email, !isEmail(email.value.trim())),
    setInvalid(pass, pass.value.length < 6),
    setInvalid(confirmPass, confirmPass.value !== pass.value)
  ];
  if (bad.includes(true)) return;

  const result = register(name.value.trim(), email.value.trim(), pass.value);
  if (result.error) { error.textContent = result.error; error.classList.remove("d-none"); return; }
  location.href = safeNext("/Home/Index");
});


