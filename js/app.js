/* ============================================================
   HOSTEL MANAGEMENT SYSTEM - Main Application Script
   Author: Senior Full Stack Developer
   Version: 1.0.0
   ============================================================ */

// ===== Application State =====
const AppState = {
    currentPage: 'dashboard',
    currentUser: null,
    theme: localStorage.getItem('hms_theme') || 'light',
    sidebarCollapsed: localStorage.getItem('hms_sidebar') === 'true',
    dataLoaded: false
};

// ===== Data Store (localStorage) =====
const DB = {
    // Get all data from localStorage
    getAll(key) {
        try {
            const data = localStorage.getItem('hms_' + key);
            return data ? JSON.parse(data) : [];
        } catch (e) {
            console.error('Error reading ' + key + ':', e);
            return [];
        }
    },

    // Save data to localStorage
    setAll(key, data) {
        try {
            localStorage.setItem('hms_' + key, JSON.stringify(data));
            return true;
        } catch (e) {
            console.error('Error saving ' + key + ':', e);
            showToast('Failed to save data to localStorage', 'error');
            return false;
        }
    },

    // Get single item by ID
    getById(key, id) {
        const data = this.getAll(key);
        return data.find(item => item.id == id) || null;
    },

    // Add new item
    add(key, item) {
        const data = this.getAll(key);
        item.id = Date.now() + '_' + Math.random().toString(36).substr(2, 5);
        item.createdAt = new Date().toISOString();
        item.updatedAt = new Date().toISOString();
        data.push(item);
        return this.setAll(key, data) ? item : null;
    },

    // Update existing item
    update(key, id, updates) {
        const data = this.getAll(key);
        const index = data.findIndex(item => item.id == id);
        if (index === -1) return null;
        data[index] = { ...data[index], ...updates, updatedAt: new Date().toISOString() };
        return this.setAll(key, data) ? data[index] : null;
    },

    // Delete item
    delete(key, id) {
        const data = this.getAll(key);
        const filtered = data.filter(item => item.id != id);
        if (filtered.length === data.length) return false;
        return this.setAll(key, filtered);
    },

    // Clear all data
    clear(key) {
        return this.setAll(key, []);
    },

    // Get next ID (for sequential IDs)
    getNextId(prefix, key) {
        const data = this.getAll(key);
        const maxId = data.reduce((max, item) => {
            const num = parseInt(item.id?.toString().replace(/\D/g, '')) || 0;
            return num > max ? num : max;
        }, 0);
        return prefix + (maxId + 1).toString().padStart(4, '0');
    },

    // Count items
    count(key) {
        return this.getAll(key).length;
    },

    // Filter items
    filter(key, predicate) {
        const data = this.getAll(key);
        return data.filter(predicate);
    },

    // Search items
    search(key, term, fields) {
        const data = this.getAll(key);
        if (!term || term.trim() === '') return data;
        const lowerTerm = term.toLowerCase();
        return data.filter(item => {
            return fields.some(field => {
                const value = String(item[field] || '').toLowerCase();
                return value.includes(lowerTerm);
            });
        });
    },

    // Paginate data
    paginate(data, page = 1, perPage = 10) {
        const total = data.length;
        const totalPages = Math.ceil(total / perPage) || 1;
        const start = (page - 1) * perPage;
        const end = start + perPage;
        return {
            data: data.slice(start, end),
            page,
            perPage,
            total,
            totalPages,
            hasNext: page < totalPages,
            hasPrev: page > 1
        };
    },

    // Sort data
    sort(data, field, direction = 'asc') {
        return [...data].sort((a, b) => {
            const valA = a[field] || '';
            const valB = b[field] || '';
            const compare = String(valA).localeCompare(String(valB), undefined, { numeric: true });
            return direction === 'asc' ? compare : -compare;
        });
    },

    // Get storage usage info
    getStorageInfo() {
        let totalSize = 0;
        let items = {};
        const keys = Object.keys(localStorage).filter(k => k.startsWith('hms_'));
        keys.forEach(key => {
            const size = new Blob([localStorage.getItem(key)]).size;
            totalSize += size;
            items[key] = {
                size: (size / 1024).toFixed(2) + ' KB',
                records: this.getAll(key.replace('hms_', '')).length
            };
        });
        return {
            totalSize: (totalSize / 1024).toFixed(2) + ' KB',
            items
        };
    },

    // Export all data
    exportAll() {
        const exportData = {};
        const keys = Object.keys(localStorage).filter(k => k.startsWith('hms_'));
        keys.forEach(key => {
            exportData[key] = JSON.parse(localStorage.getItem(key));
        });
        return exportData;
    },

    // Import all data
    importAll(data) {
        Object.keys(data).forEach(key => {
            if (key.startsWith('hms_')) {
                localStorage.setItem(key, JSON.stringify(data[key]));
            }
        });
        return true;
    }
};

// ===== Toast Notification System =====
function showToast(message, type = 'info', duration = 4000) {
    const container = document.getElementById('toastContainer');
    if (!container) return;

    const icons = {
        success: 'fa-check-circle',
        error: 'fa-exclamation-circle',
        warning: 'fa-exclamation-triangle',
        info: 'fa-info-circle'
    };

    const toast = document.createElement('div');
    toast.className = 'toast ' + type;
    toast.innerHTML = `
        <div class="toast-icon">
            <i class="fas ${icons[type] || icons.info}"></i>
        </div>
        <div class="toast-content">
            <div class="toast-title">${type.charAt(0).toUpperCase() + type.slice(1)}</div>
            <div class="toast-message">${message}</div>
        </div>
        <button class="toast-close" onclick="this.parentElement.remove()">
            <i class="fas fa-times"></i>
        </button>
    `;

    container.appendChild(toast);

    setTimeout(() => {
        toast.style.animation = 'fadeOut 0.3s ease forwards';
        setTimeout(() => toast.remove(), 300);
    }, duration);
}

