// ==================== GLOBAL STATE ====================
let currentClass = 'class1';
let students = [];
let attendanceData = {};
let currentMonth = '';

// ==================== INITIALIZATION ====================
// determine page type
const PAGE_IS_DASHBOARD = typeof IS_DASHBOARD !== 'undefined' && IS_DASHBOARD;
const PAGE_CLASS_KEY = (typeof CLASS_KEY !== 'undefined' && CLASS_KEY) ? CLASS_KEY : null;

document.addEventListener('DOMContentLoaded', function() {
    updateDateDisplay();
    setDefaultMonth();

    if (PAGE_IS_DASHBOARD) {
        markActiveClass();
        renderDashboardOverview();
        // dashboard hides controls itself
        // initialize calendar immediately on dashboard
        if (typeof initCalendar === 'function') initCalendar();
        return;
    }

    // if we're on a specific class page, initialize accordingly
    if (PAGE_CLASS_KEY) {
        currentClass = PAGE_CLASS_KEY;
        loadClassData();
        updateStatistics();
        markActiveClass();

        // update header text/stats
        const classNum = currentClass.replace('class', '');
        const headerEl = document.getElementById('currentClass');
        if (headerEl) headerEl.textContent = `Class ${classNum} - Attendance`;
        const statsEl = document.getElementById('classStats');
        if (statsEl) statsEl.textContent = `Total Students: ${students.length}`;

        // hide dashboard overview section if present
        const dash = document.getElementById('dashboardOverview');
        if (dash) dash.style.display = 'none';
        return;
    }

    // fallback (previous behavior)
    loadClassData();
    updateStatistics();
    markActiveClass();
    // build sidebar icons/labels for collapsed mode
    enhanceSidebar();
    // attach mobile action buttons (phone quick navigation)
    document.querySelectorAll('.mobile-actions .mobile-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            const id = this.dataset.target;
            const el = document.getElementById(id);
            if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
            // close sidebar on small screens if open
            const sidebar = document.querySelector('.sidebar');
            const overlay = document.getElementById('overlay');
            if (sidebar && sidebar.classList.contains('open')) {
                sidebar.classList.remove('open');
                if (overlay) overlay.style.display = 'none';
            }
        });
    });
});

// Load data from localStorage
function loadClassData() {
    students = JSON.parse(localStorage.getItem(currentClass + '_students')) || [];
    attendanceData = JSON.parse(localStorage.getItem(currentClass + '_attendance')) || {};
}

// Save data to localStorage
function saveClassData() {
    localStorage.setItem(currentClass + '_students', JSON.stringify(students));
    localStorage.setItem(currentClass + '_attendance', JSON.stringify(attendanceData));
}

// Set default month to current month
function setDefaultMonth() {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    document.getElementById('month').value = `${year}-${month}`;
}

// Update date display
function updateDateDisplay() {
    const today = new Date();
    const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
    document.getElementById('dateDisplay').textContent = today.toLocaleDateString('en-US', options);
}

// Mark active class in sidebar
function markActiveClass() {
    document.querySelectorAll('.class-item').forEach(item => {
        item.classList.remove('active');
    });

    if (PAGE_IS_DASHBOARD) {
        document.querySelector('.class-item[data-class="dashboard"]')?.classList.add('active');
        return;
    }

    if (PAGE_CLASS_KEY) {
        document.querySelector(`.class-item[data-class="${PAGE_CLASS_KEY}"]`)?.classList.add('active');
        return;
    }

    // fallback: use currentClass variable
    const selector = `.class-item[data-class="${currentClass}"]`;
    document.querySelector(selector)?.classList.add('active');
}

