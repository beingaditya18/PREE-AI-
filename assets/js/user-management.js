/**
 * User Management Module
 * Handles user CRUD operations, role management, and permissions
 */

// Mock user data
let users = [
    {
        userId: 'USR001',
        firstName: 'John',
        lastName: 'Doe',
        email: 'john.doe@example.com',
        role: 'STUDENT',
        status: 'ACTIVE',
        language: 'en',
        lastLogin: '2026-02-17T10:30:00Z',
        createdAt: '2025-09-01T00:00:00Z'
    },
    {
        userId: 'USR002',
        firstName: 'Jane',
        lastName: 'Smith',
        email: 'jane.smith@example.com',
        role: 'TEACHER',
        status: 'ACTIVE',
        language: 'en',
        lastLogin: '2026-02-17T09:15:00Z',
        createdAt: '2025-08-15T00:00:00Z'
    },
    {
        userId: 'USR003',
        firstName: 'Robert',
        lastName: 'Johnson',
        email: 'robert.j@example.com',
        role: 'PARENT',
        status: 'ACTIVE',
        language: 'en',
        lastLogin: '2026-02-16T20:45:00Z',
        createdAt: '2025-09-10T00:00:00Z'
    },
    {
        userId: 'USR004',
        firstName: 'Emily',
        lastName: 'Davis',
        email: 'emily.davis@example.com',
        role: 'COUNSELOR',
        status: 'ACTIVE',
        language: 'en',
        lastLogin: '2026-02-17T08:00:00Z',
        createdAt: '2025-08-20T00:00:00Z'
    },
    {
        userId: 'USR005',
        firstName: 'Michael',
        lastName: 'Wilson',
        email: 'michael.w@example.com',
        role: 'ADMIN',
        status: 'ACTIVE',
        language: 'en',
        lastLogin: '2026-02-17T11:00:00Z',
        createdAt: '2025-08-01T00:00:00Z'
    }
];

// Role permissions configuration
const rolePermissions = {
    STUDENT: {
        'learning.askQuestions': true,
        'learning.submitWork': true,
        'learning.viewFeedback': true,
        'safeRooms.create': true,
        'safeRooms.join': true,
        'scholarships.search': true,
        'scholarships.apply': true,
        'profile.edit': true,
        'profile.viewProgress': true
    },
    TEACHER: {
        'learning.viewStudentProgress': true,
        'learning.provideFeedback': true,
        'assignments.create': true,
        'assignments.grade': true,
        'integrity.viewAlerts': true,
        'integrity.reviewFlags': true,
        'safeRooms.monitor': true,
        'safeRooms.close': true,
        'interventions.view': true,
        'interventions.create': true,
        'analytics.viewClass': true
    },
    PARENT: {
        'progress.viewChild': true,
        'milestones.view': true,
        'messaging.sendToTeacher': true,
        'consent.manage': true,
        'alerts.receive': true
    },
    COUNSELOR: {
        'escalations.view': true,
        'escalations.manage': true,
        'risk.viewAssessments': true,
        'interventions.create': true,
        'interventions.track': true,
        'students.viewHistory': true,
        'support.provide': true
    },
    ADMIN: {
        'users.create': true,
        'users.edit': true,
        'users.delete': true,
        'users.viewActivity': true,
        'audit.view': true,
        'audit.export': true,
        'compliance.viewReports': true,
        'compliance.generate': true,
        'security.monitor': true,
        'security.configure': true,
        'system.configure': true,
        'analytics.viewInstitution': true
    }
};

// Current page and filters
let currentPage = 1;
const usersPerPage = 10;
let filteredUsers = [...users];

// Initialize on page load
document.addEventListener('DOMContentLoaded', function() {
    initializeUserManagement();
});

