// js/managerates.js - Manage Customers, Items & Rates with Pagination

// Safe data structure - prevents undefined errors
var data = data || {
    customers: [],
    items: [],
    customerItems: {},
    rates: {}
};

// Pagination variables - use var to avoid "already declared" on reload
var ITEMS_PER_PAGE = ITEMS_PER_PAGE || 10;
var currentCustomerPage = currentCustomerPage || 1;
var selectedCustomerId = selectedCustomerId || null;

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
            console.error("Error loading data", e);
            data = { customers: [], items: [], customerItems: {}, rates: {} };
        }
    }
    renderCustomers();
}

function saveData() {
    localStorage.setItem("akTowelsData", JSON.stringify(data));
}

// Render Customers with Pagination
function renderCustomers() {
    const list = document.getElementById("customerList");
    if (!list) return;

    const start = (currentCustomerPage - 1) * ITEMS_PER_PAGE;
    const end = start + ITEMS_PER_PAGE;
    const paginatedCustomers = data.customers.slice(start, end);

    list.innerHTML = paginatedCustomers.map(c => `
        <div class="list-group-item d-flex justify-content-between align-items-center">
            <button class="btn btn-link text-start p-0 flex-grow-1 text-decoration-none text-dark" 
                    onclick="selectCustomer(${c.id})">
                <strong>${c.name}</strong>
                <span class="badge bg-secondary ms-2">
                    ${(data.customerItems[c.id] || []).length} items
                </span>
            </button>
            <button class="btn btn-sm btn-danger" onclick="event.stopPropagation(); deleteCustomer(${c.id})" 
                    title="Delete customer">
                <i class="bi bi-trash"></i>
            </button>
        </div>
    `).join("") || "<div class='p-3 text-muted text-center'>No customers yet. Add in Settings.</div>";

    renderCustomerPagination();
}

function renderCustomerPagination() {
    const totalPages = Math.ceil(data.customers.length / ITEMS_PER_PAGE);
    let paginationDiv = document.getElementById("customerPagination");

    if (totalPages <= 1) {
        if (paginationDiv) paginationDiv.remove();
        return;
    }

    if (!paginationDiv) {
        paginationDiv = document.createElement("div");
        paginationDiv.id = "customerPagination";
        paginationDiv.className = "mt-3";
        document.getElementById("customerList").parentElement.appendChild(paginationDiv);
    }

    let html = `
        <nav aria-label="Customer pagination">
            <ul class="pagination justify-content-center">
                <li class="page-item ${currentCustomerPage === 1 ? 'disabled' : ''}">
                    <a class="page-link" href="#" onclick="changeCustomerPage(${currentCustomerPage - 1}); return false;">Previous</a>
                </li>`;

    for (let i = 1; i <= totalPages; i++) {
        html += `
                <li class="page-item ${i === currentCustomerPage ? 'active' : ''}">
                    <a class="page-link" href="#" onclick="changeCustomerPage(${i}); return false;">${i}</a>
                </li>`;
    }

    html += `
                <li class="page-item ${currentCustomerPage === totalPages ? 'disabled' : ''}">
                    <a class="page-link" href="#" onclick="changeCustomerPage(${currentCustomerPage + 1}); return false;">Next</a>
                </li>
            </ul>
        </nav>`;

    paginationDiv.innerHTML = html;
}

function changeCustomerPage(page) {
    const totalPages = Math.ceil(data.customers.length / ITEMS_PER_PAGE);
    if (page < 1 || page > totalPages) return;
    currentCustomerPage = page;
    renderCustomers();
    if (selectedCustomerId) selectCustomer(selectedCustomerId);
}

// Select customer
function selectCustomer(id) {
    selectedCustomerId = id;
    const customer = data.customers.find(c => c.id === id);
    if (!customer) return;

    document.getElementById("selectedCustomer").textContent = customer.name + " - Items & Rates";
    renderCustomerManagement(id);
}