// ==================== CLASS MANAGEMENT ====================
function switchClass(className) {
    currentClass = className;
    loadClassData();
    markActiveClass();
    
    const classNum = className.replace('class', '');
    document.getElementById('currentClass').textContent = `Class ${classNum} - Attendance`;
    
    const totalStudents = JSON.parse(localStorage.getItem(currentClass + '_students'))?.length || 0;
    document.getElementById('classStats').textContent = `Total Students: ${totalStudents}`;
    
    // Clear the table
    document.getElementById('tableBody').innerHTML = `
        <tr>
            <td colspan="100" style="text-align: center; color: #999; padding: 40px;">
                Select a month to generate attendance sheet
            </td>
        </tr>
    `;
    
    updateStatistics();
}

// ==================== SIDEBAR TOGGLE FOR MOBILE ====================
function enhanceSidebar() {
    document.querySelectorAll('.class-item').forEach(item => {
        if (item.querySelector('.icon')) return; // already enhanced
        const raw = item.textContent.trim();
        const dataClass = item.dataset.class || raw;

        // build icon (dashboard -> DB, classN -> N)
        let iconText = '';
        if (dataClass === 'dashboard') iconText = 'DB';
        else iconText = dataClass.replace('class', '').toUpperCase();

        // clear and append structured nodes
        item.textContent = '';
        const icon = document.createElement('span');
        icon.className = 'icon';
        icon.textContent = iconText;
        const label = document.createElement('span');
        label.className = 'label';
        label.textContent = raw;
        item.appendChild(icon);
        item.appendChild(label);
    });
}

function toggleSidebar() {
    const sidebar = document.querySelector('.sidebar');
    const overlay = document.getElementById('overlay');

    // mobile behaviour: slide-in overlay
    if (window.innerWidth < 769) {
        const isOpen = sidebar.classList.toggle('open');
        if (overlay) overlay.style.display = isOpen ? 'block' : 'none';
        return;
    }

    // desktop behaviour: collapse / expand
    sidebar.classList.toggle('collapsed');
}

// ==================== DASHBOARD RENDERING ====================
function renderDashboardOverview() {
    // hide class‑specific sections if they exist
    document.querySelectorAll('.quick-actions, .stats-section, .table-section').forEach(el => {
        if (el) el.style.display = 'none';
    });

    const container = document.getElementById('dashboardOverview');
    if (!container) return;

    for (let i = 1; i <= 10; i++) {
        const key = `class${i}`;
        const studentsList = JSON.parse(localStorage.getItem(key + '_students')) || [];
        const card = document.createElement('div');
        card.className = 'class-card';
        card.onclick = () => { window.location.href = `${key}.html`; };

        const title = document.createElement('h4');
        title.textContent = `Class ${i}`;
        card.appendChild(title);

        const info = document.createElement('p');
        info.textContent = `Students: ${studentsList.length}`;
        card.appendChild(info);

        container.appendChild(card);
    }
}

// Close the sidebar when clicking outside (for mobile)
document.addEventListener('click', function(event) {
    const sidebar = document.querySelector('.sidebar');
    const menuBtn = document.getElementById('menuBtn');
    if (sidebar && sidebar.classList.contains('open')) {
        if (!sidebar.contains(event.target) && event.target !== menuBtn) {
            sidebar.classList.remove('open');
        }
    }
});

// ==================== STUDENT MANAGEMENT ====================
function addStudent() {
    const roll = document.getElementById('roll').value.trim();
    const name = document.getElementById('name').value.trim();

    if (!roll || !name) {
        showNotification('Please fill in all fields', 'error');
        return;
    }

    // Check for duplicate roll number
    if (students.some(s => s.roll === roll)) {
        showNotification('Roll number already exists!', 'error');
        return;
    }

    students.push({ roll, name });
    saveClassData();
    
    document.getElementById('roll').value = '';
    document.getElementById('name').value = '';
    
    showNotification(`Student "${name}" added successfully!`, 'success');
    updateStatistics();
}

// ==================== SCHOOL CALENDAR ====================
// recurring events (month is 1-12)
const SCHOOL_EVENTS = [
    { month: 10, day: 2, title: 'Gandhi Jayanti', description: 'National holiday' },
    { month: 1, day: 26, title: 'Republic Day', description: 'National holiday' },
    { month: 12, day: 25, title: 'Christmas', description: 'School holiday' }
];

