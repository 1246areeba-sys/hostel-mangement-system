/* ============================================================
   HOSTEL MANAGEMENT SYSTEM - Attendance Module
   ============================================================ */

let attendancePage = 1;

function renderAttendance() {
    const search = (document.getElementById('attendanceSearch')?.value || '').toLowerCase();
    const dateFilter = document.getElementById('attendanceDate')?.value || '';

    let attendance = DB.getAll('attendance');

    if (search) attendance = attendance.filter(a => a.student && a.student.toLowerCase().includes(search));
    if (dateFilter) attendance = attendance.filter(a => a.date === dateFilter);

    // Sort by date descending, then by student name
    attendance.sort((a, b) => {
        const dateCmp = (b.date || '').localeCompare(a.date || '');
        if (dateCmp !== 0) return dateCmp;
        return (a.student || '').localeCompare(b.student || '');
    });

    // Calculate stats based on today or filtered date
    const today = dateFilter || new Date().toISOString().split('T')[0];
    const todayRecords = attendance.filter(a => a.date === today);
    const present = todayRecords.filter(a => a.status === 'Present').length;
    const absent = todayRecords.filter(a => a.status === 'Absent').length;
    const total = todayRecords.length;
    const percentage = total > 0 ? ((present / total) * 100).toFixed(1) : 0;

    document.getElementById('attPresent').textContent = present;
    document.getElementById('attAbsent').textContent = absent;
    const attPctEl = document.getElementById('attPercentage');
    if (attPctEl) attPctEl.textContent = percentage + '%';

    const countEl = document.getElementById('attendanceCount');
    if (countEl) countEl.textContent = attendance.length + ' records';

    const paginated = DB.paginate(attendance, attendancePage, 15);
    const tbody = document.getElementById('attendanceTableBody');
    if (!tbody) return;

    if (paginated.data.length === 0) {
        tbody.innerHTML = `<tr><td colspan="5"><div class="empty-state"><i class="fas fa-clipboard-check"></i><h4>No Attendance Records</h4></div></td></tr>`;
    } else {
        let html = '';
        paginated.data.forEach(a => {
            html += `
                <tr>
                    <td>${a.student || 'N/A'}</td>
                    <td>${formatDate(a.date)}</td>
                    <td>${getStatusBadge(a.status)}</td>
                    <td>${a.remarks || '-'}</td>
                    <td>
                        <div class="actions">
                            <button class="btn btn-sm btn-danger" onclick="deleteAttendanceRecord('${a.id}')" title="Delete"><i class="fas fa-trash"></i></button>
                        </div>
                    </td>
                </tr>
            `;
        });
        tbody.innerHTML = html;
    }
    renderPagination(paginated, 'attendancePagination', 'goToAttendancePage');
}

function goToAttendancePage(page) { attendancePage = page; renderAttendance(); }
function filterAttendance() { attendancePage = 1; renderAttendance(); }

function openMarkAttendanceModal() {
    const modal = document.getElementById('attendanceModal');
    const dateInput = document.getElementById('attDate');
    const tbody = document.getElementById('attendanceMarkBody');

    if (!dateInput || !tbody) return;

    dateInput.value = new Date().toISOString().split('T')[0];
    const students = DB.getAll('students').filter(s => s.status === 'Active');

    if (students.length === 0) {
        showToast('No active students found', 'warning');
        return;
    }

    let html = '';
    students.forEach(s => {
        html += `
            <tr>
                <td>${s.name}</td>
                <td>${s.room || 'N/A'}</td>
                <td>
                    <select class="form-select" style="width:auto;padding:0.25rem 1.5rem 0.25rem 0.5rem;font-size:0.8rem;" data-student="${s.name}">
                        <option value="Present">Present</option>
                        <option value="Absent">Absent</option>
                        <option value="Leave">Leave</option>
                        <option value="Late">Late</option>
                    </select>
                </td>
                <td>
                    <input type="text" class="form-control" style="padding:0.25rem 0.5rem;font-size:0.8rem;width:120px;" placeholder="Remarks" data-remark="${s.name}">
                </td>
            </tr>
        `;
    });
    tbody.innerHTML = html;

    openModal('attendanceModal');
}

function saveAttendance() {
    const date = document.getElementById('attDate').value;
    if (!date) { showToast('Please select a date', 'error'); return; }

    const rows = document.querySelectorAll('#attendanceMarkBody tr');
    let count = 0;

    rows.forEach(row => {
        const statusSelect = row.querySelector('select');
        const remarkInput = row.querySelector('input');
        const studentName = statusSelect ? statusSelect.dataset.student : '';
        const status = statusSelect ? statusSelect.value : 'Present';
        const remarks = remarkInput ? remarkInput.value : '';

        if (studentName) {
            // Check if attendance already exists for this student on this date
            const existing = DB.getAll('attendance').filter(a => a.student === studentName && a.date === date);
            if (existing.length > 0) {
                DB.update('attendance', existing[0].id, { status: status, remarks: remarks });
            } else {
                DB.add('attendance', {
                    student: studentName,
                    date: date,
                    status: status,
                    remarks: remarks
                });
            }
            count++;
        }
    });

    showToast('Attendance saved for ' + count + ' students', 'success');
    closeModal('attendanceModal');
    renderAttendance();
    updateDashboardStats();
}

function deleteAttendanceRecord(id) {
    confirmAction('Delete this attendance record?', () => {
        DB.delete('attendance', id);
        showToast('Attendance record deleted', 'success');
        renderAttendance();
        updateDashboardStats();
    });
}
