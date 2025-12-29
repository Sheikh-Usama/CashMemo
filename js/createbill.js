// js/createbill.js - Create Bill with Customer-Specific Rates + Credit/Debit System

// Safe top-level variables - added customerBalances
var createBillData = createBillData || { customers: [], items: [], customerItems: {}, rates: {}, customerBalances: {} };
var editingInvoiceId = editingInvoiceId || null;

// Elements - fetched fresh when needed
function getElements() {
    return {
        qtyInput: document.getElementById("qty"),
        rateInput: document.getElementById("rate"),
        amountInput: document.getElementById("amount"),
        tableBody: document.getElementById("billTable"),
        totalAmountEl: document.getElementById("totalAmount"),
        clearBillBtn: document.getElementById("clearBillBtn"),
        paymentReceivedInput: document.getElementById("paymentReceived"),
        currentBalanceEl: document.getElementById("currentBalance"),
        finalDueEl: document.getElementById("finalDue")
    };
}

// Auto calculate amount
function calculateAmount() {
    const els = getElements();
    const qty = Number(els.qtyInput?.value) || 0;
    const rate = Number(els.rateInput?.value) || 0;
    if (els.amountInput) els.amountInput.value = (qty * rate).toFixed(2);
    updateBillSummary();
}

// Update Bill Summary (total + final due)
function updateBillSummary() {
    let total = 0;
    document.querySelectorAll(".row-amount").forEach(td => {
        total += Number(td.innerText) || 0;
    });
    const totalEl = document.getElementById("totalAmount");
    if (totalEl) totalEl.innerText = total.toFixed(2);

    const payment = Number(document.getElementById("paymentReceived")?.value) || 0;
    const finalDue = total - payment;
    const finalDueEl = document.getElementById("finalDue");
    if (finalDueEl) finalDueEl.innerText = finalDue.toFixed(2);

    updateClearButtonState();
}

// Attach listeners
function attachInputListeners() {
    const qty = document.getElementById("qty");
    const rate = document.getElementById("rate");
    const payment = document.getElementById("paymentReceived");

    if (qty) qty.addEventListener("input", calculateAmount);
    if (rate) rate.addEventListener("input", calculateAmount);
    if (payment) payment.addEventListener("input", updateBillSummary);
}

// Load pricing data
function loadAppData() {
    const saved = localStorage.getItem("akTowelsData");
    if (saved) {
        createBillData = JSON.parse(saved);
    }
    rebuildDropdowns();
}

// Rebuild dropdowns on load/tab switch
function rebuildDropdowns() {
    populateCustomerDropdown();
    updateItemDropdown(document.getElementById("customerSelect")?.value || "");
    updateBillSummary();
}

// Populate Customer Dropdown
function populateCustomerDropdown() {
    const container = document.getElementById("customerName")?.parentElement;
    if (!container) return;

    let label = container.querySelector("label");
    if (!label) {
        label = document.createElement("label");
        label.className = "form-label";
        label.textContent = "Customer";
        container.prepend(label);
    }

    const existingSelect = document.getElementById("customerSelect");
    if (existingSelect) existingSelect.remove();

    const select = document.createElement("select");
    select.id = "customerSelect";
    select.className = "form-control";
    select.innerHTML = `<option value="">Select Customer</option>` +
        createBillData.customers.map(c => `<option value="${c.id}">${c.name}</option>`).join("");

    container.appendChild(select);

    select.addEventListener("change", function () {
        const els = getElements();
        if (els.rateInput) els.rateInput.value = "";
        if (els.amountInput) els.amountInput.value = "";
        if (els.qtyInput) els.qtyInput.value = "";
        if (els.paymentReceivedInput) els.paymentReceivedInput.value = "";

        updateItemDropdown(this.value);
        showCurrentBalance(this.value);
        updateBillSummary();
    });

    if (select.value) {
        updateItemDropdown(select.value);
        showCurrentBalance(select.value);
    }
}

