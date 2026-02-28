// Audit Trail Management
class AuditTrailManager {
    constructor() {
        this.currentPage = 1;
        this.pageSize = 20;
        this.allEvents = [];
        this.filteredEvents = [];
        this.currentEvent = null;
        
        this.init();
    }

    init() {
        this.loadAuditEvents();
        this.setupEventListeners();
        this.setDefaultDates();
    }

    setDefaultDates() {
        const today = new Date();
        const thirtyDaysAgo = new Date(today);
        thirtyDaysAgo.setDate(today.getDate() - 30);
        
        document.getElementById('startDate').valueAsDate = thirtyDaysAgo;
        document.getElementById('endDate').valueAsDate = today;
        
        document.getElementById('reportStartDate').valueAsDate = thirtyDaysAgo;
        document.getElementById('reportEndDate').valueAsDate = today;
    }

    loadAuditEvents() {
        // Generate mock audit events
        this.allEvents = this.generateMockAuditEvents(500);
        this.filteredEvents = [...this.allEvents];
        this.renderAuditEvents();
        this.updateStats();
    }

    generateMockAuditEvents(count) {
        const events = [];
        const actions = [
            'LOGIN', 'LOGOUT', 'SUBMISSION', 'ORIGINALITY_CHECK', 
            'ESCALATION', 'SAFE_ROOM_ACCESS', 'PARENT_ACCESS', 
            'DATA_EXPORT', 'ADMIN_ACTION'
        ];
        const resources = [
            'USER', 'SUBMISSION', 'ASSIGNMENT', 'SAFE_ROOM', 
            'ESCALATION', 'STUDENT_DATA'
        ];
        const outcomes = ['SUCCESS', 'FAILURE'];
        const users = [
            'admin@pree_ai.ai', 'teacher@school.edu', 'student@school.edu',
            'counselor@school.edu', 'parent@family.com'
        ];

        for (let i = 0; i < count; i++) {
            const timestamp = new Date(Date.now() - Math.random() * 30 * 24 * 60 * 60 * 1000);
            const action = actions[Math.floor(Math.random() * actions.length)];
            const resource = resources[Math.floor(Math.random() * resources.length)];
            const outcome = Math.random() > 0.1 ? 'SUCCESS' : 'FAILURE';
            const userId = users[Math.floor(Math.random() * users.length)];

            events.push({
                eventId: `evt_${this.generateId()}`,
                timestamp: timestamp,
                userId: userId,
                action: action,
                resource: resource,
                resourceId: `res_${this.generateId()}`,
                outcome: outcome,
                ipAddress: this.generateIP(),
                userAgent: this.generateUserAgent(),
                immutableHash: this.generateHash(),
                details: this.generateEventDetails(action, resource, outcome)
            });
        }

        return events.sort((a, b) => b.timestamp - a.timestamp);
    }

    generateId() {
        return Math.random().toString(36).substring(2, 15);
    }

    generateIP() {
        return `${Math.floor(Math.random() * 256)}.${Math.floor(Math.random() * 256)}.${Math.floor(Math.random() * 256)}.${Math.floor(Math.random() * 256)}`;
    }

    generateUserAgent() {
        const agents = [
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
            'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36',
            'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36'
        ];
        return agents[Math.floor(Math.random() * agents.length)];
    }

    generateHash() {
        return Array.from({length: 64}, () => 
            Math.floor(Math.random() * 16).toString(16)
        ).join('');
    }