// ===== Modal Functions =====
function openModal(id) {
    const modal = document.getElementById(id);
    if (modal) {
        modal.classList.add('active');
        document.body.style.overflow = 'hidden';
    }
}

function closeModal(id) {
    const modal = document.getElementById(id);
    if (modal) {
        modal.classList.remove('active');
        document.body.style.overflow = '';
    }
}

// Close modal on overlay click
document.addEventListener('click', function (e) {
    if (e.target.classList.contains('modal-overlay')) {
        e.target.classList.remove('active');
        document.body.style.overflow = '';
    }
});

// Close modal on Escape key
document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
        document.querySelectorAll('.modal-overlay.active').forEach(modal => {
            modal.classList.remove('active');
        });
        document.body.style.overflow = '';
    }
});

// ===== Confirmation Dialog =====
function confirmAction(message, callback) {
    const modal = document.createElement('div');
    modal.className = 'modal-overlay active';
    modal.innerHTML = `
        <div class="modal modal-sm" style="animation: scaleIn 0.3s ease;">
            <div class="modal-body">
                <div class="confirm-dialog">
                    <i class="fas fa-exclamation-triangle" style="color:var(--warning);font-size:3rem;"></i>
                    <h4>Confirm Action</h4>
                    <p>${message}</p>
                    <div class="confirm-actions">
                        <button class="btn btn-ghost" id="confirmCancel">Cancel</button>
                        <button class="btn btn-danger" id="confirmOk">Confirm</button>
                    </div>
                </div>
            </div>
        </div>
    `;
    document.body.appendChild(modal);

    modal.querySelector('#confirmCancel').addEventListener('click', () => {
        modal.remove();
        document.body.style.overflow = '';
    });

    modal.querySelector('#confirmOk').addEventListener('click', () => {
        modal.remove();
        document.body.style.overflow = '';
        if (callback) callback();
    });

    modal.addEventListener('click', (e) => {
        if (e.target === modal) {
            modal.remove();
            document.body.style.overflow = '';
        }
    });
}

// ===== Sidebar Functions =====
function toggleSidebar() {
    const sidebar = document.getElementById('sidebar');
    sidebar.classList.toggle('collapsed');
    AppState.sidebarCollapsed = sidebar.classList.contains('collapsed');
    localStorage.setItem('hms_sidebar', AppState.sidebarCollapsed);
}

function toggleMobileSidebar() {
    const sidebar = document.getElementById('sidebar');
    const overlay = document.getElementById('sidebarOverlay');
    sidebar.classList.toggle('mobile-open');
    overlay.classList.toggle('active');
}

// ===== Theme Functions =====
function toggleTheme() {
    const newTheme = AppState.theme === 'light' ? 'dark' : 'light';
    setTheme(newTheme);
}

function setTheme(theme) {
    AppState.theme = theme;
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('hms_theme', theme);

    const themeIcon = document.querySelector('#themeToggle i');
    if (themeIcon) {
        themeIcon.className = theme === 'light' ? 'fas fa-moon' : 'fas fa-sun';
    }

    const themeSwitch = document.getElementById('settingsThemeSwitch');
    if (themeSwitch) {
        themeSwitch.classList.toggle('active', theme === 'dark');
    }

    // Dispatch theme change event
    window.dispatchEvent(new CustomEvent('themeChanged', { detail: { theme } }));
}

// ===== Navigation Functions =====
function navigateTo(page) {
    // Hide all pages
    document.querySelectorAll('.page-section').forEach(section => {
        section.classList.remove('active');
    });

    // Show target page
    const targetPage = document.getElementById('page-' + page);
    if (targetPage) {
        targetPage.classList.add('active');
        targetPage.style.animation = 'fadeIn 0.3s ease';
    }

    // Update sidebar
    document.querySelectorAll('.sidebar-nav .nav-link').forEach(link => {
        link.classList.remove('active');
        if (link.dataset.page === page) {
            link.classList.add('active');
        }
    });

    // Update page title
    const pageTitles = {
        dashboard: 'Dashboard',
        students: 'Student Management',
        rooms: 'Room Management',
        fees: 'Fee Management',
        leave: 'Leave Management',
        attendance: 'Attendance Management',
        complaints: 'Complaint Management',
        visitors: 'Visitor Management',
        staff: 'Staff Management',
        notices: 'Notice Board',
        reports: 'Reports',
        settings: 'Settings'
    };

    const pageTitle = document.getElementById('pageTitle');
    if (pageTitle) {
        pageTitle.textContent = pageTitles[page] || 'Dashboard';
    }

    AppState.currentPage = page;

    // Refresh page data
    refreshPageData(page);
}

function refreshPageData(page) {
    switch (page) {
        case 'dashboard':
            updateDashboardStats();
            updateCharts();
            break;
        case 'students':
            if (typeof renderStudents === 'function') renderStudents();
            break;
        case 'rooms':
            if (typeof renderRooms === 'function') renderRooms();
            break;
        case 'fees':
            if (typeof renderFees === 'function') renderFees();
            break;
        case 'leave':
            if (typeof renderLeaves === 'function') renderLeaves();
            break;
        case 'attendance':
            if (typeof renderAttendance === 'function') renderAttendance();
            break;
        case 'complaints':
            if (typeof renderComplaints === 'function') renderComplaints();
            break;
        case 'visitors':
            if (typeof renderVisitors === 'function') renderVisitors();
            break;
        case 'staff':
            if (typeof renderStaff === 'function') renderStaff();
            break;
        case 'notices':
            if (typeof renderNotices === 'function') renderNotices();
            break;
    }
}

// ===== Authentication Functions =====
function checkAuth() {
    const user = JSON.parse(localStorage.getItem('hms_user'));
    if (!user || !user.loggedIn) {
        window.location.href = 'login.html';
        return null;
    }
    return user;
}

function logout() {
    confirmAction('Are you sure you want to logout?', () => {
        localStorage.removeItem('hms_user');
        showToast('Logged out successfully', 'success');
        setTimeout(() => {
            window.location.href = 'login.html';
        }, 500);
    });
}