let calMonth = null; // 0-based JS month
let calYear = null;

function initCalendar() {
    const today = new Date();
    calMonth = today.getMonth();
    calYear = today.getFullYear();

    const prev = document.getElementById('prevMonth');
    const next = document.getElementById('nextMonth');
    if (prev) prev.addEventListener('click', () => changeMonth(-1));
    if (next) next.addEventListener('click', () => changeMonth(1));
    renderCalendar(calMonth, calYear);

    // refresh at midnight: check every minute and rerender if day changed
    setInterval(() => {
        const now = new Date();
        if (now.getDate() !== today.getDate()) {
            today.setTime(now.getTime());
            // if still viewing current month, rerender to update highlight
            if (calMonth === now.getMonth() && calYear === now.getFullYear()) {
                renderCalendar(calMonth, calYear);
            }
        }
    }, 60000);
}

function changeMonth(delta) {
    calMonth += delta;
    if (calMonth < 0) { calMonth = 11; calYear -= 1; }
    if (calMonth > 11) { calMonth = 0; calYear += 1; }
    renderCalendar(calMonth, calYear);
}

function renderCalendar(month0, year) {
    const grid = document.getElementById('calendarGrid');
    const title = document.getElementById('calendarTitle');
    const eventList = document.getElementById('eventList');
    if (!grid || !title || !eventList) return;
    grid.innerHTML = '';
    eventList.innerHTML = '';

    const first = new Date(year, month0, 1);
    const last = new Date(year, month0 + 1, 0);
    const startWeek = first.getDay(); // 0-6 Sun-Sat
    const days = last.getDate();

    title.textContent = `${first.toLocaleString('default', { month: 'long' })} ${year}`;

    // add weekday headers
    const weekdays = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
    weekdays.forEach(w => {
        const hd = document.createElement('div');
        // mark these as weekday headers
        hd.className = 'day weekday';
        hd.innerHTML = `<div class="date-num" style="font-weight:600;">${w}</div>`;
        grid.appendChild(hd);
    });

    // fill blanks for startWeek
    for (let i = 0; i < startWeek; i++) {
        const cell = document.createElement('div');
        cell.className = 'day empty';
        grid.appendChild(cell);
    }

    // collect events for display
    const monthEvents = [];
    const otherEvents = [];

    // day cells
    const todayDate = new Date();
    for (let d = 1; d <= days; d++) {
        const dateObj = new Date(year, month0, d);
        const cell = document.createElement('div');
        cell.className = 'day';
        const dateNum = document.createElement('div');
        dateNum.className = 'date-num';
        dateNum.textContent = d;
        cell.appendChild(dateNum);

        // highlight today if calendar showing current month/year
        if (
            year === todayDate.getFullYear() &&
            month0 === todayDate.getMonth() &&
            d === todayDate.getDate()
        ) {
            cell.classList.add('today');
        }

        // color Sundays
        if (dateObj.getDay() === 0) {
            cell.classList.add('sunday');
        }

        // find events for this month/day
        const events = SCHOOL_EVENTS.filter(ev => ev.month === (month0 + 1) && ev.day === d);
        if (events.length) {
            cell.classList.add('has-event');
            const eventsWrap = document.createElement('div');
            eventsWrap.className = 'events';
            events.forEach(ev => {
                const dot = document.createElement('span');
                dot.className = 'event-dot';
                dot.textContent = ev.title;
                eventsWrap.appendChild(dot);

                monthEvents.push({ day: d, month: month0 + 1, year, title: ev.title, description: ev.description });
            });
            cell.appendChild(eventsWrap);
        }

        grid.appendChild(cell);
    }

    // hide footer event list — events are shown inside date cells
    if (eventList) {
        eventList.style.display = 'none';
    }

}

// calendar initialization is handled during the main DOMContentLoaded flow

