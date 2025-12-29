// js/customerledger.js - Manage Customer Balances with Bank Details

// Full data structure
var data = data || {
    customers: [],
    items: [],
    customerItems: {},
    rates: {},
    customerBalances: {}
};

function loadData() {
    const saved = localStorage.getItem("akTowelsData");
    if (saved) {
        try {
            const parsed = JSON.parse(saved);
            data.customers = parsed.customers || [];
            data.items = parsed.items || [];
            data.customerItems = parsed.customerItems || {};
            data.rates = parsed.rates || {};
            data.customerBalances = parsed.customerBalances || {};
        } catch (e) {
            console.error("Error loading data", e);
            data = { customers: [], items: [], customerItems: {}, rates: {}, customerBalances: {} };
        }
    }
    renderCustomers();
}

function saveData() {
    localStorage.setItem("akTowelsData", JSON.stringify(data));
}

// Render Customers
function renderCustomers() {
    const list = document.getElementById("customerList");
    if (!list) return;

    if (data.customers.length === 0) {
        list.innerHTML = "<div class='p-3 text-muted text-center'>No customers yet. Add in Settings.</div>";
        return;
    }

    list.innerHTML = data.customers.map(c => {
        const balance = data.customerBalances[c.id]?.balance || 0;
        const badgeClass = balance > 0 ? 'danger' : (balance < 0 ? 'success' : 'secondary');
        return `
            <button class="list-group-item list-group-item-action d-flex justify-content-between align-items-center" 
                    onclick="selectCustomer(${c.id})">
                <strong>${c.name}</strong>
                <span class="badge bg-${badgeClass} rounded-pill">
                    ₹${Math.abs(balance).toFixed(2)}
                    ${balance < 0 ? ' (Advance)' : ''}
                </span>
            </button>
        `;
    }).join("");
}

// Select Customer for Ledger
function selectCustomer(id) {
    const customer = data.customers.find(c => c.id === id);
    if (!customer) return;

    document.getElementById("selectedCustomer").textContent = customer.name + " - Ledger";

    renderLedger(id);
}

// Render Ledger for Customer
// Render Ledger for Customer
function renderLedger(customerId) {
    const div = document.getElementById("ledgerManagement");
    if (!div) return;

    const balanceObj = data.customerBalances[customerId] || { balance: 0, transactions: [] };
    const balance = balanceObj.balance;
    const transactions = balanceObj.transactions;

    let html = `
        <div class="mb-4">
            <h5 class="text-primary">Current Balance: 
                <strong class="${balance > 0 ? 'text-danger' : 'text-success'}">
                    ₹${Math.abs(balance).toFixed(2)}
                    ${balance > 0 ? ' (Due)' : balance < 0 ? ' (Advance)' : ''}
                </strong>
            </h5>
        </div>

        <h6>Add Adjustment</h6>
        <div class="row g-3 mb-4">
            <div class="col-md-4">
                <input type="number" id="adjustAmount" class="form-control" placeholder="Amount" step="0.01">
            </div>
            <div class="col-md-3">
                <select id="adjustType" class="form-select" onchange="toggleBankRequired()">
                    <option value="">Type</option>
                    <option value="debit">Debit (Add to Due)</option>
                    <option value="credit">Credit (Payment Received)</option>
                </select>
            </div>
            <div class="col-md-3">
                <input type="text" id="bankName" class="form-control" placeholder="Bank Name">
                <small class="text-muted" id="bankHint">Optional for Debit</small>
            </div>
            <div class="col-md-2">
                <button class="btn btn-primary w-100" onclick="adjustBalance(${customerId})">
                    Adjust
                </button>
            </div>
        </div>

        <h6 class="mt-4">Transaction History</h6>
        <div class="table-responsive">
            <table class="table table-bordered table-sm">
                <thead class="table-dark">
                    <tr>
                        <th>Date</th>
                        <th>Type</th>
                        <th>Amount</th>
                        <th>Bank</th>
                        <th>Running Balance</th>
                    </tr>
                </thead>
                <tbody>
    `;

    if (transactions.length === 0) {
        html += `<tr><td colspan="5" class="text-center text-muted py-3">No transactions yet</td></tr>`;
    } else {
        let runningBalance = 0;
        transactions.forEach(t => {
            const change = t.type === 'debit' ? t.amount : -t.amount;
            runningBalance += change;
            html += `
                <tr>
                    <td>${t.date}</td>
                    <td><span class="badge bg-${t.type === 'debit' ? 'danger' : 'success'}">${t.type.toUpperCase()}</span></td>
                    <td>₹${t.amount.toFixed(2)}</td>
                    <td>${t.bank || '-'}</td>
                    <td>₹${runningBalance.toFixed(2)}</td>
                </tr>
            `;
        });
    }

    html += `
                </tbody>
            </table>
        </div>

        <script>
            function toggleBankRequired() {
                const type = document.getElementById("adjustType").value;
                const bankInput = document.getElementById("bankName");
                const hint = document.getElementById("bankHint");

                if (type === "credit") {
                    bankInput.required = true;
                    bankInput.placeholder = "Bank Name (Required)";
                    hint.textContent = "Required for payment";
                    hint.className = "text-danger";
                } else {
                    bankInput.required = false;
                    bankInput.placeholder = "Bank Name (optional)";
                    hint.textContent = "Optional for Debit";
                    hint.className = "text-muted";
                }
            }
        </script>
    `;

    div.innerHTML = html;
}

// Adjust Balance with Bank Name
function adjustBalance(customerId) {
    const amountInput = document.getElementById("adjustAmount");
    const typeSelect = document.getElementById("adjustType");
    const bankInput = document.getElementById("bankName");

    const amount = Number(amountInput.value);
    const type = typeSelect.value;
    const bank = bankInput.value.trim();

    if (!amount || amount <= 0 || !type) {
        Swal.fire("Error", "Enter valid amount and select type", "error");
        return;
    }

    // Bank required only for Credit
    if (type === "credit" && !bank) {
        Swal.fire("Error", "Bank name is required for payment received", "error");
        return;
    }

    // Rest of your code...
    if (!data.customerBalances[customerId]) {
        data.customerBalances[customerId] = { balance: 0, transactions: [] };
    }

    const change = type === 'debit' ? amount : -amount;
    data.customerBalances[customerId].balance += change;

    data.customerBalances[customerId].transactions.push({
        date: new Date().toLocaleString(),
        type: type,
        amount: amount,
        bank: bank || null
    });

    // Clear fields
    amountInput.value = "";
    typeSelect.value = "";
    bankInput.value = "";

    saveData();
    renderLedger(customerId);
    renderCustomers();

    Swal.fire("Success!", "Balance updated!", "success");
}

// Run on load
loadData();