// ===== User Profile Functions =====
function updateUserUI(user) {
    if (!user) return;

    const nameInitial = user.name ? user.name.charAt(0).toUpperCase() : 'A';
    const roleLabels = {
        admin: 'Administrator',
        warden: 'Warden',
        accountant: 'Accountant',
        student: 'Student'
    };

    // Update sidebar
    const userName = document.getElementById('userName');
    const userRole = document.getElementById('userRole');
    const userAvatar = document.getElementById('userAvatar');
    if (userName) userName.textContent = user.name || 'User';
    if (userRole) userRole.textContent = roleLabels[user.role] || 'User';
    if (userAvatar) userAvatar.textContent = nameInitial;

    // Update top navbar
    const profileName = document.getElementById('profileName');
    const profileRole = document.getElementById('profileRole');
    const profileAvatar = document.getElementById('profileAvatar');
    if (profileName) profileName.textContent = user.name || 'User';
    if (profileRole) profileRole.textContent = roleLabels[user.role] || 'User';
    if (profileAvatar) profileAvatar.textContent = nameInitial;

    // Role-based visibility
    if (user.role === 'student') {
        // Hide admin-only nav items for students
        document.querySelectorAll('[data-page="staff"], [data-page="settings"], [data-page="reports"]').forEach(el => {
            const navItem = el.closest('.nav-item');
            if (navItem) navItem.style.display = 'none';
        });
    }
}

// ===== Clock Function =====
function updateClock() {
    const clockEl = document.getElementById('liveClock');
    const dateEl = document.getElementById('liveDate');
    if (!clockEl || !dateEl) return;

    const now = new Date();
    const hours = String(now.getHours()).padStart(2, '0');
    const minutes = String(now.getMinutes()).padStart(2, '0');
    const seconds = String(now.getSeconds()).padStart(2, '0');

    clockEl.textContent = `${hours}:${minutes}:${seconds}`;

    const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
    dateEl.textContent = now.toLocaleDateString('en-US', options);
}

// ===== Calendar Functions =====
function renderCalendar() {
    const calendarEl = document.getElementById('calendarWidget');
    if (!calendarEl) return;

    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth();

    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const daysInPrevMonth = new Date(year, month, 0).getDate();

    const monthNames = ['January', 'February', 'March', 'April', 'May', 'June',
        'July', 'August', 'September', 'October', 'November', 'December'];
    const dayHeaders = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

    let html = `
        <div class="calendar-header">
            <h6>${monthNames[month]} ${year}</h6>
            <div class="calendar-nav">
                <button onclick="changeMonth(-1)"><i class="fas fa-chevron-left"></i></button>
                <button onclick="changeMonth(1)"><i class="fas fa-chevron-right"></i></button>
            </div>
        </div>
        <div class="calendar-grid">
    `;

    // Day headers
    dayHeaders.forEach(day => {
        html += `<div class="day-header">${day}</div>`;
    });

    // Previous month days
    for (let i = firstDay - 1; i >= 0; i--) {
        html += `<div class="day other-month">${daysInPrevMonth - i}</div>`;
    }

    // Current month days
    for (let day = 1; day <= daysInMonth; day++) {
        const today = now.getDate() === day ? 'today' : '';
        html += `<div class="day ${today}">${day}</div>`;
    }

    // Next month days
    const remainingDays = 42 - (firstDay + daysInMonth);
    for (let day = 1; day <= remainingDays; day++) {
        html += `<div class="day other-month">${day}</div>`;
    }

    html += '</div>';
    calendarEl.innerHTML = html;
}

let calendarDate = new Date();

function changeMonth(delta) {
    calendarDate.setMonth(calendarDate.getMonth() + delta);
    renderCalendarCustom(calendarDate);
}

function renderCalendarCustom(date) {
    const calendarEl = document.getElementById('calendarWidget');
    if (!calendarEl) return;

    const year = date.getFullYear();
    const month = date.getMonth();
    const today = new Date();

    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const daysInPrevMonth = new Date(year, month, 0).getDate();

    const monthNames = ['January', 'February', 'March', 'April', 'May', 'June',
        'July', 'August', 'September', 'October', 'November', 'December'];
    const dayHeaders = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

    let html = `
        <div class="calendar-header">
            <h6>${monthNames[month]} ${year}</h6>
            <div class="calendar-nav">
                <button onclick="changeMonth(-1)"><i class="fas fa-chevron-left"></i></button>
                <button onclick="changeMonth(1)"><i class="fas fa-chevron-right"></i></button>
            </div>
        </div>
        <div class="calendar-grid">
    `;

    dayHeaders.forEach(day => {
        html += `<div class="day-header">${day}</div>`;
    });

    for (let i = firstDay - 1; i >= 0; i--) {
        html += `<div class="day other-month">${daysInPrevMonth - i}</div>`;
    }

    for (let day = 1; day <= daysInMonth; day++) {
        const isToday = today.getDate() === day && today.getMonth() === month && today.getFullYear() === year ? 'today' : '';
        html += `<div class="day ${isToday}">${day}</div>`;
    }

    const remainingDays = 42 - (firstDay + daysInMonth);
    for (let day = 1; day <= remainingDays; day++) {
        html += `<div class="day other-month">${day}</div>`;
    }

    html += '</div>';
    calendarEl.innerHTML = html;
}

// ===== Notification Functions =====
function renderNotifications() {
    const container = document.getElementById('notificationsList');
    if (!container) return;

    const notifications = AppState.notifications || getSampleNotifications();
    AppState.notifications = notifications;

    let html = '';
    notifications.forEach((notif, index) => {
        html += `
            <div class="notification-item ${notif.read ? '' : 'unread'}" onclick="markNotificationRead(${index})">
                <div class="notification-icon">
                    <i class="fas ${notif.icon}" style="color:${notif.color};"></i>
                </div>
                <div class="notification-content">
                    <h6>${notif.title}</h6>
                    <p>${notif.message}</p>
                    <div class="notification-time">${notif.time}</div>
                </div>
            </div>
        `;
    });

    container.innerHTML = html;
    updateNotificationCount(notifications.filter(n => !n.read).length);
}