// Show Current Balance
function showCurrentBalance(customerId) {
    const el = document.getElementById("currentBalance");
    if (!el) return;

    if (!customerId) {
        el.innerText = "₹0.00";
        el.className = "text-muted";
        return;
    }

    const balance = createBillData.customerBalances[customerId]?.balance || 0;
    el.innerText = "₹" + Math.abs(balance).toFixed(2);
    el.className = balance > 0 ? "text-danger fw-bold" : balance < 0 ? "text-success fw-bold" : "text-muted";
    if (balance > 0) el.innerText += " (Due)";
    if (balance < 0) el.innerText += " (Advance)";
}

// Update Item Dropdown
function updateItemDropdown(customerId) {
    const container = document.getElementById("description")?.parentElement;
    if (!container) return;

    let label = container.querySelector("label");
    if (!label) {
        label = document.createElement("label");
        label.className = "form-label";
        label.textContent = "Item";
        container.prepend(label);
    }

    const existingSelect = document.getElementById("itemSelect");
    if (existingSelect) existingSelect.remove();

    const select = document.createElement("select");
    select.id = "itemSelect";
    select.className = "form-control";

    if (!customerId) {
        select.disabled = true;
        select.innerHTML = `<option>Select Customer First</option>`;
    } else {
        const assignedItemIds = createBillData.customerItems[customerId] || [];
        const customerItems = createBillData.items.filter(item => assignedItemIds.includes(item.id));

        if (customerItems.length === 0) {
            select.disabled = true;
            select.innerHTML = `<option>No items assigned</option>`;
        } else {
            select.disabled = false;
            select.innerHTML = `<option value="">Select Item</option>` +
                customerItems.map(item => {
                    const rate = createBillData.rates[customerId]?.[item.id] || "";
                    return `<option value="${item.id}" data-rate="${rate}">
                        ${item.name} ${rate ? '(₹' + rate + ')' : ''}
                    </option>`;
                }).join("");
        }
    }

    container.appendChild(select);
    select.addEventListener("change", autoFillRate);
}

// Auto-Fill Rate
function autoFillRate() {
    const itemSelect = document.getElementById("itemSelect");
    if (!itemSelect || itemSelect.value === "") {
        const rateInput = document.getElementById("rate");
        if (rateInput) rateInput.value = "";
        calculateAmount();
        return;
    }

    const selectedOption = itemSelect.selectedOptions[0];
    const rate = selectedOption.dataset.rate || "";
    const rateInput = document.getElementById("rate");
    if (rateInput) rateInput.value = rate;
    calculateAmount();
}

// Add row
function addRow() {
    const customerSelect = document.getElementById("customerSelect");
    const itemSelect = document.getElementById("itemSelect");
    if (!customerSelect || !itemSelect || customerSelect.value === "" || itemSelect.value === "") {
        Swal.fire("Error", "Please select customer and item", "error");
        return;
    }

    const customerName = customerSelect.selectedOptions[0].text;
    const date = document.getElementById("billDate").value;
    const qty = document.getElementById("qty").value.trim();
    const description = itemSelect.selectedOptions[0].text.split(' (')[0];
    const rate = document.getElementById("rate").value.trim();
    const amount = document.getElementById("amount").value;

    if (!date || !qty || !description || !rate) {
        Swal.fire("Missing Information!", "Please fill all fields.", "warning");
        return;
    }

    const row = `<tr>
        <td>${customerName}</td>
        <td>${date}</td>
        <td>${qty}</td>
        <td>${description}</td>
        <td>${rate}</td>
        <td class="row-amount">${amount}</td>
        <td>
            <button class="btn btn-sm btn-primary me-1" onclick="editRow(this)"><i class="bi bi-pencil"></i></button>
            <button class="btn btn-sm btn-danger" onclick="deleteRow(this)"><i class="bi bi-trash"></i></button>
        </td>
    </tr>`;

    document.getElementById("billTable").insertAdjacentHTML("beforeend", row);
    updateBillSummary();

    document.getElementById("qty").value = "";
    document.getElementById("rate").value = "";
    document.getElementById("amount").value = "";
    itemSelect.selectedIndex = 0;

    updateClearButtonState();
}

