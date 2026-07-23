/* ============================================================
   HOSTEL MANAGEMENT SYSTEM - Dashboard Module
   ============================================================ */

// ===== Chart Instances =====
let admissionsChart = null;
let occupancyChart = null;
let feeChart = null;
let studentStatsChart = null;

// ===== Initialize Dashboard =====
function initDashboard() {
    updateDashboardStats();
    initCharts();
}

// ===== Update Dashboard Stats =====
function updateDashboardStats() {
    const students = DB.getAll('students');
    const rooms = DB.getAll('rooms');
    const fees = DB.getAll('fees');
    const leaveRequests = DB.getAll('leave');
    const complaints = DB.getAll('complaints');
    const visitors = DB.getAll('visitors');

    // Total Students
    const totalStudents = students.length;
    animateNumber('statTotalStudents', totalStudents);

    // Available & Occupied Rooms
    const availableRooms = rooms.filter(r => r.status === 'Available').length;
    const occupiedRooms = rooms.filter(r => r.status === 'Occupied').length;
    animateNumber('statAvailableRooms', availableRooms);
    animateNumber('statOccupiedRooms', occupiedRooms);

    // Monthly Income (current month fees collected)
    const currentMonth = new Date().toLocaleString('en-US', { month: 'long' });
    const currentYear = new Date().getFullYear();
    const monthlyCollected = fees
        .filter(f => f.month === currentMonth && f.year == currentYear && f.status === 'Paid')
        .reduce((sum, f) => sum + (parseFloat(f.total) || 0), 0);
    animateCurrency('statMonthlyIncome', monthlyCollected);

    // Pending Fees
    const pendingFees = fees
        .filter(f => f.status === 'Pending' || f.status === 'Overdue')
        .reduce((sum, f) => sum + (parseFloat(f.total) || 0), 0);
    animateCurrency('statPendingFees', pendingFees);

    // Leave Requests - pending
    const pendingLeaves = leaveRequests.filter(l => l.status === 'Pending').length;
    animateNumber('statLeaveRequests', pendingLeaves);

    // Complaints - pending/in progress
    const openComplaints = complaints.filter(c => c.status === 'Pending' || c.status === 'In Progress').length;
    animateNumber('statComplaints', openComplaints);

    // Visitors Today
    const today = new Date().toISOString().split('T')[0];
    const todayVisitors = visitors.filter(v => {
        return v.checkIn && v.checkIn.startsWith(today);
    }).length;
    animateNumber('statVisitors', todayVisitors);
}

// ===== Animate Numbers =====
function animateNumber(elementId, target) {
    const el = document.getElementById(elementId);
    if (!el) return;
    const start = 0;
    const duration = 1000;
    const startTime = performance.now();

    function update(currentTime) {
        const elapsed = currentTime - startTime;
        const progress = Math.min(elapsed / duration, 1);
        // Ease out cubic
        const eased = 1 - Math.pow(1 - progress, 3);
        const current = Math.floor(start + (target - start) * eased);
        el.textContent = current.toLocaleString();

        if (progress < 1) {
            requestAnimationFrame(update);
        } else {
            el.textContent = target.toLocaleString();
        }
    }

    requestAnimationFrame(update);
}

function animateCurrency(elementId, target) {
    const el = document.getElementById(elementId);
    if (!el) return;
    const symbol = document.getElementById('settingCurrency')?.value || '$';
    const start = 0;
    const duration = 1000;
    const startTime = performance.now();

    function update(currentTime) {
        const elapsed = currentTime - startTime;
        const progress = Math.min(elapsed / duration, 1);
        const eased = 1 - Math.pow(1 - progress, 3);
        const current = (start + (target - start) * eased);
        el.textContent = symbol + Math.floor(current).toLocaleString();

        if (progress < 1) {
            requestAnimationFrame(update);
        } else {
            el.textContent = symbol + target.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 });
        }
    }

    requestAnimationFrame(update);
}

// ===== Initialize Charts =====
function initCharts() {
    createAdmissionsChart();
    createOccupancyChart();
    createFeeChart();
    createStudentStatsChart();
}

