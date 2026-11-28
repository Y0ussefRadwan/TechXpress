// LOGIN AUTHENTICATION
initPage();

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
  location.href = safeNext(user.role === "admin" ? "admin.html" : "account.html");
});

// REGISTER AUTHENTICATION
initPage();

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
  location.href = safeNext("index.html");
});

//forgot password
initPage();
let resetFor = "";

document.getElementById("emailForm").addEventListener("submit", function (e) {
  e.preventDefault();
  const input = document.getElementById("resetEmail");
  const user = getUsers().find(function (u) { return u.email.toLowerCase() === input.value.trim().toLowerCase(); });
  if (setInvalid(input, !user)) return;
  resetFor = user.email;
  this.classList.add("d-none");
  document.getElementById("newPassForm").classList.remove("d-none");
});

document.getElementById("newPassForm").addEventListener("submit", function (e) {
  e.preventDefault();
  const p1 = document.getElementById("newPass");
  const p2 = document.getElementById("newPassConfirm");
  const bad = [setInvalid(p1, p1.value.length < 6), setInvalid(p2, p2.value !== p1.value)];
  if (bad.includes(true)) return;
  updateUser(resetFor, { password: p1.value });
  showToast("✓ Password updated. Please sign in.");
  setTimeout(function () { location.href = "login.html"; }, 1200);
});