// ==================== ATTENDANCE SHEET ====================
function generateSheet() {
    const monthInput = document.getElementById('month').value;
    
    if (!monthInput) {
        showNotification('Please select a month', 'error');
        return;
    }

    if (students.length === 0) {
        showNotification('No students added yet. Please add students first.', 'error');
        return;
    }

    currentMonth = monthInput;
    const [year, month] = monthInput.split('-');
    const daysInMonth = new Date(year, month, 0).getDate();

    let tableHTML = '<thead><tr>';
    tableHTML += '<th>Roll</th><th>Name</th>';

    for (let day = 1; day <= daysInMonth; day++) {
        const date = new Date(year, month - 1, day);
        const dayName = date.toLocaleDateString('en-US', { weekday: 'short' }).slice(0, 1);
        const isWeekend = date.getDay() === 0 || date.getDay() === 6;
        tableHTML += `<th class="${isWeekend ? 'days-header' : ''}">${day}</th>`;
    }

    tableHTML += '<th>Present</th><th>Absent</th><th>%</th></tr></thead><tbody>';

    students.forEach((student, index) => {
        let presentCount = 0;
        let absentCount = 0;
        let workingDays = 0;

        const rollVal = student.roll || 'N/A';
        const nameVal = student.name || 'N/A';
        tableHTML += `<tr><td>${rollVal}</td><td>${nameVal}</td>`;

        for (let day = 1; day <= daysInMonth; day++) {
            const date = new Date(year, month - 1, day);
            const isWeekend = date.getDay() === 0 || date.getDay() === 6;
            const key = `${monthInput}_${index}_${day}`;
            let status = attendanceData[key] || (isWeekend ? 'W' : 'P');

            if (isWeekend) {
                tableHTML += `<td class="sunday">-</td>`;
            } else {
                workingDays++;
                const statusClass = status === 'P' ? 'present' : status === 'A' ? 'absent' : '';
                tableHTML += `<td class="${statusClass}" onclick="toggleAttendance('${key}', this)">${status}</td>`;

                if (status === 'P') presentCount++;
                if (status === 'A') absentCount++;
            }
        }

        const percentage = workingDays > 0 ? Math.round((presentCount / workingDays) * 100) : 0;
        tableHTML += `<td>${presentCount}</td><td>${absentCount}</td><td style="font-weight: bold; color: var(--primary-color);">${percentage}%</td></tr>`;
    });

    tableHTML += '</tbody>';
    document.getElementById('attendanceTable').innerHTML = tableHTML;
    updateStatistics();
}

// Toggle attendance status
function toggleAttendance(key, cell) {
    let currentStatus = attendanceData[key] || 'P';
    currentStatus = currentStatus === 'P' ? 'A' : 'P';
    attendanceData[key] = currentStatus;
    saveClassData();

    cell.textContent = currentStatus;
    cell.className = currentStatus === 'P' ? 'present' : 'absent';
    
    // Update statistics
    updateStatistics();
}

// Mark all students as present
function markAllPresent() {
    if (!currentMonth) {
        showNotification('Please generate attendance sheet first', 'error');
        return;
    }

    if (students.length === 0) {
        showNotification('No students in this class', 'error');
        return;
    }

    const [year, month] = currentMonth.split('-');
    const daysInMonth = new Date(year, month, 0).getDate();

    students.forEach((student, index) => {
        for (let day = 1; day <= daysInMonth; day++) {
            const date = new Date(year, month - 1, day);
            if (date.getDay() !== 0 && date.getDay() !== 6) { // Skip weekends
                const key = `${currentMonth}_${index}_${day}`;
                attendanceData[key] = 'P';
            }
        }
    });

    saveClassData();
    generateSheet();
    showNotification('All students marked as present!', 'success');
}

// ==================== SEARCH & FILTER ====================
function filterTable() {
    const searchTerm = document.getElementById('searchStudent').value.toLowerCase();
    const rows = document.getElementById('tableBody').querySelectorAll('tr');

    rows.forEach(row => {
        const name = row.querySelector('td:nth-child(2)')?.textContent.toLowerCase() || '';
        const roll = row.querySelector('td:nth-child(1)')?.textContent.toLowerCase() || '';
        
        if (name.includes(searchTerm) || roll.includes(searchTerm)) {
            row.style.display = '';
        } else {
            row.style.display = 'none';
        }
    });
}

