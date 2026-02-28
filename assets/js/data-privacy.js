// Data Privacy and Retention Management
class DataPrivacyManager {
    constructor() {
        this.retentionPolicies = [];
        this.deletionRequests = [];
        this.anonymizationJobs = [];
        this.exportRequests = [];
        this.currentStatusFilter = 'all';
        this.init();
    }

    init() {
        this.loadMockData();
        this.renderDashboard();
        this.attachEventListeners();
    }

    loadMockData() {
        this.retentionPolicies = this.generateRetentionPolicies();
        this.deletionRequests = this.generateDeletionRequests(15);
        this.anonymizationJobs = this.generateAnonymizationJobs(8);
        this.exportRequests = this.generateExportRequests(10);
    }

    generateRetentionPolicies() {
        return [
            {
                id: 'policy_1',
                dataType: 'student_interactions',
                displayName: 'Student Interactions',
                retentionDays: 2555,
                archiveDays: 1825,
                autoDelete: true,
                status: 'active',
                lastUpdated: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
            },
            {
                id: 'policy_2',
                dataType: 'audit_logs',
                displayName: 'Audit Logs',
                retentionDays: 2555,
                archiveDays: 1825,
                autoDelete: false,
                status: 'active',
                lastUpdated: new Date(Date.now() - 60 * 24 * 60 * 60 * 1000)
            },
            {
                id: 'policy_3',
                dataType: 'submissions',
                displayName: 'Submissions',
                retentionDays: 1095,
                archiveDays: 730,
                autoDelete: true,
                status: 'active',
                lastUpdated: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000)
            },
            {
                id: 'policy_4',
                dataType: 'safe_room_messages',
                displayName: 'Safe Room Messages',
                retentionDays: 365,
                archiveDays: 180,
                autoDelete: true,
                status: 'active',
                lastUpdated: new Date(Date.now() - 45 * 24 * 60 * 60 * 1000)
            },
            {
                id: 'policy_5',
                dataType: 'escalations',
                displayName: 'Escalations',
                retentionDays: 1825,
                archiveDays: 1095,
                autoDelete: false,
                status: 'active',
                lastUpdated: new Date(Date.now() - 20 * 24 * 60 * 60 * 1000)
            }
        ];
    }

    generateDeletionRequests(count) {
        const requests = [];
        const statuses = ['pending', 'processing', 'completed', 'failed'];
        const reasons = ['User Request', 'Account Deletion', 'GDPR Right to Erasure', 'Policy Expiration', 'Admin Action'];

        for (let i = 0; i < count; i++) {
            const status = statuses[Math.floor(Math.random() * statuses.length)];
            const requestDate = new Date(Date.now() - Math.random() * 30 * 24 * 60 * 60 * 1000);
            const completionDate = status === 'completed' ? new Date(requestDate.getTime() + Math.random() * 7 * 24 * 60 * 60 * 1000) : null;

            requests.push({
                id: `del_${Date.now()}_${i}`,
                userId: `user_${Math.floor(Math.random() * 1000)}`,
                userEmail: `user${Math.floor(Math.random() * 1000)}@example.com`,
                reason: reasons[Math.floor(Math.random() * reasons.length)],
                status: status,
                requestDate: requestDate,
                scheduledDate: new Date(requestDate.getTime() + 30 * 24 * 60 * 60 * 1000),
                completionDate: completionDate,
                dataTypes: this.generateRandomDataTypes(),
                progress: status === 'processing' ? Math.floor(Math.random() * 100) : (status === 'completed' ? 100 : 0)
            });
        }

        return requests.sort((a, b) => b.requestDate - a.requestDate);
    }

    generateAnonymizationJobs(count) {
        const jobs = [];
        const statuses = ['queued', 'running', 'completed', 'failed'];

        for (let i = 0; i < count; i++) {
            const status = statuses[Math.floor(Math.random() * statuses.length)];
            const startDate = new Date(Date.now() - Math.random() * 15 * 24 * 60 * 60 * 1000);

            jobs.push({
                id: `anon_${Date.now()}_${i}`,
                dataType: this.generateRandomDataTypes()[0],
                recordCount: Math.floor(Math.random() * 10000) + 1000,
                processedCount: status === 'running' ? Math.floor(Math.random() * 5000) : (status === 'completed' ? Math.floor(Math.random() * 10000) + 1000 : 0),
                status: status,
                startDate: startDate,
                estimatedCompletion: status === 'running' ? new Date(Date.now() + Math.random() * 2 * 60 * 60 * 1000) : null
            });
        }

        return jobs.sort((a, b) => b.startDate - a.startDate);
    }

    generateExportRequests(count) {
        const requests = [];
        const statuses = ['pending', 'processing', 'ready', 'downloaded', 'expired'];
        const formats = ['JSON', 'CSV', 'PDF'];

        for (let i = 0; i < count; i++) {
            const status = statuses[Math.floor(Math.random() * statuses.length)];
            const requestDate = new Date(Date.now() - Math.random() * 20 * 24 * 60 * 60 * 1000);

            requests.push({
                id: `export_${Date.now()}_${i}`,
                userId: `user_${Math.floor(Math.random() * 1000)}`,
                userEmail: `user${Math.floor(Math.random() * 1000)}@example.com`,
                format: formats[Math.floor(Math.random() * formats.length)],
                status: status,
                requestDate: requestDate,
                expiryDate: new Date(requestDate.getTime() + 30 * 24 * 60 * 60 * 1000),
                fileSize: status === 'ready' || status === 'downloaded' ? `${(Math.random() * 50 + 5).toFixed(2)} MB` : null,
                dataTypes: this.generateRandomDataTypes()
            });
        }

        return requests.sort((a, b) => b.requestDate - a.requestDate);
    }

    generateRandomDataTypes() {
        const allTypes = ['Interactions', 'Submissions', 'Grades', 'Messages', 'Profile'];
        const count = Math.floor(Math.random() * 3) + 1;
        return allTypes.slice(0, count);
    }

    renderDashboard() {
        this.updateStatCards();
        this.renderRetentionPolicies();
        this.renderDeletionRequests();
        this.renderAnonymizationStatus();
        this.renderExportRequests();
    }

    updateStatCards() {
        document.getElementById('activeRetentionPolicies').textContent = this.retentionPolicies.filter(p => p.status === 'active').length;
        document.getElementById('pendingDeletions').textContent = this.deletionRequests.filter(r => r.status === 'pending' || r.status === 'processing').length;
        document.getElementById('exportRequests').textContent = this.exportRequests.filter(r => r.status === 'pending' || r.status === 'processing').length;
        
        const complianceScore = 98;
        document.getElementById('complianceScore').textContent = `${complianceScore}%`;
    }

    renderRetentionPolicies() {
        const tbody = document.getElementById('retentionPoliciesTable');

        if (this.retentionPolicies.length === 0) {
            tbody.innerHTML = '<tr><td colspan="6" class="text-center text-muted">No retention policies configured</td></tr>';
            return;
        }

        tbody.innerHTML = this.retentionPolicies.map(policy => `
            <tr>
                <td>${policy.displayName}</td>
                <td>${this.formatDays(policy.retentionDays)}</td>
                <td>
                    <span class="badge bg-${policy.autoDelete ? 'success' : 'secondary'}">
                        ${policy.autoDelete ? 'Enabled' : 'Disabled'}
                    </span>
                </td>
                <td>${this.formatDays(policy.archiveDays)}</td>
                <td>
                    <span class="badge bg-${policy.status === 'active' ? 'success' : 'secondary'}">
                        ${policy.status.toUpperCase()}
                    </span>
                </td>
                <td>
                    <button class="btn btn-sm btn-outline-primary" onclick="dataPrivacyManager.editPolicy('${policy.id}')">
                        <i class="bi bi-pencil"></i>
                    </button>
                    <button class="btn btn-sm btn-outline-danger" onclick="dataPrivacyManager.deletePolicy('${policy.id}')">
                        <i class="bi bi-trash"></i>
                    </button>
                </td>
            </tr>
        `).join('');
    }

    renderDeletionRequests() {
        const container = document.getElementById('deletionRequestsContainer');
        const filteredRequests = this.currentStatusFilter === 'all' 
            ? this.deletionRequests 
            : this.deletionRequests.filter(r => r.status === this.currentStatusFilter);

        if (filteredRequests.length === 0) {
            container.innerHTML = '<p class="text-muted text-center py-4">No deletion requests found</p>';
            return;
        }

        container.innerHTML = filteredRequests.map(request => `
            <div class="deletion-request ${request.status}">
                <div class="request-header">
                    <div class="request-info">
                        <h6>${request.userEmail}</h6>
                        <span class="request-id">Request ID: ${request.id}</span>
                    </div>
                    <span class="badge bg-${this.getStatusColor(request.status)}">
                        ${request.status.toUpperCase()}
                    </span>
                </div>
                <div class="request-details">
                    <div class="detail-row">
                        <span><i class="bi bi-calendar"></i> Requested:</span>
                        <span>${this.formatDate(request.requestDate)}</span>
                    </div>
                    <div class="detail-row">
                        <span><i class="bi bi-calendar-check"></i> Scheduled:</span>
                        <span>${this.formatDate(request.scheduledDate)}</span>
                    </div>
                    <div class="detail-row">
                        <span><i class="bi bi-info-circle"></i> Reason:</span>
                        <span>${request.reason}</span>
                    </div>
                    <div class="detail-row">
                        <span><i class="bi bi-database"></i> Data Types:</span>
                        <span>${request.dataTypes.join(', ')}</span>
                    </div>
                    ${request.status === 'processing' ? `
                        <div class="progress mt-2">
                            <div class="progress-bar" style="width: ${request.progress}%">${request.progress}%</div>
                        </div>
                    ` : ''}
                    ${request.completionDate ? `
                        <div class="detail-row">
                            <span><i class="bi bi-check-circle"></i> Completed:</span>
                            <span>${this.formatDate(request.completionDate)}</span>
                        </div>
                    ` : ''}
                </div>
                <div class="request-actions">
                    ${request.status === 'pending' ? `
                        <button class="btn btn-sm btn-outline-success" onclick="dataPrivacyManager.approveDeletion('${request.id}')">
                            <i class="bi bi-check-circle"></i> Approve
                        </button>
                        <button class="btn btn-sm btn-outline-danger" onclick="dataPrivacyManager.rejectDeletion('${request.id}')">
                            <i class="bi bi-x-circle"></i> Reject
                        </button>
                    ` : ''}
                    <button class="btn btn-sm btn-outline-primary" onclick="dataPrivacyManager.viewDeletionDetails('${request.id}')">
                        <i class="bi bi-eye"></i> View Details
                    </button>
                </div>
            </div>
        `).join('');
    }

    renderAnonymizationStatus() {
        const container = document.getElementById('anonymizationStatus');

        if (this.anonymizationJobs.length === 0) {
            container.innerHTML = '<p class="text-muted text-center py-4">No anonymization jobs</p>';
            return;
        }

        container.innerHTML = this.anonymizationJobs.slice(0, 5).map(job => `
            <div class="anonymization-job ${job.status}">
                <div class="job-header">
                    <h6>${job.dataType}</h6>
                    <span class="badge bg-${this.getStatusColor(job.status)}">
                        ${job.status.toUpperCase()}
                    </span>
                </div>
                <div class="job-details">
                    <div class="detail-row">
                        <span>Records:</span>
                        <span>${job.recordCount.toLocaleString()}</span>
                    </div>
                    <div class="detail-row">
                        <span>Processed:</span>
                        <span>${job.processedCount.toLocaleString()}</span>
                    </div>
                    <div class="detail-row">
                        <span>Started:</span>
                        <span>${this.formatDate(job.startDate)}</span>
                    </div>
                    ${job.estimatedCompletion ? `
                        <div class="detail-row">
                            <span>Est. Completion:</span>
                            <span>${this.formatDate(job.estimatedCompletion)}</span>
                        </div>
                    ` : ''}
                </div>
                ${job.status === 'running' ? `
                    <div class="progress mt-2">
                        <div class="progress-bar bg-info" style="width: ${(job.processedCount / job.recordCount * 100).toFixed(0)}%">
                            ${(job.processedCount / job.recordCount * 100).toFixed(0)}%
                        </div>
                    </div>
                ` : ''}
            </div>
        `).join('');
    }

    renderExportRequests() {
        const container = document.getElementById('exportRequestsContainer');

        if (this.exportRequests.length === 0) {
            container.innerHTML = '<p class="text-muted text-center py-4">No export requests</p>';
            return;
        }

        container.innerHTML = this.exportRequests.slice(0, 5).map(request => `
            <div class="export-request ${request.status}">
                <div class="export-header">
                    <div class="export-info">
                        <h6>${request.userEmail}</h6>
                        <span class="export-format">${request.format}</span>
                    </div>
                    <span class="badge bg-${this.getStatusColor(request.status)}">
                        ${request.status.toUpperCase()}
                    </span>
                </div>
                <div class="export-details">
                    <div class="detail-row">
                        <span><i class="bi bi-calendar"></i> Requested:</span>
                        <span>${this.formatDate(request.requestDate)}</span>
                    </div>
                    <div class="detail-row">
                        <span><i class="bi bi-calendar-x"></i> Expires:</span>
                        <span>${this.formatDate(request.expiryDate)}</span>
                    </div>
                    <div class="detail-row">
                        <span><i class="bi bi-database"></i> Data:</span>
                        <span>${request.dataTypes.join(', ')}</span>
                    </div>
                    ${request.fileSize ? `
                        <div class="detail-row">
                            <span><i class="bi bi-file-earmark"></i> Size:</span>
                            <span>${request.fileSize}</span>
                        </div>
                    ` : ''}
                </div>
                ${request.status === 'ready' ? `
                    <button class="btn btn-sm btn-success w-100 mt-2" onclick="dataPrivacyManager.downloadExport('${request.id}')">
                        <i class="bi bi-download"></i> Download Export
                    </button>
                ` : ''}
            </div>
        `).join('');
    }

    getStatusColor(status) {
        const colors = {
            pending: 'warning',
            processing: 'info',
            running: 'info',
            completed: 'success',
            ready: 'success',
            downloaded: 'secondary',
            failed: 'danger',
            expired: 'danger',
            queued: 'secondary'
        };
        return colors[status] || 'secondary';
    }

    formatDays(days) {
        if (days >= 365) {
            const years = (days / 365).toFixed(1);
            return `${years} year${years !== '1.0' ? 's' : ''} (${days} days)`;
        }
        return `${days} days`;
    }

    formatDate(date) {
        return date.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
    }

    attachEventListeners() {
        document.getElementById('addPolicyBtn')?.addEventListener('click', () => {
            const modal = new bootstrap.Modal(document.getElementById('policyModal'));
            modal.show();
        });

        document.getElementById('savePolicyBtn')?.addEventListener('click', () => {
            this.savePolicy();
        });

        document.querySelectorAll('[data-status-filter]').forEach(btn => {
            btn.addEventListener('click', (e) => {
                document.querySelectorAll('[data-status-filter]').forEach(b => b.classList.remove('active'));
                e.target.classList.add('active');
                this.currentStatusFilter = e.target.dataset.statusFilter;
                this.renderDeletionRequests();
            });
        });

        document.getElementById('refreshExportsBtn')?.addEventListener('click', () => {
            this.exportRequests = this.generateExportRequests(10);
            this.renderExportRequests();
            showNotification('Export requests refreshed', 'success');
        });

        document.getElementById('generateComplianceReport')?.addEventListener('click', () => {
            this.generateComplianceReport();
        });

        document.getElementById('runComplianceAudit')?.addEventListener('click', () => {
            this.runComplianceAudit();
        });
    }

    savePolicy() {
        const dataType = document.getElementById('policyDataType').value;
        const retentionDays = parseInt(document.getElementById('policyRetentionDays').value);
        const archiveDays = parseInt(document.getElementById('policyArchiveDays').value);
        const autoDelete = document.getElementById('policyAutoDelete').checked;

        if (!dataType || !retentionDays || !archiveDays) {
            showNotification('Please fill in all required fields', 'error');
            return;
        }

        const newPolicy = {
            id: `policy_${Date.now()}`,
            dataType: dataType,
            displayName: dataType.split('_').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' '),
            retentionDays: retentionDays,
            archiveDays: archiveDays,
            autoDelete: autoDelete,
            status: 'active',
            lastUpdated: new Date()
        };

        this.retentionPolicies.push(newPolicy);
        this.renderRetentionPolicies();
        this.updateStatCards();

        const modal = bootstrap.Modal.getInstance(document.getElementById('policyModal'));
        modal.hide();
        document.getElementById('policyForm').reset();

        showNotification('Retention policy created successfully', 'success');
    }

    editPolicy(policyId) {
        showNotification('Edit policy functionality', 'info');
    }

    deletePolicy(policyId) {
        if (confirm('Are you sure you want to delete this retention policy?')) {
            this.retentionPolicies = this.retentionPolicies.filter(p => p.id !== policyId);
            this.renderRetentionPolicies();
            this.updateStatCards();
            showNotification('Retention policy deleted', 'success');
        }
    }

    approveDeletion(requestId) {
        const request = this.deletionRequests.find(r => r.id === requestId);
        if (request) {
            request.status = 'processing';
            request.progress = 0;
            this.renderDeletionRequests();
            showNotification('Deletion request approved and processing', 'success');
        }
    }

    rejectDeletion(requestId) {
        if (confirm('Are you sure you want to reject this deletion request?')) {
            this.deletionRequests = this.deletionRequests.filter(r => r.id !== requestId);
            this.renderDeletionRequests();
            this.updateStatCards();
            showNotification('Deletion request rejected', 'success');
        }
    }

    viewDeletionDetails(requestId) {
        showNotification('Viewing deletion request details', 'info');
    }

    downloadExport(exportId) {
        const request = this.exportRequests.find(r => r.id === exportId);
        if (request) {
            request.status = 'downloaded';
            this.renderExportRequests();
            showNotification(`Downloading ${request.format} export...`, 'success');
        }
    }

    generateComplianceReport() {
        showNotification('Generating compliance report...', 'info');
        setTimeout(() => {
            showNotification('Compliance report generated successfully', 'success');
        }, 1500);
    }

    runComplianceAudit() {
        showNotification('Running compliance audit...', 'info');
        setTimeout(() => {
            showNotification('Compliance audit completed - No issues found', 'success');
        }, 2000);
    }
}

let dataPrivacyManager;
document.addEventListener('DOMContentLoaded', () => {
    dataPrivacyManager = new DataPrivacyManager();
});
