/* ============================================================
   HOSTEL MANAGEMENT SYSTEM - Complaints Module
   ============================================================ */

let complaintPage = 1;

function renderComplaints() {
    const search = (document.getElementById('complaintSearch')?.value || '').toLowerCase();
    const categoryFilter = document.getElementById('complaintCategoryFilter')?.value || '';
    const statusFilter = document.getElementById('complaintStatusFilter')?.value || '';

    let complaints = DB.getAll('complaints');

    if (search) complaints = complaints.filter(c => (c.student && c.student.toLowerCase().includes(search)) || (c.description && c.description.toLowerCase().includes(search)));
    if (categoryFilter) complaints = complaints.filter(c => c.category === categoryFilter);
    if (statusFilter) complaints = complaints.filter(c => c.status === statusFilter);

    const countEl = document.getElementById('complaintCount');
    if (countEl) countEl.textContent = complaints.length + ' complaints';

    const paginated = DB.paginate(complaints, complaintPage, perPage);
    const tbody = document.getElementById('complaintsTableBody');
    if (!tbody) return;

    if (paginated.data.length === 0) {
        tbody.innerHTML = `<tr><td colspan="7"><div class="empty-state"><i class="fas fa-exclamation-triangle"></i><h4>No Complaints</h4></div></td></tr>`;
    } else {
        let html = '';
        paginated.data.forEach((c, i) => {
            html += `
                <tr>
                    <td>#${(complaintPage - 1) * perPage + i + 1}</td>
                    <td>${c.student || 'N/A'}</td>
                    <td><span class="badge badge-info">${c.category || '-'}</span></td>
                    <td style="max-width:200px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${c.description || '-'}</td>
                    <td>${formatDate(c.createdAt)}</td>
                    <td>${getStatusBadge(c.status)}</td>
                    <td>
                        <div class="actions">
                            ${c.status === 'Pending' ? `<button class="btn btn-sm btn-info" onclick="updateComplaintStatus('${c.id}','In Progress')" title="In Progress"><i class="fas fa-spinner"></i></button>` : ''}
                            ${c.status !== 'Resolved' ? `<button class="btn btn-sm btn-success" onclick="updateComplaintStatus('${c.id}','Resolved')" title="Resolve"><i class="fas fa-check"></i></button>` : ''}
                            <button class="btn btn-sm btn-danger" onclick="deleteComplaint('${c.id}')" title="Delete"><i class="fas fa-trash"></i></button>
                        </div>
                    </td>
                </tr>
            `;
        });
        tbody.innerHTML = html;
    }
    renderPagination(paginated, 'complaintsPagination', 'goToComplaintPage');
}

function goToComplaintPage(page) { complaintPage = page; renderComplaints(); }
function filterComplaints() { complaintPage = 1; renderComplaints(); }

function openAddComplaintModal() {
    document.getElementById('complaintForm').reset();
    document.getElementById('complaintFormId').value = '';
    const select = document.getElementById('cStudent');
    if (select) {
        select.innerHTML = '<option value="">Select Student</option>';
        DB.getAll('students').filter(s => s.status === 'Active').forEach(s => {
            select.innerHTML += `<option value="${s.name}">${s.name}</option>`;
        });
    }
    openModal('complaintModal');
}

function saveComplaint() {
    const formId = document.getElementById('complaintFormId').value;
    const data = {
        student: document.getElementById('cStudent').value,
        category: document.getElementById('cCategory').value,
        description: document.getElementById('cDescription').value.trim(),
        status: document.getElementById('cStatus').value
    };

    if (!data.student || !data.description) { showToast('Please fill required fields', 'error'); return; }

    if (formId) {
        DB.update('complaints', formId, data);
        showToast('Complaint updated successfully', 'success');
    } else {
        DB.add('complaints', data);
        showToast('Complaint submitted successfully', 'success');
    }

    closeModal('complaintModal');
    renderComplaints();
    updateDashboardStats();
}

function updateComplaintStatus(id, status) {
    DB.update('complaints', id, { status: status });
    showToast('Complaint status updated to ' + status, 'success');
    renderComplaints();
}

function deleteComplaint(id) {
    confirmAction('Delete this complaint?', () => {
        DB.delete('complaints', id);
        showToast('Complaint deleted', 'success');
        renderComplaints();
        updateDashboardStats();
    });
}
