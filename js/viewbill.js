// ======== viewbill.js - Fixed & Simplified ========

// Load invoices with optional filtering
function loadInvoices() {
    const invoices = JSON.parse(localStorage.getItem("cashMemoInvoices") || "[]");
    const container = document.getElementById("invoicesList");
    const noMsg = document.getElementById("noInvoices");

    const searchCust = (document.getElementById("searchCustomer")?.value || "").trim().toLowerCase();
    const searchDate = (document.getElementById("searchDate")?.value || "").trim();

    let filtered = invoices;

    // Only filter if input exists
    if (searchCust.length > 0) {
        filtered = filtered.filter(inv => inv.customer.trim().toLowerCase().includes(searchCust));
    }
    if (searchDate.length > 0) {
        filtered = filtered.filter(inv => inv.date === searchDate);
    }

    if (filtered.length === 0) {
        noMsg.style.display = "block";
        container.innerHTML = "";
        return;
    }

    noMsg.style.display = "none";
    container.innerHTML = filtered.map(inv => `
        <div class="col-md-6 col-lg-4">
            <div class="card invoice-card h-100" onclick="viewInvoiceDetails(${inv.id})">
                <div class="card-body">
                    <h5>${inv.customer}</h5>
                    <p>
                        <strong>Date:</strong> ${inv.date}<br>
                        <strong>Items:</strong> ${inv.items.length}<br>
                        <strong>Total:</strong> ₹${inv.total}
                    </p>
                    <div class="mt-3">
                        <button class="btn btn-danger btn-sm me-2" onclick="event.stopPropagation(); deleteInvoice(${inv.id})">
                            <i class="bi bi-trash"></i> Delete
                        </button>
                        <button class="btn btn-outline-dark btn-sm" onclick="event.stopPropagation(); regeneratePdf(${inv.id})">
                            <i class="bi bi-file-earmark-pdf"></i> PDF
                        </button>
                    </div>
                </div>
            </div>
        </div>
    `).join("");
}

// View invoice details
function viewInvoiceDetails(id) {
    const invoices = JSON.parse(localStorage.getItem("cashMemoInvoices") || "[]");
    const inv = invoices.find(i => i.id === id);
    if (!inv) return;

    const itemsHtml = inv.items.map(item => `
        <tr>
            <td>${item.qty}</td>
            <td>${item.desc}</td>
            <td>${item.rate}</td>
            <td>${item.amount}</td>
        </tr>
    `).join("");

    Swal.fire({
        title: `${inv.customer} - ${inv.date}`,
        html: `
            <div class="text-start">
                <table class="table table-sm table-bordered">
                    <thead class="table-light">
                        <tr>
                            <th>Qty</th>
                            <th>Description</th>
                            <th>Rate</th>
                            <th>Amount</th>
                        </tr>
                    </thead>
                    <tbody>${itemsHtml}</tbody>
                    <tfoot>
                        <tr>
                            <th colspan="3" class="text-end">Total</th>
                            <th>₹${inv.total}</th>
                        </tr>
                    </tfoot>
                </table>
            </div>
        `,
        width: "800px",
        showCancelButton: true,
        confirmButtonText: "Regenerate PDF",
        cancelButtonText: "Close",
        confirmButtonColor: "#007bff"
    }).then(result => {
        if (result.isConfirmed) {
            regeneratePdf(id);
        }
    });
}

// Delete invoice
function deleteInvoice(id) {
    Swal.fire({
        title: "Delete Invoice?",
        text: "This cannot be undone.",
        icon: "warning",
        showCancelButton: true,
        confirmButtonColor: "#d33"
    }).then(res => {
        if (res.isConfirmed) {
            let invoices = JSON.parse(localStorage.getItem("cashMemoInvoices") || "[]");
            invoices = invoices.filter(i => i.id !== id);
            localStorage.setItem("cashMemoInvoices", JSON.stringify(invoices));
            loadInvoices();
            Swal.fire("Deleted!", "", "success");
        }
    });
}

// Regenerate PDF
function regeneratePdf(id) {
    const invoices = JSON.parse(localStorage.getItem("cashMemoInvoices") || "[]");
    const inv = invoices.find(i => i.id === id);
    if (!inv) return;

    const { jsPDF } = window.jspdf;
    const doc = new jsPDF();

    doc.setFontSize(24);
    doc.setFont("helvetica", "bold");
    doc.text("AK Towels", 105, 15, { align: "center" });

    doc.setFontSize(20);
    doc.setFont("helvetica", "normal");
    doc.text("Cash Memo", 105, 25, { align: "center" });

    doc.setFontSize(11);
    doc.setTextColor(100, 100, 100);
    doc.text(`Customer: ${inv.customer}`, 20, 38);
    doc.text(`Date: ${inv.date}`, 140, 38);
    doc.setTextColor(0, 0, 0);

    const tableData = inv.items.map(i => [i.desc, i.qty, i.rate, i.amount]);
    doc.autoTable({ head: [["Description","Qty","Rate","Amount"]], body: tableData, startY: 55, theme: "grid" });

    const finalY = doc.lastAutoTable.finalY;
    doc.setFontSize(14);
    doc.text(`Total: ${inv.total}`, 170, finalY + 15, { align: "right" });
    doc.line(140, finalY + 50, 190, finalY + 50);
    doc.text("Signature", 165, finalY + 55, { align: "center" });

    const fileName = `${inv.customer.replace(/[/\\?%*:|"<>]/g, '_')} - ${inv.date}.pdf`;
    doc.save(fileName);
}

// Clear filters
function clearFilters() {
    document.getElementById("searchCustomer").value = "";
    document.getElementById("searchDate").value = "";
    loadInvoices();
}

// Initialize view
function initViewBill() {
    const searchCustomer = document.getElementById("searchCustomer");
    const searchDate = document.getElementById("searchDate");

    searchCustomer?.addEventListener("input", loadInvoices);
    searchDate?.addEventListener("change", loadInvoices);

    document.getElementById("clearFilters")?.addEventListener("click", clearFilters);

    // Show all invoices by default
    loadInvoices();
}

// Call initViewBill after the view is dynamically loaded
// Initialize the view immediately (after script is loaded dynamically)
if (document.getElementById("invoicesList")) {
    initViewBill();
}