// ===== Update Charts (on page refresh) =====
function updateCharts() {
    if (admissionsChart) admissionsChart.destroy();
    if (occupancyChart) occupancyChart.destroy();
    if (feeChart) feeChart.destroy();
    if (studentStatsChart) studentStatsChart.destroy();
    initCharts();
}

// ===== Monthly Admissions Chart =====
function createAdmissionsChart() {
    const ctx = document.getElementById('admissionsChart');
    if (!ctx) return;

    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

    // Get admissions data from students
    const students = DB.getAll('students');
    const admissionsData = months.map((month, index) => {
        return students.filter(s => {
            if (!s.admissionDate) return false;
            const d = new Date(s.admissionDate);
            return d.getMonth() === index;
        }).length;
    });

    admissionsChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: months,
            datasets: [{
                label: 'Admissions',
                data: admissionsData,
                borderColor: '#6C3CE1',
                backgroundColor: 'rgba(108, 60, 225, 0.1)',
                fill: true,
                tension: 0.4,
                pointBackgroundColor: '#6C3CE1',
                pointBorderColor: '#fff',
                pointBorderWidth: 2,
                pointRadius: 4,
                pointHoverRadius: 6,
                borderWidth: 3
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    display: false
                },
                tooltip: {
                    backgroundColor: 'rgba(255,255,255,0.9)',
                    titleColor: '#111827',
                    bodyColor: '#6B7280',
                    borderColor: '#E5E7EB',
                    borderWidth: 1,
                    cornerRadius: 8,
                    boxPadding: 6
                }
            },
            scales: {
                x: {
                    grid: {
                        display: false
                    },
                    ticks: {
                        color: '#9CA3AF',
                        font: { size: 11 }
                    }
                },
                y: {
                    beginAtZero: true,
                    grid: {
                        color: 'rgba(0,0,0,0.06)'
                    },
                    ticks: {
                        color: '#9CA3AF',
                        font: { size: 11 },
                        stepSize: 1
                    }
                }
            }
        }
    });
}

// ===== Room Occupancy Chart =====
function createOccupancyChart() {
    const ctx = document.getElementById('occupancyChart');
    if (!ctx) return;

    const rooms = DB.getAll('rooms');
    const available = rooms.filter(r => r.status === 'Available').length;
    const occupied = rooms.filter(r => r.status === 'Occupied').length;
    const maintenance = rooms.filter(r => r.status === 'Under Maintenance').length;

    occupancyChart = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: ['Available', 'Occupied', 'Maintenance'],
            datasets: [{
                data: [available, occupied, maintenance],
                backgroundColor: ['#10B981', '#6C3CE1', '#F59E0B'],
                borderWidth: 0,
                hoverOffset: 8
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            cutout: '65%',
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: {
                        padding: 16,
                        usePointStyle: true,
                        pointStyle: 'circle',
                        color: '#9CA3AF',
                        font: { size: 11 }
                    }
                }
            }
        }
    });
}

// ===== Monthly Fee Collection Chart =====
function createFeeChart() {
    const ctx = document.getElementById('feeChart');
    if (!ctx) return;

    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const fees = DB.getAll('fees');

    const collectedData = months.map((month, index) => {
        return fees
            .filter(f => f.month === month && f.year == 2026 && f.status === 'Paid')
            .reduce((sum, f) => sum + (parseFloat(f.total) || 0), 0);
    });

    const pendingData = months.map((month, index) => {
        return fees
            .filter(f => f.month === month && f.year == 2026 && f.status === 'Pending')
            .reduce((sum, f) => sum + (parseFloat(f.total) || 0), 0);
    });

    feeChart = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: months,
            datasets: [
                {
                    label: 'Collected',
                    data: collectedData,
                    backgroundColor: 'rgba(16, 185, 129, 0.8)',
                    borderColor: '#10B981',
                    borderWidth: 1,
                    borderRadius: 4
                },
                {
                    label: 'Pending',
                    data: pendingData,
                    backgroundColor: 'rgba(245, 158, 11, 0.8)',
                    borderColor: '#F59E0B',
                    borderWidth: 1,
                    borderRadius: 4
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'top',
                    labels: {
                        usePointStyle: true,
                        pointStyle: 'rectRounded',
                        color: '#9CA3AF',
                        font: { size: 11 },
                        padding: 16
                    }
                }
            },
            scales: {
                x: {
                    grid: { display: false },
                    ticks: { color: '#9CA3AF', font: { size: 10 } }
                },
                y: {
                    beginAtZero: true,
                    grid: { color: 'rgba(0,0,0,0.06)' },
                    ticks: {
                        color: '#9CA3AF',
                        font: { size: 10 },
                        callback: function (value) {
                            return '$' + value;
                        }
                    }
                }
            }
        }
    });
}