function getSampleNotifications() {
    return [
        { title: 'New Student Admitted', message: 'Ali Khan has been admitted to Room 201', time: '2 min ago', icon: 'fa-user-graduate', color: 'var(--primary)', read: false },
        { title: 'Fee Payment Received', message: 'Sarah Ahmed paid $750 for monthly fee', time: '15 min ago', icon: 'fa-money-bill-wave', color: 'var(--success)', read: false },
        { title: 'Leave Request', message: 'Ahmed Hassan applied for medical leave', time: '1 hour ago', icon: 'fa-calendar-alt', color: 'var(--info)', read: false },
        { title: 'Complaint Filed', message: 'Room 105 reported water leakage issue', time: '2 hours ago', icon: 'fa-exclamation-triangle', color: 'var(--danger)', read: true },
        { title: 'Visitor Entry', message: 'Mr. John (Father of Ali) checked in', time: '3 hours ago', icon: 'fa-user-friends', color: 'var(--warning)', read: true },
        { title: 'Room Vacated', message: 'Room 305 has been vacated and cleaned', time: '5 hours ago', icon: 'fa-door-open', color: 'var(--success)', read: true }
    ];
}

function updateNotificationCount(count) {
    const badge = document.getElementById('notificationCount');
    if (badge) {
        badge.textContent = count;
        badge.style.display = count > 0 ? 'flex' : 'none';
    }
}

function markNotificationRead(index) {
    if (AppState.notifications && AppState.notifications[index]) {
        AppState.notifications[index].read = true;
        renderNotifications();
    }
}

function toggleNotifications() {
    const panel = document.getElementById('notificationsPanel');
    if (panel) {
        panel.style.display = panel.style.display === 'none' ? 'block' : 'none';
        if (panel.style.display === 'block') {
            renderNotifications();
        }
    }
}

// ===== Global Search =====
function openGlobalSearch() {
    openModal('globalSearchModal');
    setTimeout(() => {
        document.getElementById('globalSearchInput')?.focus();
    }, 100);
}

function handleGlobalSearch(query) {
    const resultsContainer = document.getElementById('globalSearchResults');
    if (!resultsContainer) return;

    if (!query || query.trim().length < 2) {
        resultsContainer.innerHTML = '<p style="text-align:center;color:var(--text-muted);padding:2rem;">Type at least 2 characters to search</p>';
        return;
    }

    const results = [];
    const lowerQuery = query.toLowerCase();

    // Search students
    const students = DB.getAll('students');
    students.forEach(s => {
        if ((s.name && s.name.toLowerCase().includes(lowerQuery)) ||
            (s.phone && s.phone.includes(query)) ||
            (s.id && s.id.toLowerCase().includes(lowerQuery))) {
            results.push({ type: 'Student', label: s.name + ' (Room: ' + (s.room || 'N/A') + ')', page: 'students' });
        }
    });

    // Search rooms
    const rooms = DB.getAll('rooms');
    rooms.forEach(r => {
        if ((r.number && r.number.toLowerCase().includes(lowerQuery)) ||
            (r.block && r.block.toLowerCase().includes(lowerQuery))) {
            results.push({ type: 'Room', label: r.number + ' - ' + r.block + ' (Floor: ' + r.floor + ')', page: 'rooms' });
        }
    });

    // Search fees
    const fees = DB.getAll('fees');
    fees.forEach(f => {
        if (f.invoice && f.invoice.toLowerCase().includes(lowerQuery)) {
            results.push({ type: 'Fee', label: 'Invoice: ' + f.invoice + ' ($' + (f.total || 0) + ')', page: 'fees' });
        }
    });

    if (results.length === 0) {
        resultsContainer.innerHTML = '<p style="text-align:center;color:var(--text-muted);padding:2rem;">No results found for "' + query + '"</p>';
        return;
    }

    let html = '<div class="list-stagger">';
    results.slice(0, 10).forEach((result, i) => {
        html += `
            <div class="activity-item" style="cursor:pointer;" onclick="closeModal('globalSearchModal');navigateTo('${result.page}')">
                <div class="activity-icon ${result.type === 'Student' ? 'primary' : result.type === 'Room' ? 'success' : 'warning'}">
                    <i class="fas ${result.type === 'Student' ? 'fa-user-graduate' : result.type === 'Room' ? 'fa-door-open' : 'fa-money-bill-wave'}"></i>
                </div>
                <div class="activity-content">
                    <p>${result.label}</p>
                    <div class="activity-time">${result.type}</div>
                </div>
            </div>
        `;
    });
    html += '</div>';
    resultsContainer.innerHTML = html;
}

// ===== Activity Feed =====
function renderActivities() {
    const feed = document.getElementById('activityFeed');
    if (!feed) return;

    const activities = [
        { icon: 'fa-user-graduate', color: 'primary', text: 'Ali Khan was admitted to <strong>Room 201</strong>', time: '2 minutes ago' },
        { icon: 'fa-money-bill-wave', color: 'success', text: 'Fee payment of <strong>$750</strong> received from Sarah Ahmed', time: '15 minutes ago' },
        { icon: 'fa-calendar-alt', color: 'info', text: 'Ahmed Hassan applied for <strong>medical leave</strong>', time: '1 hour ago' },
        { icon: 'fa-exclamation-triangle', color: 'danger', text: 'Room 105 reported <strong>water leakage</strong> issue', time: '2 hours ago' },
        { icon: 'fa-user-friends', color: 'warning', text: 'Visitor <strong>Mr. John</strong> checked in to see Ali', time: '3 hours ago' },
        { icon: 'fa-door-open', color: 'success', text: 'Room 305 has been <strong>vacated</strong> and cleaned', time: '5 hours ago' },
        { icon: 'fa-bullhorn', color: 'primary', text: 'New notice: <strong>Holiday announcement</strong> for Friday', time: '6 hours ago' },
        { icon: 'fa-clipboard-check', color: 'info', text: 'Attendance marked for <strong>45 students</strong> today', time: '8 hours ago' }
    ];

    let html = '';
    activities.forEach(act => {
        html += `
            <div class="activity-item">
                <div class="activity-icon ${act.color}">
                    <i class="fas ${act.icon}"></i>
                </div>
                <div class="activity-content">
                    <p>${act.text}</p>
                    <div class="activity-time">${act.time}</div>
                </div>
            </div>
        `;
    });

    feed.innerHTML = html;
}

