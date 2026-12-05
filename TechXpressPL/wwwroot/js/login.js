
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

// Login Form
const loginForm = document.getElementById("loginForm");

if (loginForm) {

    loginForm.addEventListener("submit", function (e) {

        const identifier = document.getElementById("loginEmail");
        const password = document.getElementById("loginPassword");
        const error = document.getElementById("loginError");

        // Hide previous error
        if (error) {
            error.classList.add("d-none");
        }

        // Validate Email or Username
        const bad1 = setInvalid(
            identifier,
            identifier.value.trim() === ""
        );

        // Validate Password
        const bad2 = setInvalid(
            password,
            password.value.trim() === ""
        );

        // Stop submission if validation fails
        if (bad1 || bad2) {
            e.preventDefault();
            return;
        }

        // Allow normal POST submission to AccountController
        // ASP.NET Core will handle authentication.
    });
}