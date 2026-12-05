
// Initialize page
initPage();

// Render Navbar
if (document.getElementById("navbar")) {
    if (isAuthPage()) {
        renderSimpleNavbar("navbar");
    } else {
        renderNavbar("navbar");
    }
}

// Registration Form
const registerForm = document.getElementById("registerForm");

if (registerForm) {
    registerForm.addEventListener("submit", function (e) {

        const name = document.getElementById("regName");
        const email = document.getElementById("regEmail");
        const pass = document.getElementById("regPassword");
        const confirmPass = document.getElementById("regConfirm");

        const bad = [
            setInvalid(name, name.value.trim() === ""),
            setInvalid(email, !isEmail(email.value.trim())),
            setInvalid(pass, pass.value.length < 6),
            setInvalid(confirmPass, confirmPass.value !== pass.value)
        ];

        // Stop submission only if validation fails
        if (bad.includes(true)) {
            e.preventDefault();
            return;
        }

        // Allow the form to submit normally to AccountController
    });
}