// ===== Sample Data Generation =====
function generateSampleData() {
    // Check if data already exists
    if (DB.count('students') > 0) return;

    // Sample Students
    const students = [
        { name: 'Ali Khan', father: 'Mohammad Khan', cnic: '12345-6789012-3', gender: 'Male', phone: '+1-234-567-8901', email: 'ali.khan@email.com', blood: 'A+', course: 'BSCS', department: 'Computer Science', semester: '3rd', college: 'City University', room: '101', status: 'Active', emergency: '+1-234-567-8999', address: '123 Main St' },
        { name: 'Sarah Ahmed', father: 'Ahmed Ali', cnic: '12345-6789012-4', gender: 'Female', phone: '+1-234-567-8902', email: 'sarah.ahmed@email.com', blood: 'B+', course: 'BSIT', department: 'IT', semester: '5th', college: 'City University', room: '201', status: 'Active', emergency: '+1-234-567-8998', address: '456 Oak St' },
        { name: 'Ahmed Hassan', father: 'Hassan Raza', cnic: '12345-6789012-5', gender: 'Male', phone: '+1-234-567-8903', email: 'ahmed.hassan@email.com', blood: 'O+', course: 'BBA', department: 'Business', semester: '1st', college: 'Business College', room: '102', status: 'Active', emergency: '+1-234-567-8997', address: '789 Pine St' },
        { name: 'Fatima Noor', father: 'Noor Ahmed', cnic: '12345-6789012-6', gender: 'Female', phone: '+1-234-567-8904', email: 'fatima.noor@email.com', blood: 'AB+', course: 'BSEE', department: 'Engineering', semester: '7th', college: 'Engineering University', room: '202', status: 'Active', emergency: '+1-234-567-8996', address: '321 Elm St' },
        { name: 'Usman Malik', father: 'Malik Ibrahim', cnic: '12345-6789012-7', gender: 'Male', phone: '+1-234-567-8905', email: 'usman.malik@email.com', blood: 'A-', course: 'BSDS', department: 'Data Science', semester: '3rd', college: 'Tech University', room: '103', status: 'Active', emergency: '+1-234-567-8995', address: '654 Maple St' },
        { name: 'Ayesha Bibi', father: 'Mohammad Aslam', cnic: '12345-6789012-8', gender: 'Female', phone: '+1-234-567-8906', email: 'ayesha.bibi@email.com', blood: 'B-', course: 'BSBI', department: 'Bioinformatics', semester: '5th', college: 'Science College', room: '203', status: 'Active', emergency: '+1-234-567-8994', address: '987 Cedar St' },
        { name: 'Bilal Hussain', father: 'Hussain Ahmed', cnic: '12345-6789012-9', gender: 'Male', phone: '+1-234-567-8907', email: 'bilal.hussain@email.com', blood: 'O-', course: 'BSCS', department: 'Computer Science', semester: '1st', college: 'City University', room: '104', status: 'Active', emergency: '+1-234-567-8993', address: '147 Birch St' },
        { name: 'Zainab Ali', father: 'Ali Raza', cnic: '12345-6789013-0', gender: 'Female', phone: '+1-234-567-8908', email: 'zainab.ali@email.com', blood: 'AB-', course: 'BSIT', department: 'IT', semester: '7th', college: 'City University', room: '204', status: 'Active', emergency: '+1-234-567-8992', address: '258 Walnut St' }
    ];

    students.forEach((s, i) => {
        DB.add('students', {
            ...s,
            id: 'STU' + String(i + 1).padStart(4, '0'),
            admissionDate: new Date(2025, 8 + i % 3, 1 + i).toISOString().split('T')[0]
        });
    });

    // Sample Rooms
    const roomConfigs = [
        { number: '101', block: 'Block A', floor: 'Ground', category: 'Single', capacity: 1, rent: 500, status: 'Occupied', furniture: 'Single bed, Desk, Chair, Wardrobe' },
        { number: '102', block: 'Block A', floor: 'Ground', category: 'Double', capacity: 2, rent: 350, status: 'Occupied', furniture: '2 Beds, 2 Desks, 2 Chairs, Wardrobe' },
        { number: '103', block: 'Block A', floor: 'Ground', category: 'Triple', capacity: 3, rent: 250, status: 'Occupied', furniture: '3 Beds, 3 Desks, Chairs, Wardrobe' },
        { number: '104', block: 'Block A', floor: 'Ground', category: 'Single', capacity: 1, rent: 500, status: 'Available', furniture: 'Single bed, Desk, Chair, Wardrobe' },
        { number: '201', block: 'Block B', floor: '1st', category: 'Luxury', capacity: 1, rent: 800, status: 'Occupied', furniture: 'King bed, AC, Sofa, TV, Fridge, Wardrobe' },
        { number: '202', block: 'Block B', floor: '1st', category: 'Double', capacity: 2, rent: 350, status: 'Occupied', furniture: '2 Beds, 2 Desks, Chairs, Wardrobe, Fan' },
        { number: '203', block: 'Block B', floor: '1st', category: 'Single', capacity: 1, rent: 500, status: 'Available', furniture: 'Single bed, Desk, Chair, Wardrobe, Fan' },
        { number: '204', block: 'Block B', floor: '1st', category: 'Triple', capacity: 3, rent: 250, status: 'Occupied', furniture: '3 Beds, 3 Desks, Chairs, Wardrobe' },
        { number: '301', block: 'Block C', floor: '2nd', category: 'Single', capacity: 1, rent: 500, status: 'Available', furniture: 'Single bed, Desk, Chair, Wardrobe' },
        { number: '302', block: 'Block C', floor: '2nd', category: 'Double', capacity: 2, rent: 350, status: 'Under Maintenance', furniture: '2 Beds, Desks, Chairs' },
        { number: '303', block: 'Block C', floor: '2nd', category: 'Luxury', capacity: 1, rent: 800, status: 'Available', furniture: 'King bed, AC, Sofa, TV, Fridge' },
        { number: '304', block: 'Block C', floor: '2nd', category: 'Double', capacity: 2, rent: 350, status: 'Available', furniture: '2 Beds, Desks, Chairs, Fan' }
    ];

    roomConfigs.forEach(r => {
        DB.add('rooms', r);
    });

    // Sample Fees
    const feeStudents = ['Ali Khan', 'Sarah Ahmed', 'Ahmed Hassan', 'Fatima Noor'];
    const months = ['January', 'February', 'March', 'April', 'May', 'June'];
    feeStudents.forEach((name, si) => {
        months.forEach((month, mi) => {
            const total = 500 + 200 + 50 + (si * 25);
            DB.add('fees', {
                student: name,
                invoice: 'INV-' + (si + 1) + '-' + (mi + 1).toString().padStart(2, '0'),
                month: month,
                year: 2026,
                roomRent: 500,
                messCharges: 200,
                electricity: si * 10,
                laundry: 50,
                fine: 0,
                discount: mi === 0 ? 50 : 0,
                total: total,
                paid: mi < 4 ? total : 0,
                pending: mi < 4 ? 0 : total,
                paymentMethod: mi < 4 ? 'Cash' : '-',
                status: mi < 4 ? 'Paid' : 'Pending',
                dueDate: new Date(2026, mi, 10).toISOString().split('T')[0],
                paymentDate: mi < 4 ? new Date(2026, mi, (5 + si)).toISOString().split('T')[0] : '-'
            });
        });
    });

    // Sample Leave Requests
    const leaveTypes = ['Home', 'Medical', 'Emergency', 'Official'];
    const statuses = ['Pending', 'Approved', 'Rejected', 'Approved'];
    const students2 = ['Ali Khan', 'Sarah Ahmed', 'Ahmed Hassan', 'Fatima Noor'];
    students2.forEach((name, i) => {
        DB.add('leave', {
            student: name,
            type: leaveTypes[i],
            fromDate: new Date(2026, 6, 10 + i).toISOString().split('T')[0],
            toDate: new Date(2026, 6, 12 + i).toISOString().split('T')[0],
            days: 2 + i,
            reason: ['Going home for family event', 'Doctor appointment', 'Family emergency', 'Official university work'][i],
            emergencyContact: '+1-234-567-89' + (90 + i),
            status: statuses[i]
        });
    });

    // Sample Complaints
    const complaintData = [
        { student: 'Ahmed Hassan', category: 'Electricity', description: 'Power socket not working in room 102', status: 'Resolved' },
        { student: 'Fatima Noor', category: 'Water', description: 'Water tap leaking in washroom', status: 'In Progress' },
        { student: 'Ali Khan', category: 'Internet', description: 'WiFi not connecting in room 101', status: 'Pending' },
        { student: 'Sarah Ahmed', category: 'Food', description: 'Food quality needs improvement', status: 'Pending' }
    ];
    complaintData.forEach(c => DB.add('complaints', c));

    // Sample Visitors
    DB.add('visitors', { name: 'Mr. John Smith', phone: '+1-234-567-8910', cnic: '12345-6789014-1', relation: 'Father', student: 'Ali Khan', purpose: 'Family Visit', checkIn: '2026-07-21 10:30 AM', checkOut: '-' });
    DB.add('visitors', { name: 'Mrs. Sara Khan', phone: '+1-234-567-8911', cnic: '12345-6789014-2', relation: 'Mother', student: 'Ahmed Hassan', purpose: 'Personal Visit', checkIn: '2026-07-21 02:00 PM', checkOut: '-' });
    DB.add('visitors', { name: 'Mr. Raza Ali', phone: '+1-234-567-8912', cnic: '12345-6789014-3', relation: 'Brother', student: 'Ali Khan', purpose: 'Weekend Meet', checkIn: '2026-07-20 11:00 AM', checkOut: '2026-07-20 05:00 PM' });

    // Sample Staff
    const staffData = [
        { name: 'Mr. Kamran', role: 'Warden', phone: '+1-234-567-8920', email: 'kamran@hostel.com', salary: 1500, status: 'Active', address: 'Staff Quarters' },
        { name: 'Ahmed Security', role: 'Security Guard', phone: '+1-234-567-8921', email: 'security@hostel.com', salary: 800, status: 'Active', address: 'Security Office' },
        { name: 'Mrs. Noreen', role: 'Cleaner', phone: '+1-234-567-8922', email: 'noreen@hostel.com', salary: 500, status: 'Active', address: 'Staff Quarters' },
        { name: 'Chef Hussain', role: 'Cook', phone: '+1-234-567-8923', email: 'hussain@hostel.com', salary: 1000, status: 'Active', address: 'Kitchen Area' }
    ];
    staffData.forEach(s => DB.add('staff', s));

    // Sample Notices
    const notices = [
        { title: 'Holiday Announcement', category: 'Holiday', priority: 'Normal', description: 'The hostel will remain closed on Friday for maintenance work.' },
        { title: 'Fee Due Reminder', category: 'Fee', priority: 'High', description: 'This is a reminder for all students to pay their July fees by the 15th.' },
        { title: 'Emergency Maintenance', category: 'Emergency', priority: 'Urgent', description: 'Water supply will be interrupted from 10 AM to 2 PM for repairs.' }
    ];
    notices.forEach(n => DB.add('notices', n));

    // Sample Attendance
    const today = new Date().toISOString().split('T')[0];
    students.forEach(s => {
        const status = Math.random() > 0.2 ? 'Present' : 'Absent';
        DB.add('attendance', {
            student: s.name,
            date: today,
            status: status,
            remarks: status === 'Absent' ? 'No reason provided' : ''
        });
    });

    // Sample attendance for past days
    for (let d = 1; d <= 5; d++) {
        const date = new Date(2026, 6, 21 - d).toISOString().split('T')[0];
        students.forEach(s => {
            const status = Math.random() > 0.15 ? 'Present' : Math.random() > 0.5 ? 'Absent' : 'Leave';
            DB.add('attendance', {
                student: s.name,
                date: date,
                status: status,
                remarks: status === 'Absent' ? 'No reason' : status === 'Leave' ? 'On leave' : ''
            });
        });
    }

    showToast('Sample data generated successfully!', 'success');
}

