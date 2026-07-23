/* ============================================================
   HOSTEL MANAGEMENT SYSTEM - Visitors Module
   ============================================================ */

let visitorPage = 1;

function renderVisitors() {
    const search = (document.getElementById('visitorSearch')?.value || '').toLowerCase();
    const statusFilter = document.getElementById('visitorStatusFilter')?.value || '';

    let visitors = DB.getAll('visitors');

    if (search) visitors = visitors.filter(v => (v.name && v.name.toLowerCase().includes(search)) || (v.student && v.student.toLowerCase().includes(search)));
    if (statusFilter) visitors = visitors.filter(v => {
        if (statusFilter === 'Checked In') return v.checkOut === '-' || !v.checkOut;
        if (statusFilter === 'Checked Out') return v.checkOut && v.checkOut !== '-';
        return true;
    });

    const countEl = document.getElementById('visitorCount');
    if (countEl) countEl.textContent = visitors.length + ' visitors';

    const paginated = DB.paginate(visitors, visitorPage, perPage);
    const tbody = document.getElementById('visitorsTableBody');
    if (!tbody) return;

    if (paginated.data.length === 0) {
        tbody.innerHTML = `<tr><td colspan="8"><div class="empty-state"><i class="fas fa-user-friends"></i><h4>No Visitors</h4></div></td></tr>`;
    } else {
        let html = '';
        paginated.data.forEach(v => {
            const isCheckedIn = v.checkOut === '-' || !v.checkOut;
            html += `
                <tr>
                    <td><strong>${v.name || 'N/A'}</strong></td>
                    <td>${v.phone || '-'}</td>
                    <td>${v.student || '-'}</td>
                    <td>${v.relation || '-'}</td>
                    <td>${v.purpose || '-'}</td>
                    <td>${v.checkIn || '-'}</td>
                    <td>${v.checkOut && v.checkOut !== '-' ? v.checkOut : getStatusBadge('Checked In')}</td>
                    <td>
                        <div class="actions">
                            ${isCheckedIn ? `<button class="btn btn-sm btn-warning" onclick="checkOutVisitor('${v.id}')" title="Check Out"><i class="fas fa-sign-out-alt"></i></button>` : ''}
                            <button class="btn btn-sm btn-danger" onclick="deleteVisitor('${v.id}')" title="Delete"><i class="fas fa-trash"></i></button>
                        </div>
                    </td>
                </tr>
            `;
        });
        tbody.innerHTML = html;
    }
    renderPagination(paginated, 'visitorsPagination', 'goToVisitorPage');
}

function goToVisitorPage(page) { visitorPage = page; renderVisitors(); }
function filterVisitors() { visitorPage = 1; renderVisitors(); }

function openAddVisitorModal() {
    document.getElementById('visitorForm').reset();
    document.getElementById('visitorFormId').value = '';
    const select = document.getElementById('vStudent');
    if (select) {
        select.innerHTML = '<option value="">Select Student</option>';
        DB.getAll('students').filter(s => s.status === 'Active').forEach(s => {
            select.innerHTML += `<option value="${s.name}">${s.name} (Room: ${s.room || 'N/A'})</option>`;
        });
    }
    openModal('visitorModal');
}

function saveVisitor() {
    const formId = document.getElementById('visitorFormId').value;
    const now = new Date();
    const checkInStr = now.toISOString().split('T')[0] + ' ' + String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0');

    const data = {
        name: document.getElementById('vName').value.trim(),
        phone: document.getElementById('vPhone').value.trim(),
        cnic: document.getElementById('vCnic').value.trim(),
        relation: document.getElementById('vRelation').value.trim(),
        student: document.getElementById('vStudent').value,
        purpose: document.getElementById('vPurpose').value.trim(),
        checkIn: formId ? undefined : checkInStr,
        checkOut: '-'
    };

    if (!data.name || !data.phone || !data.student || !data.purpose) {
        showToast('Please fill required fields', 'error');
        return;
    }

    if (formId) {
        DB.update('visitors', formId, data);
        showToast('Visitor updated successfully', 'success');
    } else {
        DB.add('visitors', data);
        showToast('Visitor entry recorded', 'success');
    }

    closeModal('visitorModal');
    renderVisitors();
    updateDashboardStats();
}