function initializeUserManagement() {
    // Sidebar toggle
    const sidebarToggle = document.getElementById('sidebarToggle');
    const sidebar = document.getElementById('sidebar');
    const sidebarClose = document.getElementById('sidebarClose');

    if (sidebarToggle) {
        sidebarToggle.addEventListener('click', () => {
            sidebar.classList.toggle('show');
        });
    }

    if (sidebarClose) {
        sidebarClose.addEventListener('click', () => {
            sidebar.classList.remove('show');
        });
    }

    // Search and filters
    document.getElementById('userSearch').addEventListener('input', applyFilters);
    document.getElementById('roleFilter').addEventListener('change', applyFilters);
    document.getElementById('statusFilter').addEventListener('change', applyFilters);

    // User form
    document.getElementById('saveUserBtn').addEventListener('click', saveUser);
    document.getElementById('role').addEventListener('change', updatePermissionsForm);

    // Bulk import
    document.getElementById('csvFile').addEventListener('change', handleCSVUpload);
    document.getElementById('downloadTemplateBtn').addEventListener('click', downloadCSVTemplate);
    document.getElementById('importUsersBtn').addEventListener('click', importUsers);

    // Export
    document.getElementById('exportBtn').addEventListener('click', exportUsers);

    // Select all checkbox
    document.getElementById('selectAll').addEventListener('change', function() {
        const checkboxes = document.querySelectorAll('#userTableBody input[type="checkbox"]');
        checkboxes.forEach(cb => cb.checked = this.checked);
    });

    // Initial render
    renderUserTable();
    updateStatistics();
}

function applyFilters() {
    const searchTerm = document.getElementById('userSearch').value.toLowerCase();
    const roleFilter = document.getElementById('roleFilter').value;
    const statusFilter = document.getElementById('statusFilter').value;

    filteredUsers = users.filter(user => {
        const matchesSearch = !searchTerm || 
            user.firstName.toLowerCase().includes(searchTerm) ||
            user.lastName.toLowerCase().includes(searchTerm) ||
            user.email.toLowerCase().includes(searchTerm) ||
            user.userId.toLowerCase().includes(searchTerm);
        
        const matchesRole = !roleFilter || user.role === roleFilter;
        const matchesStatus = !statusFilter || user.status === statusFilter;

        return matchesSearch && matchesRole && matchesStatus;
    });

    currentPage = 1;
    renderUserTable();
}

function renderUserTable() {
    const tbody = document.getElementById('userTableBody');
    const startIndex = (currentPage - 1) * usersPerPage;
    const endIndex = startIndex + usersPerPage;
    const pageUsers = filteredUsers.slice(startIndex, endIndex);

    tbody.innerHTML = pageUsers.map(user => `
        <tr>
            <td>
                <input type="checkbox" class="form-check-input" value="${user.userId}">
            </td>
            <td><code>${user.userId}</code></td>
            <td>${user.firstName} ${user.lastName}</td>
            <td>${user.email}</td>
            <td>${getRoleBadge(user.role)}</td>
            <td>${getStatusBadge(user.status)}</td>
            <td>${formatDateTime(user.lastLogin)}</td>
            <td>
                <div class="btn-group btn-group-sm" role="group">
                    <button class="btn btn-outline-primary" onclick="editUser('${user.userId}')" 
                            title="Edit User">
                        <i class="bi bi-pencil"></i>
                    </button>
                    <button class="btn btn-outline-info" onclick="viewUserActivity('${user.userId}')" 
                            title="View Activity">
                        <i class="bi bi-clock-history"></i>
                    </button>
                    <button class="btn btn-outline-danger" onclick="deleteUser('${user.userId}')" 
                            title="Delete User">
                        <i class="bi bi-trash"></i>
                    </button>
                </div>
            </td>
        </tr>
    `).join('');

    renderPagination();
}