// Render customer management
function renderCustomerManagement(customerId) {
    const div = document.getElementById("itemsManagement");
    if (!div) return;

    const assignedItemIds = data.customerItems[customerId] || [];
    const availableItems = data.items.filter(i => !assignedItemIds.includes(i.id));

    let html = `
        <h6 class="mt-3">Add Item to this Customer</h6>
        <div class="input-group mb-4">
            <select class="form-select" id="addItemSelect">
                <option value="">-- Choose item to add --</option>
                ${availableItems.map(i => `<option value="${i.id}">${i.name}</option>`).join("")}
            </select>
            <button class="btn btn-success" onclick="assignItemToCustomer(${customerId})">
                Add
            </button>
        </div>

        <h6>Assigned Items & Rates</h6>
        <div class="table-responsive" style="max-height: 500px; overflow-y: auto;">
            <table class="table table-bordered table-hover">
                <thead class="table-dark sticky-top">
                    <tr>
                        <th>Item Name</th>
                        <th>Rate (₹)</th>
                        <th>Action</th>
                    </tr>
                </thead>
                <tbody>`;

    if (assignedItemIds.length === 0) {
        html += `<tr><td colspan="3" class="text-center text-muted py-4">No items assigned yet</td></tr>`;
    } else {
        data.items
            .filter(i => assignedItemIds.includes(i.id))
            .forEach(item => {
                const rate = data.rates[customerId]?.[item.id] || "";
                html += `<tr>
                    <td><strong>${item.name}</strong></td>
                    <td>
                        <input type="number" class="form-control form-control-sm text-center" 
                               value="${rate}" placeholder="Rate"
                               onchange="updateRate(${customerId}, ${item.id}, this.value)">
                    </td>
                    <td class="text-center">
                        <button class="btn btn-sm btn-danger" onclick="removeItemFromCustomer(${customerId}, ${item.id})">
                            <i class="bi bi-trash"></i>
                        </button>
                    </td>
                </tr>`;
            });
    }

    html += `</tbody></table></div>`;
    div.innerHTML = html;
}

// Assign item
function assignItemToCustomer(customerId) {
    const select = document.getElementById("addItemSelect");
    const itemId = Number(select.value);
    if (!itemId) {
        Swal.fire("Error", "Please select an item", "error");
        return;
    }

    if (!data.customerItems[customerId]) data.customerItems[customerId] = [];
    data.customerItems[customerId].push(itemId);
    data.rates[customerId][itemId] = 0;

    select.value = "";
    saveData();
    renderCustomerManagement(customerId);
}

// Remove item
function removeItemFromCustomer(customerId, itemId) {
    Swal.fire({
        title: "Remove Item?",
        icon: "warning",
        showCancelButton: true
    }).then(res => {
        if (res.isConfirmed) {
            data.customerItems[customerId] = data.customerItems[customerId].filter(id => id !== itemId);
            delete data.rates[customerId][itemId];
            saveData();
            renderCustomerManagement(customerId);
        }
    });
}

// Update rate
function updateRate(customerId, itemId, value) {
    if (!data.rates[customerId]) data.rates[customerId] = {};
    data.rates[customerId][itemId] = value === "" ? null : Number(value);
    saveData();
}

// Delete customer
function deleteCustomer(id) {
    const customer = data.customers.find(c => c.id === id);
    if (!customer) return;

    Swal.fire({
        title: "Delete Customer?",
        text: `"${customer.name}" and all data will be deleted.`,
        icon: "warning",
        showCancelButton: true,
        confirmButtonColor: "#d33"
    }).then(res => {
        if (res.isConfirmed) {
            data.customers = data.customers.filter(c => c.id !== id);
            delete data.customerItems[id];
            delete data.rates[id];
            saveData();
            renderCustomers();
            document.getElementById("selectedCustomer").textContent = "Select a customer";
            document.getElementById("itemsManagement").innerHTML = "<p class='text-muted'>Select a customer to manage.</p>";
            selectedCustomerId = null;
            Swal.fire("Deleted!", "", "success");
        }
    });
}

// Run immediately when script loads
loadData();