// js/settings.js - Simple Add Customers & Global Items with Pagination

// Safe data structure
var data = data || {
    customers: [],
    items: [],
    customerItems: {},
    rates: {}
};

// Pagination
var ITEMS_PER_PAGE = ITEMS_PER_PAGE || 10;
var currentItemPage = currentItemPage || 1;

function loadData() {
    const saved = localStorage.getItem("akTowelsData");
    if (saved) {
        try {
            const parsed = JSON.parse(saved);
            data.customers = parsed.customers || [];
            data.items = parsed.items || [];
            data.customerItems = parsed.customerItems || {};
            data.rates = parsed.rates || {};
        } catch (e) {
            console.error("Corrupted data", e);
            data = { customers: [], items: [], customerItems: {}, rates: {} };
        }
    }
    renderGlobalItems();
}

function saveData() {
    localStorage.setItem("akTowelsData", JSON.stringify(data));
}

// Add Customer
function addCustomer() {
    const name = document.getElementById("newCustomer").value.trim();
    if (!name) {
        Swal.fire("Error", "Please enter customer name", "error");
        return;
    }

    const id = Date.now();
    data.customers.push({ id, name });
    data.customerItems[id] = [];
    data.rates[id] = {};

    document.getElementById("newCustomer").value = "";
    saveData();
    Swal.fire("Success", `${name} added!`, "success");
}

// Add Global Item
function addGlobalItem() {
    const name = document.getElementById("newItem").value.trim();
    if (!name) {
        Swal.fire("Error", "Please enter item name", "error");
        return;
    }

    const id = Date.now();
    data.items.push({ id, name });

    document.getElementById("newItem").value = "";
    currentItemPage = Math.ceil(data.items.length / ITEMS_PER_PAGE);
    renderGlobalItems();
    saveData();
    Swal.fire("Success", `${name} added!`, "success");
}

// Render Global Items with Pagination
function renderGlobalItems() {
    const list = document.getElementById("globalItemsList");
    if (!list) return;

    const start = (currentItemPage - 1) * ITEMS_PER_PAGE;
    const end = start + ITEMS_PER_PAGE;
    const paginatedItems = data.items.slice(start, end);

    list.innerHTML = paginatedItems.map(item => `
        <div class="list-group-item d-flex justify-content-between align-items-center">
            ${item.name}
            <button class="btn btn-sm btn-danger" onclick="deleteGlobalItem(${item.id})">
                <i class="bi bi-trash"></i>
            </button>
        </div>
    `).join("") || "<div class='text-muted p-3 text-center'>No items added yet</div>";

    renderItemPagination();
}

function renderItemPagination() {
    const totalPages = Math.ceil(data.items.length / ITEMS_PER_PAGE);
    let paginationContainer = document.getElementById("itemPagination");

    if (totalPages <= 1) {
        if (paginationContainer) paginationContainer.innerHTML = "";
        return;
    }

    if (!paginationContainer) {
        paginationContainer = document.createElement("div");
        paginationContainer.id = "itemPagination";
        paginationContainer.className = "mt-3";
        document.querySelector("#globalItemsList").parentElement.appendChild(paginationContainer);
    }

    let html = `
        <nav aria-label="Items pagination">
            <ul class="pagination pagination-sm justify-content-center">
                <li class="page-item ${currentItemPage === 1 ? 'disabled' : ''}">
                    <a class="page-link" href="#" onclick="changeItemPage(${currentItemPage - 1}); return false;">Previous</a>
                </li>`;

    for (let i = 1; i <= totalPages; i++) {
        html += `
                <li class="page-item ${i === currentItemPage ? 'active' : ''}">
                    <a class="page-link" href="#" onclick="changeItemPage(${i}); return false;">${i}</a>
                </li>`;
    }

    html += `
                <li class="page-item ${currentItemPage === totalPages ? 'disabled' : ''}">
                    <a class="page-link" href="#" onclick="changeItemPage(${currentItemPage + 1}); return false;">Next</a>
                </li>
            </ul>
        </nav>`;

    paginationContainer.innerHTML = html;
}

function changeItemPage(page) {
    const totalPages = Math.ceil(data.items.length / ITEMS_PER_PAGE);
    if (page < 1 || page > totalPages) return;
    currentItemPage = page;
    renderGlobalItems();
}

// Delete Global Item
function deleteGlobalItem(itemId) {
    const item = data.items.find(i => i.id === itemId);
    if (!item) return;

    let assignedCount = 0;
    Object.keys(data.customerItems).forEach(cid => {
        if (data.customerItems[cid].includes(itemId)) assignedCount++;
    });

    let text = `Delete "${item.name}"?`;
    if (assignedCount > 0) text += ` It is assigned to ${assignedCount} customer(s).`;

    Swal.fire({
        title: "Delete Item?",
        text: text,
        icon: "warning",
        showCancelButton: true,
        confirmButtonColor: "#d33"
    }).then(res => {
        if (res.isConfirmed) {
            data.items = data.items.filter(i => i.id !== itemId);
            Object.keys(data.customerItems).forEach(cid => {
                data.customerItems[cid] = data.customerItems[cid].filter(id => id !== itemId);
                delete data.rates[cid][itemId];
            });

            if (data.items.length === 0) currentItemPage = 1;
            renderGlobalItems();
            saveData();
            Swal.fire("Deleted!", `${item.name} removed everywhere.`, "success");
        }
    });
}

// Run immediately when script loads
loadData();