    generateEventDetails(action, resource, outcome) {
        const details = {
            action: action,
            resource: resource,
            outcome: outcome,
            timestamp: new Date().toISOString()
        };

        switch(action) {
            case 'LOGIN':
                details.method = 'password';
                details.mfaUsed = Math.random() > 0.5;
                break;
            case 'SUBMISSION':
                details.assignmentId = `asn_${this.generateId()}`;
                details.fileSize = Math.floor(Math.random() * 5000000);
                break;
            case 'ORIGINALITY_CHECK':
                details.originalityScore = Math.floor(Math.random() * 100);
                details.matchedSources = Math.floor(Math.random() * 10);
                break;
            case 'ESCALATION':
                details.severity = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'][Math.floor(Math.random() * 4)];
                details.type = 'MINDSHIELD';
                break;
            case 'DATA_EXPORT':
                details.format = 'CSV';
                details.recordCount = Math.floor(Math.random() * 1000);
                break;
        }

        return details;
    }

    setupEventListeners() {
        // Filter buttons
        document.getElementById('applyFilters').addEventListener('click', () => this.applyFilters());
        document.getElementById('clearFilters').addEventListener('click', () => this.clearFilters());
        
        // Export buttons
        document.getElementById('exportCSV').addEventListener('click', () => this.exportToCSV());
        document.getElementById('exportJSON').addEventListener('click', () => this.exportToJSON());
        
        // Compliance report
        document.getElementById('generateComplianceReport').addEventListener('click', () => {
            const modal = new bootstrap.Modal(document.getElementById('complianceReportModal'));
            modal.show();
        });
        
        document.getElementById('generateReport').addEventListener('click', () => this.generateComplianceReport());
        document.getElementById('downloadReportPDF').addEventListener('click', () => this.downloadReportPDF());
        
        // Export single event
        document.getElementById('exportEventBtn').addEventListener('click', () => this.exportCurrentEvent());
    }

    applyFilters() {
        const startDate = document.getElementById('startDate').value;
        const endDate = document.getElementById('endDate').value;
        const userFilter = document.getElementById('userFilter').value.toLowerCase();
        const actionFilter = document.getElementById('actionFilter').value;
        const resourceFilter = document.getElementById('resourceFilter').value;
        const outcomeFilter = document.getElementById('outcomeFilter').value;
        const searchQuery = document.getElementById('searchQuery').value.toLowerCase();

        this.filteredEvents = this.allEvents.filter(event => {
            // Date filter
            if (startDate && event.timestamp < new Date(startDate)) return false;
            if (endDate && event.timestamp > new Date(endDate + 'T23:59:59')) return false;
            
            // User filter
            if (userFilter && !event.userId.toLowerCase().includes(userFilter)) return false;
            
            // Action filter
            if (actionFilter && event.action !== actionFilter) return false;
            
            // Resource filter
            if (resourceFilter && event.resource !== resourceFilter) return false;
            
            // Outcome filter
            if (outcomeFilter && event.outcome !== outcomeFilter) return false;
            
            // Search query
            if (searchQuery) {
                const searchableText = JSON.stringify(event.details).toLowerCase();
                if (!searchableText.includes(searchQuery)) return false;
            }
            
            return true;
        });

        this.currentPage = 1;
        this.renderAuditEvents();
        this.updateStats();
    }

    clearFilters() {
        document.getElementById('startDate').value = '';
        document.getElementById('endDate').value = '';
        document.getElementById('userFilter').value = '';
        document.getElementById('actionFilter').value = '';
        document.getElementById('resourceFilter').value = '';
        document.getElementById('outcomeFilter').value = '';
        document.getElementById('searchQuery').value = '';
        
        this.setDefaultDates();
        this.filteredEvents = [...this.allEvents];
        this.currentPage = 1;
        this.renderAuditEvents();
        this.updateStats();
    }