function checkOutVisitor(id) {
    const now = new Date();
    const checkOutStr = now.toISOString().split('T')[0] + ' ' + String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0');
    DB.update('visitors', id, { checkOut: checkOutStr });
    showToast('Visitor checked out successfully', 'success');
    renderVisitors();
}

function deleteVisitor(id) {
    confirmAction('Delete this visitor record?', () => {
        DB.delete('visitors', id);
        showToast('Visitor record deleted', 'success');
        renderVisitors();
    });
}

// ===== Staff Module =====
let staffPage = 1;

function renderStaff() {
    const search = (document.getElementById('staffSearch')?.value || '').toLowerCase();
    const roleFilter = document.getElementById('staffRoleFilter')?.value || '';

    let staff = DB.getAll('staff');

    if (search) staff = staff.filter(s => s.name && s.name.toLowerCase().includes(search));
    if (roleFilter) staff = staff.filter(s => s.role === roleFilter);

    const countEl = document.getElementById('staffCount');
    if (countEl) countEl.textContent = staff.length + ' staff';

    const paginated = DB.paginate(staff, staffPage, perPage);
    const tbody = document.getElementById('staffTableBody');
    if (!tbody) return;

    if (paginated.data.length === 0) {
        tbody.innerHTML = `<tr><td colspan="7"><div class="empty-state"><i class="fas fa-users-cog"></i><h4>No Staff Members</h4></div></td></tr>`;
    } else {
        let html = '';
        paginated.data.forEach(s => {
            html += `
                <tr>
                    <td><strong>${s.name || 'N/A'}</strong></td>
                    <td><span class="badge badge-primary">${s.role || '-'}</span></td>
                    <td>${s.phone || '-'}</td>
                    <td>${s.email || '-'}</td>
                    <td>${formatCurrency(s.salary || 0)}</td>
                    <td>${getStatusBadge(s.status || 'Active')}</td>
                    <td>
                        <div class="actions">
                            <button class="btn btn-sm btn-primary" onclick="editStaff('${s.id}')" title="Edit"><i class="fas fa-edit"></i></button>
                            <button class="btn btn-sm btn-danger" onclick="deleteStaff('${s.id}')" title="Delete"><i class="fas fa-trash"></i></button>
                        </div>
                    </td>
                </tr>
            `;
        });
        tbody.innerHTML = html;
    }
    renderPagination(paginated, 'staffPagination', 'goToStaffPage');
}

function goToStaffPage(page) { staffPage = page; renderStaff(); }
function filterStaff() { staffPage = 1; renderStaff(); }

function openAddStaffModal() {
    document.getElementById('staffModalTitle').innerHTML = '<i class="fas fa-users-cog" style="color:var(--primary);margin-right:0.5rem;"></i>Add Staff';
    document.getElementById('staffForm').reset();
    document.getElementById('staffFormId').value = '';
    openModal('staffModal');
}

function editStaff(id) {
    const staff = DB.getById('staff', id);
    if (!staff) { showToast('Staff not found', 'error'); return; }
    document.getElementById('staffModalTitle').innerHTML = '<i class="fas fa-user-edit" style="color:var(--primary);margin-right:0.5rem;"></i>Edit Staff';
    document.getElementById('staffFormId').value = id;
    document.getElementById('stName').value = staff.name || '';
    document.getElementById('stRole').value = staff.role || 'Warden';
    document.getElementById('stPhone').value = staff.phone || '';
    document.getElementById('stEmail').value = staff.email || '';
    document.getElementById('stSalary').value = staff.salary || 0;
    document.getElementById('stStatus').value = staff.status || 'Active';
    document.getElementById('stAddress').value = staff.address || '';
    openModal('staffModal');
}

function deleteStaff(id) {
    confirmAction('Delete this staff member?', () => {
        DB.delete('staff', id);
        showToast('Staff member deleted', 'success');
        renderStaff();
    });
}

function saveStaff() {
    const formId = document.getElementById('staffFormId').value;
    const data = {
        name: document.getElementById('stName').value.trim(),
        role: document.getElementById('stRole').value,
        phone: document.getElementById('stPhone').value.trim(),
        email: document.getElementById('stEmail').value.trim(),
        salary: parseFloat(document.getElementById('stSalary').value) || 0,
        status: document.getElementById('stStatus').value,
        address: document.getElementById('stAddress').value.trim()
    };

    if (!data.name) { showToast('Staff name is required', 'error'); return; }

    if (formId) {
        DB.update('staff', formId, data);
        showToast('Staff updated successfully', 'success');
    } else {
        DB.add('staff', data);
        showToast('Staff added successfully', 'success');
    }

    closeModal('staffModal');
    renderStaff();
}