// Edit row
function editRow(btn) {
    const row = btn.closest("tr");
    document.getElementById("qty").value = row.cells[2].textContent.trim();
    document.getElementById("rate").value = row.cells[4].textContent.trim();
    document.getElementById("amount").value = row.cells[5].textContent.trim();

    row.remove();
    updateBillSummary();
    updateClearButtonState();
}

// Delete row
function deleteRow(btn) {
    Swal.fire({
        title: "Delete this item?",
        icon: "warning",
        showCancelButton: true,
        confirmButtonColor: "#d33"
    }).then(res => {
        if (res.isConfirmed) {
            btn.closest("tr").remove();
            updateBillSummary();
            updateClearButtonState();
        }
    });
}

// Calculate total
function calculateTotal() {
    let total = 0;
    document.querySelectorAll(".row-amount").forEach(td => {
        total += Number(td.innerText) || 0;
    });
    const totalEl = document.getElementById("totalAmount");
    if (totalEl) totalEl.innerText = total.toFixed(2);
}

// Update Clear button
function updateClearButtonState() {
    const customer = document.getElementById("customerSelect")?.value;
    const date = document.getElementById("billDate")?.value;
    const hasItems = document.getElementById("billTable")?.rows.length > 0;

    const clearBtn = document.getElementById("clearBillBtn");
    if (!clearBtn) return;

    if (customer || date || hasItems) {
        clearBtn.disabled = false;
        clearBtn.classList.replace("btn-outline-secondary", "btn-outline-danger");
    } else {
        clearBtn.disabled = true;
        clearBtn.classList.replace("btn-outline-danger", "btn-outline-secondary");
    }
}

// Clear bill
function clearBill() {
    const hasData = document.getElementById("customerSelect")?.value ||
                    document.getElementById("billDate")?.value ||
                    document.getElementById("billTable")?.rows.length > 0;

    if (!hasData) return;

    Swal.fire({
        title: "Clear Current Bill?",
        text: "This cannot be undone.",
        icon: "warning",
        showCancelButton: true,
        confirmButtonColor: "#d33"
    }).then(res => {
        if (res.isConfirmed) {
            document.getElementById("customerSelect").selectedIndex = 0;
            document.getElementById("billDate").value = new Date().toISOString().split('T')[0];
            document.getElementById("billTable").innerHTML = "";
            document.getElementById("totalAmount").innerText = "0";
            document.getElementById("qty").value = "";
            document.getElementById("rate").value = "";
            document.getElementById("amount").value = "";
            document.getElementById("paymentReceived").value = "";
            document.getElementById("paymentBank").value = "";
            updateItemDropdown("");
            editingInvoiceId = null;
            document.getElementById("pageTitle").textContent = "Create New Bill";
            updateBillSummary();
            updateClearButtonState();
            Swal.fire("Cleared!", "Ready for next customer.", "success");
        }
    });
}