function getRoleBadge(role) {
    const badges = {
        'STUDENT': '<span class="badge bg-primary"><i class="bi bi-mortarboard"></i> Student</span>',
        'TEACHER': '<span class="badge bg-success"><i class="bi bi-person-workspace"></i> Teacher</span>',
        'PARENT': '<span class="badge bg-info"><i class="bi bi-people"></i> Parent</span>',
        'COUNSELOR': '<span class="badge bg-warning"><i class="bi bi-heart"></i> Counselor</span>',
        'ADMIN': '<span class="badge bg-danger"><i class="bi bi-shield-lock"></i> Admin</span>'
    };
    return badges[role] || role;
}

function getStatusBadge(status) {
    const badges = {
        'ACTIVE': '<span class="badge bg-success">Active</span>',
        'INACTIVE': '<span class="badge bg-secondary">Inactive</span>',
        'SUSPENDED': '<span class="badge bg-danger">Suspended</span>'
    };
    return badges[status] || status;
}

function renderPagination() {
    const totalPages = Math.ceil(filteredUsers.length / usersPerPage);
    const pagination = document.getElementById('pagination');

    let html = '';
    
    // Previous button
    html += `
        <li class="page-item ${currentPage === 1 ? 'disabled' : ''}">
            <a class="page-link" href="#" onclick="changePage(${currentPage - 1}); return false;">
                <i class="bi bi-chevron-left"></i>
            </a>
        </li>
    `;

    // Page numbers
    for (let i = 1; i <= totalPages; i++) {
        if (i === 1 || i === totalPages || (i >= currentPage - 2 && i <= currentPage + 2)) {
            html += `
                <li class="page-item ${i === currentPage ? 'active' : ''}">
                    <a class="page-link" href="#" onclick="changePage(${i}); return false;">${i}</a>
                </li>
            `;
        } else if (i === currentPage - 3 || i === currentPage + 3) {
            html += '<li class="page-item disabled"><span class="page-link">...</span></li>';
        }
    }

    // Next button
    html += `
        <li class="page-item ${currentPage === totalPages ? 'disabled' : ''}">
            <a class="page-link" href="#" onclick="changePage(${currentPage + 1}); return false;">
                <i class="bi bi-chevron-right"></i>
            </a>
        </li>
    `;

    pagination.innerHTML = html;
}

function changePage(page) {
    const totalPages = Math.ceil(filteredUsers.length / usersPerPage);
    if (page >= 1 && page <= totalPages) {
        currentPage = page;
        renderUserTable();
    }
}

function updateStatistics() {
    const totalUsers = users.length;
    const activeUsers = users.filter(u => u.status === 'ACTIVE').length;
    const inactiveUsers = users.filter(u => u.status === 'INACTIVE').length;
    const suspendedUsers = users.filter(u => u.status === 'SUSPENDED').length;

    document.getElementById('totalUsers').textContent = totalUsers.toLocaleString();
    document.getElementById('activeUsers').textContent = activeUsers.toLocaleString();
    document.getElementById('inactiveUsers').textContent = inactiveUsers.toLocaleString();
    document.getElementById('suspendedUsers').textContent = suspendedUsers.toLocaleString();
}

function editUser(userId) {
    const user = users.find(u => u.userId === userId);
    if (!user) return;

    // Populate form
    document.getElementById('userId').value = user.userId;
    document.getElementById('firstName').value = user.firstName;
    document.getElementById('lastName').value = user.lastName;
    document.getElementById('email').value = user.email;
    document.getElementById('role').value = user.role;
    document.getElementById('language').value = user.language;
    document.getElementById('status').value = user.status;

    // Update modal title
    document.getElementById('userModalTitle').innerHTML = 
        '<i class="bi bi-pencil"></i> Edit User';

    // Update permissions form
    updatePermissionsForm();

    // Show modal
    const modal = new bootstrap.Modal(document.getElementById('createUserModal'));
    modal.show();
}

