/* ============================================================
   HOSTEL MANAGEMENT SYSTEM - Leave Module
   ============================================================ */

let leavePage = 1;

function renderLeaves() {
    const search = (document.getElementById('leaveSearch')?.value || '').toLowerCase();
    const statusFilter = document.getElementById('leaveStatusFilter')?.value || '';
    const typeFilter = document.getElementById('leaveTypeFilter')?.value || '';

    let leaves = DB.getAll('leave');

    if (search) leaves = leaves.filter(l => l.student && l.student.toLowerCase().includes(search));
    if (statusFilter) leaves = leaves.filter(l => l.status === statusFilter);
    if (typeFilter) leaves = leaves.filter(l => l.type === typeFilter);

    const countEl = document.getElementById('leaveCount');
    if (countEl) countEl.textContent = leaves.length + ' leaves';

    const paginated = DB.paginate(leaves, leavePage, perPage);
    const tbody = document.getElementById('leaveTableBody');
    if (!tbody) return;

    if (paginated.data.length === 0) {
        tbody.innerHTML = `<tr><td colspan="8"><div class="empty-state"><i class="fas fa-calendar-alt"></i><h4>No Leave Records</h4></div></td></tr>`;
    } else {
        let html = '';
        paginated.data.forEach(l => {
            const days = l.days || (l.fromDate && l.toDate ? daysBetween(l.fromDate, l.toDate) + 1 : '-');
            html += `
                <tr>
                    <td>${l.student || 'N/A'}</td>
                    <td><span class="badge badge-info">${l.type || '-'}</span></td>
                    <td>${formatDate(l.fromDate)}</td>
                    <td>${formatDate(l.toDate)}</td>
                    <td>${days}</td>
                    <td style="max-width:150px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${l.reason || '-'}</td>
                    <td>${getStatusBadge(l.status)}</td>
                    <td>
                        <div class="actions">
                            ${l.status === 'Pending' ? `
                                <button class="btn btn-sm btn-success" onclick="updateLeaveStatus('${l.id}','Approved')" title="Approve"><i class="fas fa-check"></i></button>
                                <button class="btn btn-sm btn-danger" onclick="updateLeaveStatus('${l.id}','Rejected')" title="Reject"><i class="fas fa-times"></i></button>
                            ` : ''}
                            <button class="btn btn-sm btn-danger" onclick="deleteLeave('${l.id}')" title="Delete"><i class="fas fa-trash"></i></button>
                        </div>
                    </td>
                </tr>
            `;
        });
        tbody.innerHTML = html;
    }
    renderPagination(paginated, 'leavePagination', 'goToLeavePage');
}

function goToLeavePage(page) { leavePage = page; renderLeaves(); }
function filterLeaves() { leavePage = 1; renderLeaves(); }

function openAddLeaveModal() {
    document.getElementById('leaveForm').reset();
    document.getElementById('leaveFormId').value = '';
    const select = document.getElementById('lStudent');
    if (select) {
        select.innerHTML = '<option value="">Select Student</option>';
        DB.getAll('students').filter(s => s.status === 'Active').forEach(s => {
            select.innerHTML += `<option value="${s.name}">${s.name}</option>`;
        });
    }
    openModal('leaveModal');
}

function saveLeave() {
    const formId = document.getElementById('leaveFormId').value;
    const fromDate = document.getElementById('lFrom').value;
    const toDate = document.getElementById('lTo').value;
    const days = fromDate && toDate ? daysBetween(fromDate, toDate) + 1 : 1;

    const data = {
        student: document.getElementById('lStudent').value,
        type: document.getElementById('lType').value,
        fromDate: fromDate,
        toDate: toDate,
        days: days,
        reason: document.getElementById('lReason').value.trim(),
        emergencyContact: document.getElementById('lEmergencyContact').value.trim(),
        status: document.getElementById('lStatus').value
    };

    if (!data.student || !data.reason || !data.fromDate || !data.toDate) {
        showToast('Please fill all required fields', 'error');
        return;
    }

    if (formId) {
        DB.update('leave', formId, data);
        showToast('Leave updated successfully', 'success');
    } else {
        DB.add('leave', data);
        showToast('Leave applied successfully', 'success');
    }

    closeModal('leaveModal');
    renderLeaves();
    updateDashboardStats();
}

function updateLeaveStatus(id, status) {
    DB.update('leave', id, { status: status });
    showToast('Leave ' + status.toLowerCase() + ' successfully', status === 'Approved' ? 'success' : 'warning');
    renderLeaves();
}

function deleteLeave(id) {
    confirmAction('Delete this leave record?', () => {
        DB.delete('leave', id);
        showToast('Leave record deleted', 'success');
        renderLeaves();
    });
}