// ===== Student Statistics Chart =====
function createStudentStatsChart() {
    const ctx = document.getElementById('studentStatsChart');
    if (!ctx) return;

    const students = DB.getAll('students');
    const male = students.filter(s => s.gender === 'Male').length;
    const female = students.filter(s => s.gender === 'Female').length;

    // Courses distribution
    const courses = {};
    students.forEach(s => {
        const course = s.course || 'Other';
        courses[course] = (courses[course] || 0) + 1;
    });

    const courseLabels = Object.keys(courses);
    const courseData = Object.values(courses);
    const colors = ['#6C3CE1', '#10B981', '#F59E0B', '#EF4444', '#3B82F6', '#EC4899', '#14B8A6'];

    studentStatsChart = new Chart(ctx, {
        type: 'polarArea',
        data: {
            labels: courseLabels.length > 0 ? courseLabels : ['Male', 'Female'],
            datasets: [{
                data: courseLabels.length > 0 ? courseData : [male, female],
                backgroundColor: colors.slice(0, courseLabels.length || 2),
                borderWidth: 0
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: {
                        padding: 12,
                        usePointStyle: true,
                        pointStyle: 'circle',
                        color: '#9CA3AF',
                        font: { size: 10 }
                    }
                }
            },
            scales: {
                r: {
                    grid: { color: 'rgba(0,0,0,0.06)' },
                    ticks: {
                        display: false
                    }
                }
            }
        }
    });
}

