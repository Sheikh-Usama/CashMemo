// js/app.js - Handles view loading

function loadView(viewName) {
    const contentArea = document.getElementById("contentArea");

    // Update active nav
    document.querySelectorAll("#sidebar .nav-link").forEach(link => link.classList.remove("active"));
    document.getElementById(viewName + "Nav").classList.add("active");

    // Load the HTML view directly (no spinner for default)
    fetch(`views/${viewName}.html`)
        .then(response => response.text())
        .then(html => {
            contentArea.innerHTML = html;

            // Remove old script if exists
            document.querySelectorAll("script.dynamic-view-script").forEach(s => s.remove());

            // Load the JS
            const script = document.createElement("script");
            script.src = `js/${viewName}.js?t=${Date.now()}`;
            script.classList.add("dynamic-view-script");
            script.onload = () => console.log(`${viewName}.js loaded`);
            document.body.appendChild(script);
        })
        .catch(err => {
            contentArea.innerHTML = `<div class="alert alert-danger">Error loading view: ${err.message}</div>`;
        });
}

// Load Create Bill directly on start — NO spinner
window.addEventListener("load", () => {
    loadView("createbill"); // Directly loads Create Bill screen
});