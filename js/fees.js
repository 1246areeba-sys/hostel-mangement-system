/* ============================================================
   HOSTEL MANAGEMENT SYSTEM - Fees Module
   ============================================================ */

let feePage = 1;

function renderFees() {
    const search = (document.getElementById('feeSearch')?.value || '').toLowerCase();
    const statusFilter = document.getElementById('feeStatusFilter')?.value || '';

    let fees = DB.getAll('fees');

    if (search) {
        fees = fees.filter(f =>
            (f.student && f.student.toLowerCase().includes(search)) ||
            (f.invoice && f.invoice.toLowerCase().includes(search))
        );
    }
    if (statusFilter) fees = fees.filter(f => f.status === statusFilter);

    // Calculate summary
    const totalCollected = fees.filter(f => f.status === 'Paid').reduce((s, f) => s + (parseFloat(f.total) || 0), 0);
    const totalPending = fees.filter(f => f.status === 'Pending' || f.status === 'Overdue').reduce((s, f) => s + (parseFloat(f.total) || 0), 0);
    const totalTransactions = fees.length;
    const collectionRate = totalCollected + totalPending > 0 ? ((totalCollected / (totalCollected + totalPending)) * 100).toFixed(1) : 0;

    document.getElementById('feeCollected').textContent = formatCurrency(totalCollected);
    document.getElementById('feePending').textContent = formatCurrency(totalPending);
    document.getElementById('feeTransactions').textContent = totalTransactions;
    document.getElementById('feeCollectionRate').textContent = collectionRate + '%';

    const countEl = document.getElementById('feeCount');
    if (countEl) countEl.textContent = fees.length + ' fees';

    const paginated = DB.paginate(fees, feePage, perPage);
    const tbody = document.getElementById('feesTableBody');
    if (!tbody) return;

    if (paginated.data.length === 0) {
        tbody.innerHTML = `<tr><td colspan="7"><div class="empty-state"><i class="fas fa-money-bill-wave"></i><h4>No Fees Found</h4></div></td></tr>`;
    } else {
        let html = '';
        paginated.data.forEach(f => {
            html += `
                <tr>
                    <td><strong>${f.invoice || 'N/A'}</strong></td>
                    <td>${f.student || 'N/A'}</td>
                    <td>${formatCurrency(f.total || 0)}</td>
                    <td>${f.month || ''} ${f.year || ''}</td>
                    <td>${formatDate(f.dueDate)}</td>
                    <td>${getStatusBadge(f.status)}</td>
                    <td>
                        <div class="actions">
                            <button class="btn btn-sm btn-info" onclick="viewFee('${f.id}')" title="View"><i class="fas fa-receipt"></i></button>
                            <button class="btn btn-sm btn-danger" onclick="deleteFee('${f.id}')" title="Delete"><i class="fas fa-trash"></i></button>
                        </div>
                    </td>
                </tr>
            `;
        });
        tbody.innerHTML = html;
    }
    renderPagination(paginated, 'feesPagination', 'goToFeePage');
}

function goToFeePage(page) { feePage = page; renderFees(); }
function filterFees() { feePage = 1; renderFees(); }

function openAddFeeModal() {
    document.getElementById('feeForm').reset();
    // Populate student dropdown
    const select = document.getElementById('fStudent');
    if (select) {
        select.innerHTML = '<option value="">Select Student</option>';
        DB.getAll('students').filter(s => s.status === 'Active').forEach(s => {
            select.innerHTML += `<option value="${s.name}">${s.name} (${s.id})</option>`;
        });
    }
    // Set default values
    document.getElementById('fRoomRent').value = document.getElementById('settingSingleRent')?.value || 500;
    document.getElementById('fMessCharges').value = document.getElementById('settingMessCharges')?.value || 200;
    document.getElementById('fLaundry').value = document.getElementById('settingLaundryCharges')?.value || 50;
    openModal('feeModal');
}

function saveFee() {
    const data = {
        student: document.getElementById('fStudent').value,
        invoice: 'INV-' + (DB.count('fees') + 1).toString().padStart(3, '0'),
        month: document.getElementById('fMonth').value,
        year: document.getElementById('fYear').value,
        roomRent: parseFloat(document.getElementById('fRoomRent').value) || 0,
        messCharges: parseFloat(document.getElementById('fMessCharges').value) || 0,
        electricity: parseFloat(document.getElementById('fElectricity').value) || 0,
        laundry: parseFloat(document.getElementById('fLaundry').value) || 0,
        fine: parseFloat(document.getElementById('fFine').value) || 0,
        discount: parseFloat(document.getElementById('fDiscount').value) || 0,
        paymentMethod: document.getElementById('fPaymentMethod').value,
        status: document.getElementById('fStatus').value,
        dueDate: new Date(document.getElementById('fYear').value, new Date(Date.parse(document.getElementById('fMonth').value + " 1, 2026")).getMonth(), 10).toISOString().split('T')[0],
        paymentDate: document.getElementById('fStatus').value === 'Paid' ? new Date().toISOString().split('T')[0] : '-'
    };

    if (!data.student) { showToast('Please select a student', 'error'); return; }

    data.total = data.roomRent + data.messCharges + data.electricity + data.laundry + data.fine - data.discount;
    data.paid = data.status === 'Paid' ? data.total : 0;
    data.pending = data.status === 'Paid' ? 0 : data.total;

    DB.add('fees', data);
    showToast('Fee generated successfully', 'success');
    closeModal('feeModal');
    renderFees();
    updateDashboardStats();
}

function viewFee(id) {
    const fee = DB.getById('fees', id);
    if (!fee) { showToast('Fee record not found', 'error'); return; }
    showToast('Invoice: ' + (fee.invoice || 'N/A') + ' | Total: ' + formatCurrency(fee.total) + ' | Status: ' + fee.status, 'info');
}

function deleteFee(id) {
    confirmAction('Delete this fee record?', () => {
        DB.delete('fees', id);
        showToast('Fee record deleted', 'success');
        renderFees();
        updateDashboardStats();
    });
}