function saveUser() {
    const userId = document.getElementById('userId').value;
    const userData = {
        userId: userId || `USR${String(users.length + 1).padStart(3, '0')}`,
        firstName: document.getElementById('firstName').value,
        lastName: document.getElementById('lastName').value,
        email: document.getElementById('email').value,
        role: document.getElementById('role').value,
        language: document.getElementById('language').value,
        status: document.getElementById('status').value,
        lastLogin: new Date().toISOString(),
        createdAt: userId ? users.find(u => u.userId === userId).createdAt : new Date().toISOString()
    };

    if (userId) {
        // Update existing user
        const index = users.findIndex(u => u.userId === userId);
        users[index] = userData;
        showNotification('User updated successfully', 'success');
    } else {
        // Create new user
        users.push(userData);
        showNotification('User created successfully', 'success');
    }

    // Close modal
    const modal = bootstrap.Modal.getInstance(document.getElementById('createUserModal'));
    modal.hide();

    // Reset form
    document.getElementById('userForm').reset();
    document.getElementById('userId').value = '';

    // Refresh table
    applyFilters();
    updateStatistics();
}

function deleteUser(userId) {
    if (confirm('Are you sure you want to delete this user? This action cannot be undone.')) {
        users = users.filter(u => u.userId !== userId);
        showNotification('User deleted successfully', 'success');
        applyFilters();
        updateStatistics();
    }
}

function viewUserActivity(userId) {
    const user = users.find(u => u.userId === userId);
    if (!user) return;

    // Update modal header
    document.getElementById('activityUserName').textContent = 
        `${user.firstName} ${user.lastName} (${user.userId})`;
    document.getElementById('activityUserEmail').textContent = user.email;

    // Generate mock activity data
    const activities = generateMockActivity(userId);
    const tbody = document.getElementById('activityTableBody');
    
    tbody.innerHTML = activities.map(activity => `
        <tr>
            <td>${formatDateTime(activity.timestamp)}</td>
            <td>${activity.action}</td>
            <td>${activity.resource}</td>
            <td><code>${activity.ipAddress}</code></td>
            <td>${activity.status === 'SUCCESS' ? 
                '<span class="badge bg-success">Success</span>' : 
                '<span class="badge bg-danger">Failed</span>'}</td>
        </tr>
    `).join('');

    // Show modal
    const modal = new bootstrap.Modal(document.getElementById('userActivityModal'));
    modal.show();
}

function generateMockActivity(userId) {
    const actions = ['LOGIN', 'LOGOUT', 'VIEW_DASHBOARD', 'SUBMIT_WORK', 'VIEW_FEEDBACK', 
                     'CREATE_ASSIGNMENT', 'GRADE_SUBMISSION', 'VIEW_ANALYTICS'];
    const resources = ['Dashboard', 'Assignment', 'Submission', 'Feedback', 'Analytics', 'Profile'];
    
    return Array.from({ length: 20 }, (_, i) => ({
        timestamp: new Date(Date.now() - i * 3600000).toISOString(),
        action: actions[Math.floor(Math.random() * actions.length)],
        resource: resources[Math.floor(Math.random() * resources.length)],
        ipAddress: `192.168.${Math.floor(Math.random() * 255)}.${Math.floor(Math.random() * 255)}`,
        status: Math.random() > 0.1 ? 'SUCCESS' : 'FAILURE'
    }));
}

function updatePermissionsForm() {
    const role = document.getElementById('role').value;
    if (!role) return;

    const permissions = rolePermissions[role] || {};
    const container = document.getElementById('permissionsContainer');

    const permissionGroups = groupPermissions(permissions);
    
    container.innerHTML = Object.entries(permissionGroups).map(([group, perms]) => `
        <div class="mb-3">
            <h6 class="text-primary">${capitalizeFirst(group)}</h6>
            ${Object.entries(perms).map(([perm, enabled]) => `
                <div class="form-check">
                    <input class="form-check-input" type="checkbox" 
                           id="perm_${perm}" ${enabled ? 'checked' : ''}>
                    <label class="form-check-label" for="perm_${perm}">
                        ${formatPermissionName(perm)}
                    </label>
                </div>
            `).join('')}
        </div>
    `).join('');
}

