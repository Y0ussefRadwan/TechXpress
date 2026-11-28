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