// ===== Backup & Restore =====
function backupData() {
    const data = DB.exportAll();
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'hostel-backup-' + new Date().toISOString().split('T')[0] + '.json';
    a.click();
    URL.revokeObjectURL(url);
    showToast('Data backup downloaded successfully!', 'success');
}

function restoreData(event) {
    const file = event.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = function (e) {
        try {
            const data = JSON.parse(e.target.result);
            DB.importAll(data);
            showToast('Data restored successfully! Refreshing...', 'success');
            setTimeout(() => {
                location.reload();
            }, 1500);
        } catch (err) {
            showToast('Invalid backup file!', 'error');
        }
    };
    reader.readAsText(file);
    event.target.value = '';
}

function clearAllData() {
    confirmAction('This will permanently delete ALL data. Are you sure?', () => {
        const keys = Object.keys(localStorage).filter(k => k.startsWith('hms_') && k !== 'hms_user' && k !== 'hms_theme' && k !== 'hms_sidebar');
        keys.forEach(k => localStorage.removeItem(k));
        showToast('All data cleared. Refreshing...', 'success');
        setTimeout(() => location.reload(), 1500);
    });
}

// ===== Settings Functions =====
function saveGeneralSettings() {
    showToast('General settings saved successfully!', 'success');
}

function saveHostelInfo() {
    const name = document.getElementById('settingHostelName')?.value;
    if (name) localStorage.setItem('hms_hostel_name', name);
    showToast('Hostel information saved successfully!', 'success');
}