function groupPermissions(permissions) {
    const groups = {};
    Object.entries(permissions).forEach(([key, value]) => {
        const [group] = key.split('.');
        if (!groups[group]) groups[group] = {};
        groups[group][key] = value;
    });
    return groups;
}

function formatPermissionName(perm) {
    return perm.split('.').map(capitalizeFirst).join(' - ');
}

function capitalizeFirst(str) {
    return str.charAt(0).toUpperCase() + str.slice(1);
}

function handleCSVUpload(event) {
    const file = event.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = function(e) {
        const csv = e.target.result;
        const lines = csv.split('\n');
        const headers = lines[0].split(',').map(h => h.trim());
        
        const importData = [];
        for (let i = 1; i < lines.length; i++) {
            if (!lines[i].trim()) continue;
            
            const values = lines[i].split(',').map(v => v.trim());
            const user = {};
            headers.forEach((header, index) => {
                user[header] = values[index];
            });
            importData.push(user);
        }

        displayImportPreview(importData);
    };
    reader.readAsText(file);
}

function displayImportPreview(data) {
    const tbody = document.getElementById('importPreviewBody');
    tbody.innerHTML = data.slice(0, 5).map(user => `
        <tr>
            <td>${user.firstName} ${user.lastName}</td>
            <td>${user.email}</td>
            <td>${getRoleBadge(user.role)}</td>
            <td>${getStatusBadge(user.status || 'ACTIVE')}</td>
        </tr>
    `).join('');

    document.getElementById('importCount').textContent = data.length;
    document.getElementById('importPreview').classList.remove('d-none');
    document.getElementById('importUsersBtn').disabled = false;
    
    // Store data for import
    window.pendingImport = data;
}

function importUsers() {
    if (!window.pendingImport) return;

    window.pendingImport.forEach(userData => {
        users.push({
            userId: `USR${String(users.length + 1).padStart(3, '0')}`,
            firstName: userData.firstName,
            lastName: userData.lastName,
            email: userData.email,
            role: userData.role,
            language: userData.language || 'en',
            status: userData.status || 'ACTIVE',
            lastLogin: new Date().toISOString(),
            createdAt: new Date().toISOString()
        });
    });

    showNotification(`${window.pendingImport.length} users imported successfully`, 'success');
    
    // Close modal
    const modal = bootstrap.Modal.getInstance(document.getElementById('bulkImportModal'));
    modal.hide();

    // Reset
    document.getElementById('csvFile').value = '';
    document.getElementById('importPreview').classList.add('d-none');
    document.getElementById('importUsersBtn').disabled = true;
    window.pendingImport = null;

    // Refresh
    applyFilters();
    updateStatistics();
}

function downloadCSVTemplate() {
    const csv = 'firstName,lastName,email,role,language,status\n' +
                'John,Doe,john.doe@example.com,STUDENT,en,ACTIVE\n' +
                'Jane,Smith,jane.smith@example.com,TEACHER,en,ACTIVE';
    
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'user_import_template.csv';
    a.click();
    window.URL.revokeObjectURL(url);
}

function exportUsers() {
    const csv = 'User ID,First Name,Last Name,Email,Role,Status,Last Login\n' +
                filteredUsers.map(u => 
                    `${u.userId},${u.firstName},${u.lastName},${u.email},${u.role},${u.status},${u.lastLogin}`
                ).join('\n');
    
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `users_export_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
    
    showNotification('Users exported successfully', 'success');
}

function formatDateTime(isoString) {
    const date = new Date(isoString);
    return date.toLocaleString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
}

function showNotification(message, type = 'info') {
    // Use the notifications.js module if available
    if (window.showToast) {
        window.showToast(message, type);
    } else {
        alert(message);
    }
}
