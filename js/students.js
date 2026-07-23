/* ============================================================
   HOSTEL MANAGEMENT SYSTEM - Students Module
   ============================================================ */

// ===== State =====
let studentSortField = 'name';
let studentSortDir = 'asc';
let studentPage = 1;
const perPage = 10;

// ===== Render Students Table =====
function renderStudents() {
    const search = (document.getElementById('studentSearch')?.value || '').toLowerCase();
    const genderFilter = document.getElementById('studentGenderFilter')?.value || '';
    const statusFilter = document.getElementById('studentStatusFilter')?.value || '';

    let students = DB.getAll('students');

    // Apply filters
    if (search) {
        students = students.filter(s =>
            (s.name && s.name.toLowerCase().includes(search)) ||
            (s.phone && s.phone.includes(search)) ||
            (s.id && s.id.toLowerCase().includes(search)) ||
            (s.room && s.room.toLowerCase().includes(search))
        );
    }
    if (genderFilter) {
        students = students.filter(s => s.gender === genderFilter);
    }
    if (statusFilter) {
        students = students.filter(s => s.status === statusFilter);
    }

    // Sort
    students = DB.sort(students, studentSortField, studentSortDir);

    // Update count
    const countEl = document.getElementById('studentCount');
    if (countEl) countEl.textContent = students.length + ' students';

    // Paginate
    const paginated = DB.paginate(students, studentPage, perPage);

    // Render table
    const tbody = document.getElementById('studentsTableBody');
    if (!tbody) return;

    if (paginated.data.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="7">
                    <div class="empty-state">
                        <i class="fas fa-user-graduate"></i>
                        <h4>No Students Found</h4>
                        <p>Click "Add Student" to add the first student.</p>
                    </div>
                </td>
            </tr>
        `;
    } else {
        let html = '';
        paginated.data.forEach(s => {
            html += `
                <tr>
                    <td><strong>${s.id || 'N/A'}</strong></td>
                    <td>
                        <div class="d-flex align-center gap-2">
                            <div class="avatar avatar-sm" style="display:flex;align-items:center;justify-content:center;background:var(--primary-gradient);color:white;font-size:0.75rem;font-weight:600;">
                                ${(s.name || 'S').charAt(0).toUpperCase()}
                            </div>
                            ${s.name || 'N/A'}
                        </div>
                    </td>
                    <td>${s.gender || '-'}</td>
                    <td>${s.phone || '-'}</td>
                    <td>${s.room || 'N/A'}</td>
                    <td>${getStatusBadge(s.status || 'Active')}</td>
                    <td>
                        <div class="actions">
                            <button class="btn btn-sm btn-info" onclick="viewStudent('${s.id}')" title="View">
                                <i class="fas fa-eye"></i>
                            </button>
                            <button class="btn btn-sm btn-primary" onclick="editStudent('${s.id}')" title="Edit">
                                <i class="fas fa-edit"></i>
                            </button>
                            <button class="btn btn-sm btn-danger" onclick="deleteStudent('${s.id}')" title="Delete">
                                <i class="fas fa-trash"></i>
                            </button>
                        </div>
                    </td>
                </tr>
            `;
        });
        tbody.innerHTML = html;
    }

    // Pagination
    renderStudentPagination(paginated);
}

// ===== Pagination =====
function renderStudentPagination(paginated) {
    const container = document.getElementById('studentsPagination');
    if (!container) return;

    if (paginated.totalPages <= 1) {
        container.innerHTML = '';
        return;
    }

    let html = '<div class="pagination">';

    html += `<button class="page-item page-link ${paginated.hasPrev ? '' : 'disabled'}" onclick="goToStudentPage(${paginated.page - 1})">
        <i class="fas fa-chevron-left"></i>
    </button>`;

    for (let i = 1; i <= paginated.totalPages; i++) {
        if (i === 1 || i === paginated.totalPages || Math.abs(i - paginated.page) <= 2) {
            html += `<button class="page-item page-link ${i === paginated.page ? 'active' : ''}" onclick="goToStudentPage(${i})">${i}</button>`;
        } else if (Math.abs(i - paginated.page) === 3) {
            html += `<span class="page-item" style="padding:0 0.5rem;">...</span>`;
        }
    }

    html += `<button class="page-item page-link ${paginated.hasNext ? '' : 'disabled'}" onclick="goToStudentPage(${paginated.page + 1})">
        <i class="fas fa-chevron-right"></i>
    </button>`;

    html += '</div>';
    container.innerHTML = html;
}

function goToStudentPage(page) {
    studentPage = page;
    renderStudents();
}

// ===== Filter Students =====
function filterStudents() {
    studentPage = 1;
    renderStudents();
}

// ===== Sort Students =====
function sortStudents(field) {
    if (studentSortField === field) {
        studentSortDir = studentSortDir === 'asc' ? 'desc' : 'asc';
    } else {
        studentSortField = field;
        studentSortDir = 'asc';
    }
    renderStudents();
}

// ===== Open Add Student Modal =====
function openAddStudentModal() {
    document.getElementById('studentModalTitle').innerHTML = '<i class="fas fa-user-graduate" style="color:var(--primary);margin-right:0.5rem;"></i>Add Student';
    document.getElementById('studentForm').reset();
    document.getElementById('studentFormId').value = '';

    // Populate room dropdown
    populateStudentRoomDropdown();

    // Set default dates
    document.getElementById('sAdmissionDate').value = new Date().toISOString().split('T')[0];

    openModal('studentModal');
}

function editStudent(id) {
    const student = DB.getById('students', id);
    if (!student) {
        showToast('Student not found', 'error');
        return;
    }

    document.getElementById('studentModalTitle').innerHTML = '<i class="fas fa-user-edit" style="color:var(--primary);margin-right:0.5rem;"></i>Edit Student';
    document.getElementById('studentFormId').value = id;

    document.getElementById('sName').value = student.name || '';
    document.getElementById('sFather').value = student.father || '';
    document.getElementById('sCnic').value = student.cnic || '';
    document.getElementById('sDob').value = student.dob || '';
    document.getElementById('sGender').value = student.gender || 'Male';
    document.getElementById('sBlood').value = student.blood || 'A+';
    document.getElementById('sPhone').value = student.phone || '';
    document.getElementById('sEmail').value = student.email || '';
    document.getElementById('sAddress').value = student.address || '';
    document.getElementById('sCourse').value = student.course || '';
    document.getElementById('sDepartment').value = student.department || '';
    document.getElementById('sSemester').value = student.semester || '';
    document.getElementById('sCollege').value = student.college || '';
    document.getElementById('sEmergency').value = student.emergency || '';
    document.getElementById('sAdmissionDate').value = student.admissionDate || '';
    document.getElementById('sStatus').value = student.status || 'Active';

    populateStudentRoomDropdown(student.room);

    openModal('studentModal');
}

function viewStudent(id) {
    const student = DB.getById('students', id);
    if (!student) {
        showToast('Student not found', 'error');
        return;
    }

    const modal = document.createElement('div');
    modal.className = 'modal-overlay active';
    modal.innerHTML = `
        <div class="modal modal-lg" style="animation: scaleIn 0.3s ease;">
            <div class="modal-header">
                <h3><i class="fas fa-user-graduate" style="color:var(--primary);margin-right:0.5rem;"></i>Student Profile</h3>
                <button class="modal-close" onclick="this.closest('.modal-overlay').remove()">&times;</button>
            </div>
            <div class="modal-body">
                <div class="profile-header" style="padding:1.5rem;margin-bottom:1rem;">
                    <div class="profile-img" style="width:80px;height:80px;border-radius:50%;background:var(--primary-gradient);display:flex;align-items:center;justify-content:center;font-size:2rem;color:white;font-weight:700;flex-shrink:0;">
                        ${(student.name || 'S').charAt(0).toUpperCase()}
                    </div>
                    <div class="profile-info">
                        <h2>${student.name || 'N/A'}</h2>
                        <p>${student.id || ''} | ${student.course || ''} | ${student.semester || ''}</p>
                        <span>${getStatusBadge(student.status || 'Active')}</span>
                    </div>
                </div>
                <div class="detail-grid">
                    <div class="detail-item">
                        <span class="label">Father Name</span>
                        <span class="value">${student.father || '-'}</span>
                    </div>
                    <div class="detail-item">
                        <span class="label">CNIC</span>
                        <span class="value">${student.cnic || '-'}</span>
                    </div>
                    <div class="detail-item">
                        <span class="label">Gender</span>
                        <span class="value">${student.gender || '-'}</span>
                    </div>
                    <div class="detail-item">
                        <span class="label">Blood Group</span>
                        <span class="value">${student.blood || '-'}</span>
                    </div>
                    <div class="detail-item">
                        <span class="label">Phone</span>
                        <span class="value">${student.phone || '-'}</span>
                    </div>
                    <div class="detail-item">
                        <span class="label">Email</span>
                        <span class="value">${student.email || '-'}</span>
                    </div>
                    <div class="detail-item">
                        <span class="label">Address</span>
                        <span class="value">${student.address || '-'}</span>
                    </div>
                    <div class="detail-item">
                        <span class="label">Room Number</span>
                        <span class="value">${student.room || 'Not Allotted'}</span>
                    </div>
                    <div class="detail-item">
                        <span class="label">Department</span>
                        <span class="value">${student.department || '-'}</span>
                    </div>
                    <div class="detail-item">
                        <span class="label">College</span>
                        <span class="value">${student.college || '-'}</span>
                    </div>
                    <div class="detail-item">
                        <span class="label">Emergency Contact</span>
                        <span class="value">${student.emergency || '-'}</span>
                    </div>
                    <div class="detail-item">
                        <span class="label">Admission Date</span>
                        <span class="value">${formatDate(student.admissionDate) || '-'}</span>
                    </div>
                </div>
            </div>
            <div class="modal-footer">
                <button class="btn btn-ghost" onclick="this.closest('.modal-overlay').remove()">Close</button>
                <button class="btn btn-primary" onclick="this.closest('.modal-overlay').remove();editStudent('${student.id}')">
                    <i class="fas fa-edit"></i> Edit
                </button>
            </div>
        </div>
    `;
    document.body.appendChild(modal);
}

function deleteStudent(id) {
    confirmAction('Are you sure you want to delete this student?', () => {
        DB.delete('students', id);
        showToast('Student deleted successfully', 'success');
        renderStudents();
        updateDashboardStats();
    });
}

// ===== Save Student =====
function saveStudent() {
    const formId = document.getElementById('studentFormId').value;
    const data = {
        name: document.getElementById('sName').value.trim(),
        father: document.getElementById('sFather').value.trim(),
        cnic: document.getElementById('sCnic').value.trim(),
        dob: document.getElementById('sDob').value,
        gender: document.getElementById('sGender').value,
        blood: document.getElementById('sBlood').value,
        phone: document.getElementById('sPhone').value.trim(),
        email: document.getElementById('sEmail').value.trim(),
        address: document.getElementById('sAddress').value.trim(),
        course: document.getElementById('sCourse').value.trim(),
        department: document.getElementById('sDepartment').value.trim(),
        semester: document.getElementById('sSemester').value.trim(),
        college: document.getElementById('sCollege').value.trim(),
        emergency: document.getElementById('sEmergency').value.trim(),
        room: document.getElementById('sRoom').value,
        admissionDate: document.getElementById('sAdmissionDate').value,
        status: document.getElementById('sStatus').value
    };

    // Validation
    if (!data.name || !data.father) {
        showToast('Name and Father Name are required', 'error');
        return;
    }

    if (formId) {
        // Update existing
        DB.update('students', formId, data);
        showToast('Student updated successfully', 'success');
    } else {
        // Add new with auto ID
        const count = DB.count('students') + 1;
        data.id = 'STU' + String(count).padStart(4, '0');
        DB.add('students', data);
        showToast('Student added successfully', 'success');
    }

    closeModal('studentModal');
    renderStudents();
    updateDashboardStats();
}

// ===== Populate Room Dropdown =====
function populateStudentRoomDropdown(selectedRoom) {
    const select = document.getElementById('sRoom');
    if (!select) return;

    const rooms = DB.getAll('rooms');
    select.innerHTML = '<option value="">Not Allotted</option>';

    // Add available rooms
    rooms.filter(r => r.status === 'Available').forEach(r => {
        const sel = r.number === selectedRoom ? 'selected' : '';
        select.innerHTML += `<option value="${r.number}" ${sel}>${r.number} (${r.category}) - ${r.block}</option>`;
    });

    // Add currently selected room if occupied
    if (selectedRoom) {
        const occupied = rooms.find(r => r.number === selectedRoom && r.status === 'Occupied');
        if (occupied) {
            select.innerHTML += `<option value="${occupied.number}" selected>${occupied.number} (${occupied.category}) - ${occupied.block} [Current]</option>`;
        }
    }
}