function saveFeeStructure() {
    showToast('Fee structure saved successfully!', 'success');
}

function saveAppearanceSettings() {
    const collapsed = document.getElementById('settingSidebarCollapsed')?.checked;
    if (collapsed !== undefined) {
        localStorage.setItem('hms_sidebar', collapsed);
        if (collapsed) {
            document.getElementById('sidebar')?.classList.add('collapsed');
        } else {
            document.getElementById('sidebar')?.classList.remove('collapsed');
        }
    }
    showToast('Appearance settings saved!', 'success');
}

// ===== Utility Functions =====
function formatCurrency(amount) {
    const symbol = document.getElementById('settingCurrency')?.value || '$';
    return symbol + parseFloat(amount || 0).toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 2 });
}

function formatDate(dateStr) {
    if (!dateStr || dateStr === '-') return '-';
    const d = new Date(dateStr);
    return d.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
}

function daysBetween(date1, date2) {
    const d1 = new Date(date1);
    const d2 = new Date(date2);
    const diff = Math.abs(d2 - d1);
    return Math.ceil(diff / (1000 * 60 * 60 * 24));
}

function getStatusBadge(status) {
    const statusClasses = {
        'Active': 'badge-success',
        'Inactive': 'badge-danger',
        'Available': 'badge-success',
        'Occupied': 'badge-primary',
        'Under Maintenance': 'badge-warning',
        'Paid': 'badge-success',
        'Pending': 'badge-warning',
        'Overdue': 'badge-danger',
        'Approved': 'badge-success',
        'Rejected': 'badge-danger',
        'Resolved': 'badge-success',
        'In Progress': 'badge-info',
        'Checked In': 'badge-success',
        'Checked Out': 'badge-secondary'
    };
    const cls = statusClasses[status] || 'badge-dark';
    return `<span class="badge ${cls}">${status}</span>`;
}

// ===== Data Export Functions =====
function exportToPDF(title, columns, rows, filename) {
    try {
        const { jsPDF } = window.jspdf;
        const doc = new jsPDF();

        // Add title
        doc.setFontSize(18);
        doc.text(title, 14, 22);

        // Add hostel name
        doc.setFontSize(10);
        doc.text('Hostel Management System', 14, 30);

        // Add date
        doc.setFontSize(8);
        doc.text('Generated: ' + new Date().toLocaleString(), 14, 36);

        // Auto table
        doc.autoTable({
            startY: 40,
            head: [columns],
            body: rows,
            theme: 'grid',
            headStyles: {
                fillColor: [108, 60, 225],
                textColor: 255,
                fontStyle: 'bold'
            },
            alternateRowStyles: {
                fillColor: [245, 247, 250]
            }
        });

        doc.save(filename + '.pdf');
        showToast('PDF exported successfully!', 'success');
    } catch (e) {
        console.error('PDF export error:', e);
        showToast('Error exporting PDF. Make sure jsPDF is loaded.', 'error');
    }
}

function exportToExcel(title, columns, rows, filename) {
    try {
        const data = [columns, ...rows];
        const ws = XLSX.utils.aoa_to_sheet(data);
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, 'Sheet1');
        XLSX.writeFile(wb, filename + '.xlsx');
        showToast('Excel file exported successfully!', 'success');
    } catch (e) {
        console.error('Excel export error:', e);
        showToast('Error exporting Excel. Make sure XLSX library is loaded.', 'error');
    }
}