// ===== Generate Report Functions =====
function generateReport(type) {
    let title, columns, rows, filename;

    switch (type) {
        case 'students':
            const students = DB.getAll('students');
            title = 'Student Report';
            columns = ['ID', 'Name', 'Father Name', 'Gender', 'Phone', 'Room', 'Course', 'Status'];
            rows = students.map(s => [s.id || 'N/A', s.name, s.father || '-', s.gender, s.phone, s.room || 'N/A', s.course || '-', s.status]);
            filename = 'Student_Report';
            break;

        case 'rooms':
            const rooms = DB.getAll('rooms');
            title = 'Room Report';
            columns = ['Room', 'Block', 'Floor', 'Category', 'Capacity', 'Occupied', 'Rent', 'Status'];
            rows = rooms.map(r => [r.number, r.block, r.floor, r.category, r.capacity, r.occupied || 0, '$' + r.rent, r.status]);
            filename = 'Room_Report';
            break;

        case 'fees':
            const fees = DB.getAll('fees');
            title = 'Fee Report';
            columns = ['Invoice', 'Student', 'Month', 'Total', 'Paid', 'Pending', 'Status'];
            rows = fees.map(f => [f.invoice, f.student, f.month + ' ' + f.year, '$' + (f.total || 0), '$' + (f.paid || 0), '$' + (f.pending || 0), f.status]);
            filename = 'Fee_Report';
            break;

        case 'attendance':
            const attendance = DB.getAll('attendance');
            title = 'Attendance Report';
            columns = ['Student', 'Date', 'Status', 'Remarks'];
            rows = attendance.map(a => [a.student, formatDate(a.date), a.status, a.remarks || '-']);
            filename = 'Attendance_Report';
            break;

        case 'leave':
            const leaves = DB.getAll('leave');
            title = 'Leave Report';
            columns = ['Student', 'Type', 'From', 'To', 'Days', 'Reason', 'Status'];
            rows = leaves.map(l => [l.student, l.type, formatDate(l.fromDate), formatDate(l.toDate), l.days, l.reason, l.status]);
            filename = 'Leave_Report';
            break;

        case 'complaints':
            const complaints = DB.getAll('complaints');
            title = 'Complaint Report';
            columns = ['Student', 'Category', 'Description', 'Date', 'Status'];
            rows = complaints.map(c => [c.student, c.category, c.description, formatDate(c.createdAt), c.status]);
            filename = 'Complaint_Report';
            break;

        default:
            showToast('Report type not available', 'warning');
            return;
    }

    // Show export options
    const modal = document.createElement('div');
    modal.className = 'modal-overlay active';
    modal.innerHTML = `
        <div class="modal modal-sm" style="animation: scaleIn 0.3s ease;">
            <div class="modal-header">
                <h3><i class="fas fa-file-export" style="color:var(--primary);margin-right:0.5rem;"></i>Export ${title}</h3>
                <button class="modal-close" onclick="this.closest('.modal-overlay').remove()">&times;</button>
            </div>
            <div class="modal-body text-center">
                <p style="margin-bottom:1.5rem;">${rows.length} records found. Choose export format:</p>
                <div class="d-flex gap-3 justify-center" style="flex-wrap:wrap;">
                    <button class="btn btn-danger" onclick="exportToPDF('${title}', ${JSON.stringify(columns)}, ${JSON.stringify(rows)}, '${filename}');this.closest('.modal-overlay').remove()">
                        <i class="fas fa-file-pdf"></i> PDF
                    </button>
                    <button class="btn btn-success" onclick="exportToExcel('${title}', ${JSON.stringify(columns)}, ${JSON.stringify(rows)}, '${filename}');this.closest('.modal-overlay').remove()">
                        <i class="fas fa-file-excel"></i> Excel
                    </button>
                    <button class="btn btn-info" onclick="exportToCSV(${JSON.stringify(columns)}, ${JSON.stringify(rows)}, '${filename}');this.closest('.modal-overlay').remove()">
                        <i class="fas fa-file-csv"></i> CSV
                    </button>
                    <button class="btn btn-outline" onclick="printReport('${title}');this.closest('.modal-overlay').remove()">
                        <i class="fas fa-print"></i> Print
                    </button>
                </div>
            </div>
        </div>
    `;
    document.body.appendChild(modal);
}

// ===== Export Functions for Individual Modules =====

function exportStudents() {
    const students = DB.getAll('students');
    if (students.length === 0) {
        showToast('No students to export', 'warning');
        return;
    }
    const columns = ['ID', 'Name', 'Father Name', 'Gender', 'Phone', 'Room', 'Course', 'Status'];
    const rows = students.map(s => [s.id, s.name, s.father || '-', s.gender, s.phone, s.room || 'N/A', s.course || '-', s.status]);
    showExportModal('Student Report', columns, rows, 'Students_Report');
}

function exportRooms() {
    const rooms = DB.getAll('rooms');
    if (rooms.length === 0) { showToast('No rooms to export', 'warning'); return; }
    const columns = ['Room', 'Block', 'Floor', 'Category', 'Capacity', 'Rent', 'Status'];
    const rows = rooms.map(r => [r.number, r.block, r.floor, r.category, r.capacity, '$' + r.rent, r.status]);
    showExportModal('Room Report', columns, rows, 'Rooms_Report');
}

function exportFees() {
    const fees = DB.getAll('fees');
    if (fees.length === 0) { showToast('No fees to export', 'warning'); return; }
    const columns = ['Invoice', 'Student', 'Month', 'Total', 'Paid', 'Pending', 'Status'];
    const rows = fees.map(f => [f.invoice, f.student, f.month, '$' + (f.total || 0), '$' + (f.paid || 0), '$' + (f.pending || 0), f.status]);
    showExportModal('Fee Report', columns, rows, 'Fees_Report');
}

