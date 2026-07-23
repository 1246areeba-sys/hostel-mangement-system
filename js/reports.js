/* ============================================================
   HOSTEL MANAGEMENT SYSTEM - Reports Module
   ============================================================ */

// Reports functionality is primarily handled in dashboard.js
// This file provides additional report-specific features

// ===== Generate Comprehensive Report =====
function generateComprehensiveReport() {
    const students = DB.getAll('students');
    const rooms = DB.getAll('rooms');
    const fees = DB.getAll('fees');
    const attendance = DB.getAll('attendance');
    const complaints = DB.getAll('complaints');
    const visitors = DB.getAll('visitors');

    const totalStudents = students.length;
    const activeStudents = students.filter(s => s.status === 'Active').length;
    const totalRooms = rooms.length;
    const occupiedRooms = rooms.filter(r => r.status === 'Occupied').length;
    const totalCollected = fees.filter(f => f.status === 'Paid').reduce((s, f) => s + (parseFloat(f.total) || 0), 0);
    const totalPending = fees.filter(f => f.status === 'Pending' || f.status === 'Overdue').reduce((s, f) => s + (parseFloat(f.total) || 0), 0);
    const pendingComplaints = complaints.filter(c => c.status === 'Pending').length;

    const today = new Date().toISOString().split('T')[0];
    const todayAttendance = attendance.filter(a => a.date === today);
    const presentToday = todayAttendance.filter(a => a.status === 'Present').length;

    const reportData = [
        ['Total Students', totalStudents],
        ['Active Students', activeStudents],
        ['Total Rooms', totalRooms],
        ['Occupied Rooms', occupiedRooms],
        ['Available Rooms', totalRooms - occupiedRooms],
        ['Total Fees Collected', '$' + totalCollected.toLocaleString()],
        ['Pending Fees', '$' + totalPending.toLocaleString()],
        ['Collection Rate', totalCollected + totalPending > 0 ? ((totalCollected / (totalCollected + totalPending)) * 100).toFixed(1) + '%' : '0%'],
        ['Pending Complaints', pendingComplaints],
        ['Present Today', presentToday],
        ['Total Visitors', visitors.length]
    ];

    const columns = ['Metric', 'Value'];
    const rows = reportData;
    exportToPDF('Hostel Management - Comprehensive Report', columns, rows, 'Comprehensive_Report');
    showToast('Comprehensive report generated successfully', 'success');
}

// ===== Generate Monthly Summary =====
function generateMonthlySummary(month, year) {
    const fees = DB.getAll('fees');
    const monthFees = fees.filter(f => f.month === month && f.year == year);

    const collected = monthFees.filter(f => f.status === 'Paid').reduce((s, f) => s + (parseFloat(f.total) || 0), 0);
    const pending = monthFees.filter(f => f.status === 'Pending').reduce((s, f) => s + (parseFloat(f.total) || 0), 0);

    const columns = ['Description', 'Amount'];
    const rows = [
        ['Total Collected', '$' + collected.toLocaleString()],
        ['Total Pending', '$' + pending.toLocaleString()],
        ['Total Fees', '$' + (collected + pending).toLocaleString()],
        ['Collection Rate', ((collected / (collected + pending || 1)) * 100).toFixed(1) + '%']
    ];

    exportToPDF('Monthly Summary - ' + month + ' ' + year, columns, rows, 'Monthly_Summary_' + month + '_' + year);
    showToast('Monthly summary generated', 'success');
}

// ===== Dashboard Report Button =====
document.addEventListener('DOMContentLoaded', function () {
    // Add comprehensive report button to dashboard
    const reportsSection = document.querySelector('#page-reports .row');
    if (reportsSection) {
        const comprehensiveCard = document.createElement('div');
        comprehensiveCard.className = 'card card-hover';
        comprehensiveCard.style.cursor = 'pointer';
        comprehensiveCard.onclick = generateComprehensiveReport;
        comprehensiveCard.innerHTML = `
            <div class="card-body text-center">
                <i class="fas fa-chart-bar" style="font-size:2.5rem;color:#6C3CE1;margin-bottom:0.75rem;"></i>
                <h5>Comprehensive Report</h5>
                <p style="font-size:0.85rem;">Complete system-wide analytics report</p>
                <button class="btn btn-sm btn-primary"><i class="fas fa-file-pdf"></i> Generate</button>
            </div>
        `;
        // Insert as second child
        const secondChild = reportsSection.children[1];
        if (secondChild) {
            reportsSection.insertBefore(comprehensiveCard, secondChild);
        } else {
            reportsSection.appendChild(comprehensiveCard);
        }
    }
});