function generateInvoice() {
    const customerSelect = document.getElementById("customerSelect");
    if (!customerSelect || !customerSelect.value) {
        Swal.fire("Error", "Please select a customer", "error");
        return;
    }

    const customerId = customerSelect.value;
    const customer = customerSelect.selectedOptions[0].text;
    const date = document.getElementById("billDate").value || new Date().toISOString().split('T')[0];

    const items = [];
    document.querySelectorAll("#billTable tr").forEach(row => {
        const cells = row.querySelectorAll("td");
        if (cells.length === 7) {
            items.push({
                qty: cells[2].textContent,
                desc: cells[3].textContent,
                rate: cells[4].textContent,
                amount: cells[5].textContent
            });
        }
    });

    if (items.length === 0) {
        Swal.fire("No Items!", "Please add at least one item.", "info");
        return;
    }

    const billTotal = Number(document.getElementById("totalAmount").textContent);
    const paymentReceived = Number(document.getElementById("paymentReceived").value) || 0;
    const paymentBank = document.getElementById("paymentBank")?.value.trim() || "";
    const previousBalance = createBillData.customerBalances[customerId]?.balance || 0;
    const finalDueToday = billTotal - paymentReceived;
    const newBalance = previousBalance + billTotal - paymentReceived;

    // Auto-update balance in ledger
    if (!createBillData.customerBalances[customerId]) {
        createBillData.customerBalances[customerId] = { balance: 0, transactions: [] };
    }
    createBillData.customerBalances[customerId].balance = newBalance;

    // Save bill as debit
    createBillData.customerBalances[customerId].transactions.push({
        date: new Date().toLocaleString(),
        type: 'debit',
        amount: billTotal,
        note: 'Bill generated'
    });

    // Save payment as credit with bank name (if payment made)
    if (paymentReceived > 0) {
        createBillData.customerBalances[customerId].transactions.push({
            date: new Date().toLocaleString(),
            type: 'credit',
            amount: paymentReceived,
            bank: paymentBank || "Not specified",
            note: 'Payment on bill'
        });
    }

    localStorage.setItem("akTowelsData", JSON.stringify(createBillData));

    // Generate PDF - NO BANK NAME (clean for customer)
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF();

    doc.setFontSize(24);
    doc.setFont("helvetica", "bold");
    doc.text("AK Towels", 105, 15, { align: "center" });

    doc.setFontSize(20);
    doc.text("Cash Memo", 105, 25, { align: "center" });

    doc.setFontSize(11);
    doc.setTextColor(100, 100, 100);
    doc.text(`Customer: ${customer}`, 20, 38);
    doc.text(`Date: ${date}`, 140, 38);
    doc.setTextColor(0, 0, 0);

    const tableData = items.map(i => [i.qty, i.desc, i.rate, i.amount]);
    doc.autoTable({ head: [["Qty", "Description", "Rate", "Amount"]], body: tableData, startY: 55, theme: "grid" });

    const finalY = doc.lastAutoTable.finalY + 10;

    doc.setFontSize(12);
    doc.text(`Previous Balance: ₹${previousBalance.toFixed(2)} ${previousBalance > 0 ? '(Due)' : previousBalance < 0 ? '(Advance)' : ''}`, 20, finalY);
    doc.text(`Bill Total: ₹${billTotal.toFixed(2)}`, 20, finalY + 10);
    doc.text(`Payment Received: ₹${paymentReceived.toFixed(2)}`, 20, finalY + 20);
    doc.text(`Final Amount Due Today: ₹${finalDueToday.toFixed(2)}`, 20, finalY + 30);
    doc.setFontSize(14);
    doc.setFont("helvetica", "bold");
    doc.text(`New Total Balance: ₹${newBalance.toFixed(2)} ${newBalance > 0 ? '(Due)' : newBalance < 0 ? '(Advance)' : ''}`, 20, finalY + 45);

    doc.line(20, finalY + 55, 190, finalY + 55);
    doc.text("Signature", 165, finalY + 65, { align: "center" });

    doc.save(`${customer.replace(/[/\\?%*:|"<>]/g, '_')} - ${date}.pdf`);

    Swal.fire("Success!", "Invoice generated and balance updated!", "success");

    // Reset form
    document.getElementById("customerSelect").selectedIndex = 0;
    document.getElementById("billDate").value = new Date().toISOString().split('T')[0];
    document.getElementById("billTable").innerHTML = "";
    document.getElementById("totalAmount").innerText = "0";
    document.getElementById("qty").value = "";
    document.getElementById("rate").value = "";
    document.getElementById("amount").value = "";
    document.getElementById("paymentReceived").value = "";
    document.getElementById("paymentBank").value = "";  // Reset bank field
    updateItemDropdown("");
    updateBillSummary();
    updateClearButtonState();
}

// Set today's date reliably
function setTodayDate() {
    const input = document.getElementById("billDate");
    if (input && !input.value) {
        input.value = new Date().toISOString().split('T')[0];
    }
}

// Run on load
loadAppData();
attachInputListeners();
updateClearButtonState();
setTodayDate();
setTimeout(setTodayDate, 100);
setTimeout(setTodayDate, 300);