// ==================== STATISTICS ====================
function updateStatistics() {
    const totalStudents = students.length;
    document.getElementById('totalStudents').textContent = totalStudents;
    document.getElementById('classStats').textContent = `Total Students: ${totalStudents}`;

    if (!currentMonth || totalStudents === 0) {
        document.getElementById('avgAttendance').textContent = '0%';
        document.getElementById('workingDays').textContent = '0';
        return;
    }

    const [year, month] = currentMonth.split('-');
    const daysInMonth = new Date(year, month, 0).getDate();

    let totalWorkingDays = 0;
    let totalPresent = 0;

    students.forEach((student, index) => {
        for (let day = 1; day <= daysInMonth; day++) {
            const date = new Date(year, month - 1, day);
            if (date.getDay() !== 0 && date.getDay() !== 6) {
                totalWorkingDays++;
                const key = `${currentMonth}_${index}_${day}`;
                const status = attendanceData[key] || 'P';
                if (status === 'P') totalPresent++;
            }
        }
    });

    const avgAttendance = totalWorkingDays > 0 ? Math.round((totalPresent / totalWorkingDays) * 100) : 0;
    document.getElementById('avgAttendance').textContent = avgAttendance + '%';
    document.getElementById('workingDays').textContent = Math.ceil(totalWorkingDays / students.length);
}

// ==================== EXPORT TO PDF ====================
function downloadPDF() {
    if (!currentMonth) {
        showNotification('Please generate attendance sheet first', 'error');
        return;
    }

    // Simple HTML to PDF - using print functionality
    const printWindow = window.open('', '', 'height=600,width=800');
    const table = document.getElementById('attendanceTable').outerHTML;
    const classNum = currentClass.replace('class', '');
    
    const htmlContent = `
        <!DOCTYPE html>
        <html>
        <head>
            <title>Attendance Report - Class ${classNum}</title>
            <style>
                body { font-family: Arial, sans-serif; margin: 20px; }
                h1 { text-align: center; color: #333; }
                .info { text-align: center; margin-bottom: 20px; color: #666; }
                table { width: 100%; border-collapse: collapse; }
                th, td { border: 1px solid #ddd; padding: 8px; text-align: center; }
                th { background: #333; color: white; }
                .present { background: #d4edda; }
                .absent { background: #f8d7da; }
                .sunday { background: #e9ecef; }
            </style>
        </head>
        <body>
            <h1>Attendance Report</h1>
            <div class="info">
                <p><strong>Class:</strong> ${classNum} | <strong>Month:</strong> ${currentMonth}</p>
            </div>
            ${table}
        </body>
        </html>
    `;
    
    printWindow.document.write(htmlContent);
    printWindow.document.close();
    printWindow.print();
}

// ==================== NOTIFICATIONS ====================
function showNotification(message, type = 'info') {
    // Create notification element
    const notification = document.createElement('div');
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        padding: 15px 20px;
        border-radius: 8px;
        color: white;
        font-weight: 500;
        z-index: 9999;
        animation: slideIn 0.3s ease;
        box-shadow: 0 4px 12px rgba(0,0,0,0.15);
    `;

    if (type === 'success') {
        notification.style.background = '#10b981';
    } else if (type === 'error') {
        notification.style.background = '#ef4444';
    } else {
        notification.style.background = '#3b82f6';
    }

    notification.textContent = message;
    document.body.appendChild(notification);

    setTimeout(() => {
        notification.style.animation = 'slideOut 0.3s ease';
        setTimeout(() => notification.remove(), 300);
    }, 3000);
}

// ==================== PAGE UNLOAD ====================
window.addEventListener('beforeunload', function() {
    saveClassData();
});