// ===== Notices Module =====
function renderNotices() {
    const container = document.getElementById('noticesGrid');
    if (!container) return;

    const notices = DB.getAll('notices');
    // Sort by created date descending
    notices.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));

    if (notices.length === 0) {
        container.innerHTML = `
            <div style="grid-column:1/-1;">
                <div class="empty-state">
                    <i class="fas fa-bullhorn"></i>
                    <h4>No Notices Posted</h4>
                    <p>Click "Post Notice" to create the first notice.</p>
                </div>
            </div>
        `;
        return;
    }

    const priorityColors = {
        'Normal': 'badge-info',
        'High': 'badge-warning',
        'Urgent': 'badge-danger'
    };

    let html = '';
    notices.forEach(n => {
        html += `
            <div class="card" style="border-left: 4px solid ${n.priority === 'Urgent' ? 'var(--danger)' : n.priority === 'High' ? 'var(--warning)' : 'var(--info)'};">
                <div class="card-header">
                    <div>
                        <h3 style="font-size:1rem;margin-bottom:0.25rem;">${n.title || 'Notice'}</h3>
                        <span class="badge ${priorityColors[n.priority] || 'badge-info'}">${n.priority || 'Normal'}</span>
                        <span class="badge badge-dark" style="margin-left:0.5rem;">${n.category || 'General'}</span>
                    </div>
                    <div class="d-flex gap-2">
                        <button class="btn btn-sm btn-danger" onclick="deleteNotice('${n.id}')"><i class="fas fa-trash"></i></button>
                    </div>
                </div>
                <div class="card-body">
                    <p style="font-size:0.9rem;margin-bottom:0.5rem;">${n.description || ''}</p>
                    <div class="activity-time">Posted: ${formatDate(n.createdAt) || 'Recently'}</div>
                </div>
            </div>
        `;
    });
    container.innerHTML = html;
}

function openAddNoticeModal() {
    document.getElementById('noticeForm').reset();
    document.getElementById('noticeFormId').value = '';
    openModal('noticeModal');
}

function saveNotice() {
    const formId = document.getElementById('noticeFormId').value;
    const data = {
        title: document.getElementById('nTitle').value.trim(),
        category: document.getElementById('nCategory').value,
        priority: document.getElementById('nPriority').value,
        description: document.getElementById('nDescription').value.trim()
    };

    if (!data.title || !data.description) { showToast('Title and description are required', 'error'); return; }

    if (formId) {
        DB.update('notices', formId, data);
        showToast('Notice updated successfully', 'success');
    } else {
        DB.add('notices', data);
        showToast('Notice posted successfully', 'success');
    }

    closeModal('noticeModal');
    renderNotices();
}

function deleteNotice(id) {
    confirmAction('Delete this notice?', () => {
        DB.delete('notices', id);
        showToast('Notice deleted', 'success');
        renderNotices();
    });
}

// ===== Pagination Helper =====
function renderPagination(paginated, containerId, callback) {
    const container = document.getElementById(containerId);
    if (!container) return;

    if (paginated.totalPages <= 1) {
        container.innerHTML = '';
        return;
    }

    let html = '<div class="pagination">';
    html += `<button class="page-item page-link ${paginated.hasPrev ? '' : 'disabled'}" onclick="${callback}(${paginated.page - 1})"><i class="fas fa-chevron-left"></i></button>`;

    for (let i = 1; i <= paginated.totalPages; i++) {
        if (i === 1 || i === paginated.totalPages || Math.abs(i - paginated.page) <= 2) {
            html += `<button class="page-item page-link ${i === paginated.page ? 'active' : ''}" onclick="${callback}(${i})">${i}</button>`;
        } else if (Math.abs(i - paginated.page) === 3) {
            html += `<span class="page-item" style="padding:0 0.5rem;">...</span>`;
        }
    }

    html += `<button class="page-item page-link ${paginated.hasNext ? '' : 'disabled'}" onclick="${callback}(${paginated.page + 1})"><i class="fas fa-chevron-right"></i></button>`;
    html += '</div>';
    container.innerHTML = html;
}