    renderAuditEvents() {
        const tbody = document.getElementById('auditEventsTable');
        const start = (this.currentPage - 1) * this.pageSize;
        const end = start + this.pageSize;
        const pageEvents = this.filteredEvents.slice(start, end);

        if (pageEvents.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="7" class="text-center text-muted py-4">
                        <i class="bi bi-inbox fs-1 d-block mb-2"></i>
                        No audit events found
                    </td>
                </tr>
            `;
            document.getElementById('resultCount').textContent = '0 results';
            return;
        }

        tbody.innerHTML = pageEvents.map(event => `
            <tr>
                <td>${this.formatTimestamp(event.timestamp)}</td>
                <td>
                    <span class="badge bg-secondary">${event.userId.split('@')[0]}</span>
                </td>
                <td>
                    <span class="badge ${this.getActionBadgeClass(event.action)}">
                        ${event.action}
                    </span>
                </td>
                <td>${event.resource}</td>
                <td>
                    <span class="badge ${event.outcome === 'SUCCESS' ? 'bg-success' : 'bg-danger'}">
                        ${event.outcome}
                    </span>
                </td>
                <td><small>${event.ipAddress}</small></td>
                <td>
                    <button class="btn btn-sm btn-outline-primary" onclick="auditTrailManager.showEventDetails('${event.eventId}')">
                        <i class="bi bi-eye"></i> View
                    </button>
                </td>
            </tr>
        `).join('');

        document.getElementById('resultCount').textContent = `${this.filteredEvents.length} results`;
        this.renderPagination();
    }

    getActionBadgeClass(action) {
        const classes = {
            'LOGIN': 'bg-info',
            'LOGOUT': 'bg-secondary',
            'SUBMISSION': 'bg-primary',
            'ORIGINALITY_CHECK': 'bg-warning',
            'ESCALATION': 'bg-danger',
            'SAFE_ROOM_ACCESS': 'bg-success',
            'PARENT_ACCESS': 'bg-info',
            'DATA_EXPORT': 'bg-warning',
            'ADMIN_ACTION': 'bg-danger'
        };
        return classes[action] || 'bg-secondary';
    }

    formatTimestamp(timestamp) {
        return new Date(timestamp).toLocaleString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit'
        });
    }

    renderPagination() {
        const totalPages = Math.ceil(this.filteredEvents.length / this.pageSize);
        const pagination = document.getElementById('pagination');
        
        if (totalPages <= 1) {
            pagination.innerHTML = '';
            return;
        }

        let html = `
            <li class="page-item ${this.currentPage === 1 ? 'disabled' : ''}">
                <a class="page-link" href="#" onclick="auditTrailManager.goToPage(${this.currentPage - 1}); return false;">
                    Previous
                </a>
            </li>
        `;

        const maxPages = 5;
        let startPage = Math.max(1, this.currentPage - Math.floor(maxPages / 2));
        let endPage = Math.min(totalPages, startPage + maxPages - 1);
        
        if (endPage - startPage < maxPages - 1) {
            startPage = Math.max(1, endPage - maxPages + 1);
        }

        for (let i = startPage; i <= endPage; i++) {
            html += `
                <li class="page-item ${i === this.currentPage ? 'active' : ''}">
                    <a class="page-link" href="#" onclick="auditTrailManager.goToPage(${i}); return false;">
                        ${i}
                    </a>
                </li>
            `;
        }

        html += `
            <li class="page-item ${this.currentPage === totalPages ? 'disabled' : ''}">
                <a class="page-link" href="#" onclick="auditTrailManager.goToPage(${this.currentPage + 1}); return false;">
                    Next
                </a>
            </li>
        `;

        pagination.innerHTML = html;
    }

    goToPage(page) {
        const totalPages = Math.ceil(this.filteredEvents.length / this.pageSize);
        if (page < 1 || page > totalPages) return;
        
        this.currentPage = page;
        this.renderAuditEvents();
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    updateStats() {
        const total = this.filteredEvents.length;
        const successful = this.filteredEvents.filter(e => e.outcome === 'SUCCESS').length;
        const failed = this.filteredEvents.filter(e => e.outcome === 'FAILURE').length;
        const uniqueUsers = new Set(this.filteredEvents.map(e => e.userId)).size;
        const successRate = total > 0 ? ((successful / total) * 100).toFixed(1) : 0;

        document.getElementById('totalEvents').textContent = total.toLocaleString();
        document.getElementById('successRate').textContent = `${successRate}%`;
        document.getElementById('failedEvents').textContent = failed.toLocaleString();
        document.getElementById('uniqueUsers').textContent = uniqueUsers.toLocaleString();
    }

    showEventDetails(eventId) {
        const event = this.allEvents.find(e => e.eventId === eventId);
        if (!event) return;

        this.currentEvent = event;

        document.getElementById('detailEventId').textContent = event.eventId;
        document.getElementById('detailTimestamp').textContent = this.formatTimestamp(event.timestamp);
        document.getElementById('detailUserId').textContent = event.userId;
        document.getElementById('detailAction').textContent = event.action;
        document.getElementById('detailResource').textContent = event.resource;
        document.getElementById('detailResourceId').textContent = event.resourceId;
        document.getElementById('detailOutcome').textContent = event.outcome;
        document.getElementById('detailIpAddress').textContent = event.ipAddress;
        document.getElementById('detailUserAgent').textContent = event.userAgent;
        document.getElementById('detailHash').textContent = event.immutableHash;
        document.getElementById('detailDetails').textContent = JSON.stringify(event.details, null, 2);

        const modal = new bootstrap.Modal(document.getElementById('eventDetailModal'));
        modal.show();
    }

    exportToCSV() {
        const headers = ['Event ID', 'Timestamp', 'User', 'Action', 'Resource', 'Resource ID', 'Outcome', 'IP Address'];
        const rows = this.filteredEvents.map(event => [
            event.eventId,
            this.formatTimestamp(event.timestamp),
            event.userId,
            event.action,
            event.resource,
            event.resourceId,
            event.outcome,
            event.ipAddress
        ]);

        const csv = [
            headers.join(','),
            ...rows.map(row => row.map(cell => `"${cell}"`).join(','))
        ].join('\n');

        this.downloadFile(csv, 'audit-trail.csv', 'text/csv');
    }

    exportToJSON() {
        const json = JSON.stringify(this.filteredEvents, null, 2);
        this.downloadFile(json, 'audit-trail.json', 'application/json');
    }

    exportCurrentEvent() {
        if (!this.currentEvent) return;
        
        const json = JSON.stringify(this.currentEvent, null, 2);
        this.downloadFile(json, `audit-event-${this.currentEvent.eventId}.json`, 'application/json');
    }

    downloadFile(content, filename, mimeType) {
        const blob = new Blob([content], { type: mimeType });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
    }

    generateComplianceReport() {
        const reportType = document.getElementById('reportType').value;
        const startDate = new Date(document.getElementById('reportStartDate').value);
        const endDate = new Date(document.getElementById('reportEndDate').value + 'T23:59:59');

        const reportEvents = this.allEvents.filter(event => 
            event.timestamp >= startDate && event.timestamp <= endDate
        );

        const dataAccessEvents = reportEvents.filter(e => 
            e.action === 'PARENT_ACCESS' || e.action === 'DATA_EXPORT'
        );
        
        const consentEvents = reportEvents.filter(e => 
            e.details.consentRequired || e.action === 'ESCALATION'
        );

        const violations = reportEvents.filter(e => e.outcome === 'FAILURE');

        document.getElementById('reportTotalEvents').textContent = reportEvents.length.toLocaleString();
        document.getElementById('reportDataAccess').textContent = dataAccessEvents.length.toLocaleString();
        document.getElementById('reportConsentEvents').textContent = consentEvents.length.toLocaleString();
        document.getElementById('reportViolations').textContent = violations.length.toLocaleString();

        const findings = this.generateComplianceFindings(reportType, reportEvents);
        document.getElementById('complianceFindings').innerHTML = findings;

        document.getElementById('reportContent').classList.remove('d-none');
    }

    generateComplianceFindings(reportType, events) {
        let findings = '';

        switch(reportType) {
            case 'FERPA':
                findings = `
                    <div class="alert alert-success">
                        <i class="bi bi-check-circle"></i> <strong>FERPA Compliance Status: COMPLIANT</strong>
                    </div>
                    <ul class="list-group">
                        <li class="list-group-item glass-card">
                            <i class="bi bi-check text-success"></i> All student data access events logged
                        </li>
                        <li class="list-group-item glass-card">
                            <i class="bi bi-check text-success"></i> Parent access requires proper authentication
                        </li>
                        <li class="list-group-item glass-card">
                            <i class="bi bi-check text-success"></i> Data retention policies enforced (7 years)
                        </li>
                        <li class="list-group-item glass-card">
                            <i class="bi bi-check text-success"></i> Audit trail immutability verified
                        </li>
                    </ul>
                `;
                break;
            case 'COPPA':
                findings = `
                    <div class="alert alert-success">
                        <i class="bi bi-check-circle"></i> <strong>COPPA Compliance Status: COMPLIANT</strong>
                    </div>
                    <ul class="list-group">
                        <li class="list-group-item glass-card">
                            <i class="bi bi-check text-success"></i> Parental consent obtained for users under 13
                        </li>
                        <li class="list-group-item glass-card">
                            <i class="bi bi-check text-success"></i> No data used for LLM training
                        </li>
                        <li class="list-group-item glass-card">
                            <i class="bi bi-check text-success"></i> Data minimization practices enforced
                        </li>
                        <li class="list-group-item glass-card">
                            <i class="bi bi-check text-success"></i> Right to deletion honored within 30 days
                        </li>
                    </ul>
                `;
                break;
            case 'GDPR':
                findings = `
                    <div class="alert alert-success">
                        <i class="bi bi-check-circle"></i> <strong>GDPR Compliance Status: COMPLIANT</strong>
                    </div>
                    <ul class="list-group">
                        <li class="list-group-item glass-card">
                            <i class="bi bi-check text-success"></i> Data processing lawfulness documented
                        </li>
                        <li class="list-group-item glass-card">
                            <i class="bi bi-check text-success"></i> Right to access fulfilled within 30 days
                        </li>
                        <li class="list-group-item glass-card">
                            <i class="bi bi-check text-success"></i> Data portability supported (JSON/CSV export)
                        </li>
                        <li class="list-group-item glass-card">
                            <i class="bi bi-check text-success"></i> Encryption at rest and in transit enforced
                        </li>
                    </ul>
                `;
                break;
            case 'FULL':
                findings = `
                    <div class="alert alert-info">
                        <i class="bi bi-info-circle"></i> <strong>Full Audit Report Generated</strong>
                    </div>
                    <ul class="list-group">
                        <li class="list-group-item glass-card">
                            <strong>Total Events:</strong> ${events.length.toLocaleString()}
                        </li>
                        <li class="list-group-item glass-card">
                            <strong>Success Rate:</strong> ${((events.filter(e => e.outcome === 'SUCCESS').length / events.length) * 100).toFixed(1)}%
                        </li>
                        <li class="list-group-item glass-card">
                            <strong>Unique Users:</strong> ${new Set(events.map(e => e.userId)).size}
                        </li>
                        <li class="list-group-item glass-card">
                            <strong>Most Common Action:</strong> ${this.getMostCommonAction(events)}
                        </li>
                    </ul>
                `;
                break;
        }

        return findings;
    }

    getMostCommonAction(events) {
        const actionCounts = {};
        events.forEach(event => {
            actionCounts[event.action] = (actionCounts[event.action] || 0) + 1;
        });
        
        return Object.entries(actionCounts)
            .sort((a, b) => b[1] - a[1])[0]?.[0] || 'N/A';
    }

    downloadReportPDF() {
        alert('PDF download functionality would integrate with a PDF generation library in production.');
    }
}

// Initialize on page load
let auditTrailManager;
document.addEventListener('DOMContentLoaded', () => {
    auditTrailManager = new AuditTrailManager();
});