function exportLeaves() {
    const leaves = DB.getAll('leave');
    if (leaves.length === 0) { showToast('No leaves to export', 'warning'); return; }
    const columns = ['Student', 'Type', 'From', 'To', 'Days', 'Status'];
    const rows = leaves.map(l => [l.student, l.type, formatDate(l.fromDate), formatDate(l.toDate), l.days, l.status]);
    showExportModal('Leave Report', columns, rows, 'Leaves_Report');
}

function exportComplaints() {
    const complaints = DB.getAll('complaints');
    if (complaints.length === 0) { showToast('No complaints to export', 'warning'); return; }
    const columns = ['Student', 'Category', 'Description', 'Status'];
    const rows = complaints.map(c => [c.student, c.category, c.description, c.status]);
    showExportModal('Complaint Report', columns, rows, 'Complaints_Report');
}

function exportAttendance() {
    const attendance = DB.getAll('attendance');
    if (attendance.length === 0) { showToast('No attendance records to export', 'warning'); return; }
    const columns = ['Student', 'Date', 'Status', 'Remarks'];
    const rows = attendance.map(a => [a.student, formatDate(a.date), a.status, a.remarks || '-']);
    showExportModal('Attendance Report', columns, rows, 'Attendance_Report');
}

function exportVisitors() {
    const visitors = DB.getAll('visitors');
    if (visitors.length === 0) { showToast('No visitors to export', 'warning'); return; }
    const columns = ['Name', 'Phone', 'Student', 'Purpose', 'Check In', 'Check Out'];
    const rows = visitors.map(v => [v.name, v.phone, v.student, v.purpose, v.checkIn, v.checkOut || '-']);
    showExportModal('Visitor Report', columns, rows, 'Visitors_Report');
}

function exportStaff() {
    const staff = DB.getAll('staff');
    if (staff.length === 0) { showToast('No staff to export', 'warning'); return; }
    const columns = ['Name', 'Role', 'Phone', 'Email', 'Salary', 'Status'];
    const rows = staff.map(s => [s.name, s.role, s.phone, s.email, '$' + s.salary, s.status]);
    showExportModal('Staff Report', columns, rows, 'Staff_Report');
}

// ===== Generic Export Modal =====
function showExportModal(title, columns, rows, filename) {
    const modal = document.createElement('div');
    modal.className = 'modal-overlay active';
    modal.innerHTML = `
        <div class="modal modal-sm" style="animation: scaleIn 0.3s ease;">
            <div class="modal-header">
                <h3><i class="fas fa-file-export" style="color:var(--primary);margin-right:0.5rem;"></i>Export ${title}</h3>
                <button class="modal-close" onclick="this.closest('.modal-overlay').remove()">&times;</button>
            </div>
            <div class="modal-body text-center">
                <p style="margin-bottom:1.5rem;">${rows.length} records found. Choose export format:</p>
                <div class="d-flex gap-3 justify-center" style="flex-wrap:wrap;">
                    <button class="btn btn-danger" onclick="exportToPDF('${title}', ${JSON.stringify(columns)}, ${JSON.stringify(rows)}, '${filename}');this.closest('.modal-overlay').remove()">
                        <i class="fas fa-file-pdf"></i> PDF
                    </button>
                    <button class="btn btn-success" onclick="exportToExcel('${title}', ${JSON.stringify(columns)}, ${JSON.stringify(rows)}, '${filename}');this.closest('.modal-overlay').remove()">
                        <i class="fas fa-file-excel"></i> Excel
                    </button>
                    <button class="btn btn-info" onclick="exportToCSV(${JSON.stringify(columns)}, ${JSON.stringify(rows)}, '${filename}');this.closest('.modal-overlay').remove()">
                        <i class="fas fa-file-csv"></i> CSV
                    </button>
                    <button class="btn btn-outline" onclick="printReport('${title}');this.closest('.modal-overlay').remove()">
                        <i class="fas fa-print"></i> Print
                    </button>
                </div>
            </div>
        </div>
    `;
    document.body.appendChild(modal);
}