function exportToCSV(columns, rows, filename) {
    let csv = columns.join(',') + '\n';
    rows.forEach(row => {
        csv += row.map(cell => {
            const val = String(cell).replace(/"/g, '""');
            return `"${val}"`;
        }).join(',') + '\n';
    });

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename + '.csv';
    a.click();
    URL.revokeObjectURL(url);
    showToast('CSV exported successfully!', 'success');
}

// ===== Print Function =====
function printReport(title) {
    const printWindow = window.open('', '_blank');
    if (!printWindow) {
        showToast('Please allow popups for printing', 'warning');
        return;
    }

    const content = document.getElementById('page-' + AppState.currentPage);
    if (!content) return;

    printWindow.document.write(`
        <!DOCTYPE html>
        <html>
        <head>
            <title>${title} - Hostel Management System</title>
            <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.1/css/all.min.css">
            <link rel="stylesheet" href="css/style.css">
            <link rel="stylesheet" href="css/dashboard.css">
            <style>
                @page { margin: 0.5in; }
                body { font-family: Arial, sans-serif; padding: 20px; }
                .no-print { display: none !important; }
                .table { width: 100%; border-collapse: collapse; }
                .table th, .table td { border: 1px solid #ddd; padding: 8px; text-align: left; }
                .table th { background: #6C3CE1; color: white; }
                h2 { color: #333; }
                .print-header { text-align: center; margin-bottom: 20px; }
                .print-header h1 { color: #6C3CE1; margin-bottom: 5px; }
                .print-header p { color: #666; }
            </style>
        </head>
        <body>
            <div class="print-header">
                <h1>Hostel Management System</h1>
                <p>${title} - Generated on ${new Date().toLocaleString()}</p>
                <hr>
            </div>
            ${content.querySelector('.card')?.innerHTML || content.innerHTML}
        </body>
        </html>
    `);

    printWindow.document.close();
    setTimeout(() => printWindow.print(), 500);
}

// ===== Page Navigation via Hash =====
function handleHashChange() {
    const hash = window.location.hash.replace('#', '');
    if (hash && hash !== 'dashboard') {
        navigateTo(hash);
    }
}

// ===== Settings Navigation =====
function initSettingsNavigation() {
    document.querySelectorAll('.settings-nav-item').forEach(item => {
        item.addEventListener('click', function () {
            document.querySelectorAll('.settings-nav-item').forEach(n => n.classList.remove('active'));
            document.querySelectorAll('.settings-section').forEach(s => s.classList.remove('active'));
            this.classList.add('active');
            const target = document.getElementById('setting-' + this.dataset.setting);
            if (target) target.classList.add('active');
        });
    });
}

// ===== Initialize Application =====
function initApp(user) {
    AppState.currentUser = user;
    updateUserUI(user);

    // Set theme
    setTheme(AppState.theme);

    // Sidebar state
    if (AppState.sidebarCollapsed) {
        document.getElementById('sidebar')?.classList.add('collapsed');
    }

    // Event listeners
    initEventListeners();

    // Clock
    updateClock();
    setInterval(updateClock, 1000);

    // Calendar
    renderCalendar();

    // Notifications
    renderNotifications();

    // Activities
    renderActivities();

    // Settings
    initSettingsNavigation();

    // Check for hash navigation
    handleHashChange();
    window.addEventListener('hashchange', handleHashChange);

    // Generate sample data if needed
    generateSampleData();
}

// ===== Event Listeners =====
function initEventListeners() {
    // Sidebar toggle
    document.getElementById('sidebarToggle')?.addEventListener('click', toggleSidebar);

    // Mobile menu toggle
    document.getElementById('menuToggle')?.addEventListener('click', toggleMobileSidebar);

    // Sidebar overlay close
    document.getElementById('sidebarOverlay')?.addEventListener('click', toggleMobileSidebar);

    // Theme toggle
    document.getElementById('themeToggle')?.addEventListener('click', toggleTheme);

    // Notification toggle
    document.getElementById('notificationBtn')?.addEventListener('click', toggleNotifications);

    // Global search
    document.getElementById('globalSearchBtn')?.addEventListener('click', openGlobalSearch);

    // Profile dropdown
    document.getElementById('profileTrigger')?.addEventListener('click', function (e) {
        e.stopPropagation();
        document.getElementById('profileMenu')?.classList.toggle('show');
    });

    // Close dropdown on outside click
    document.addEventListener('click', () => {
        document.getElementById('profileMenu')?.classList.remove('show');
    });

    // Logout
    document.getElementById('logoutBtn')?.addEventListener('click', logout);

    // Profile button
    document.getElementById('viewProfileBtn')?.addEventListener('click', () => {
        showToast('Profile page coming soon!', 'info');
    });

    // Edit profile
    document.getElementById('editProfileBtn')?.addEventListener('click', () => {
        showToast('Edit profile coming soon!', 'info');
    });

    // Change password
    document.getElementById('changePasswordBtn')?.addEventListener('click', () => {
        showToast('Change password coming soon!', 'info');
    });

    // Settings button
    document.getElementById('settingsBtn')?.addEventListener('click', () => {
        document.getElementById('profileMenu')?.classList.remove('show');
        navigateTo('settings');
    });

    // Sidebar navigation clicks
    document.querySelectorAll('.sidebar-nav .nav-link').forEach(link => {
        link.addEventListener('click', function (e) {
            e.preventDefault();
            const page = this.dataset.page;
            navigateTo(page);

            // Close mobile sidebar
            if (window.innerWidth <= 992) {
                toggleMobileSidebar();
            }
        });
    });

    // Mark all notifications read
    document.getElementById('markAllRead')?.addEventListener('click', () => {
        if (AppState.notifications) {
            AppState.notifications.forEach(n => n.read = true);
            renderNotifications();
            showToast('All notifications marked as read', 'success');
        }
    });

    // Set default attendance date to today
    const attDate = document.getElementById('attendanceDate');
    if (attDate) {
        attDate.value = new Date().toISOString().split('T')[0];
    }
}

// ===== Load all data on dashboard =====
function loadAllData() {
    updateDashboardStats();
}
