// auth.js - Login and Logout handling

const CORRECT_PASSWORD = "admin123"; // Change if you want

// Login logic - only runs on index.html (login page)
function initLogin() {
    const loginForm = document.getElementById("loginForm");
    if (loginForm) {
        loginForm.addEventListener("submit", function(e) {
            e.preventDefault();
            const entered = document.getElementById("passwordInput").value;

            if (entered === CORRECT_PASSWORD) {
                window.location.href = "main.html"; // Go to bill page
            } else {
                document.getElementById("errorMsg").style.display = "block";
                document.getElementById("passwordInput").value = "";
            }
        });
    }
}

// Logout function - replaces history so back button can't return
function logout() {
    window.location.replace("index.html"); // REPLACES current page in history
}

// Auto-run login init only on login page
if (document.getElementById("loginForm")) {
    initLogin();
}

// Make logout function available globally for the button
window.logout = logout;