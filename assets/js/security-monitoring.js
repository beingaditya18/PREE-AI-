// Security Monitoring Dashboard
class SecurityMonitoring {
    constructor() {
        this.securityEvents = [];
        this.threatAlerts = [];
        this.authAttempts = [];
        this.rateLimitData = [];
        this.currentFilter = 'all';
        this.init();
    }

    init() {
        this.loadMockData();
        this.renderDashboard();
        this.attachEventListeners();
        this.startAutoRefresh();
    }

    loadMockData() {
        this.securityEvents = this.generateSecurityEvents(50);
        this.threatAlerts = this.generateThreatAlerts(8);
        this.authAttempts = this.generateAuthAttempts(30);
        this.rateLimitData = this.generateRateLimitData(15);
    }

    generateSecurityEvents(count) {
        const events = [];
        const eventTypes = [
            { type: 'login_success', severity: 'info', message: 'Successful login' },
            { type: 'login_failed', severity: 'warning', message: 'Failed login attempt' },
            { type: 'password_reset', severity: 'info', message: 'Password reset requested' },
            { type: 'suspicious_activity', severity: 'warning', message: 'Suspicious activity detected' },
            { type: 'rate_limit_exceeded', severity: 'warning', message: 'Rate limit exceeded' },
            { type: 'unauthorized_access', severity: 'critical', message: 'Unauthorized access attempt' },
            { type: 'data_export', severity: 'info', message: 'Data export requested' },
            { type: 'permission_change', severity: 'warning', message: 'User permissions modified' },
            { type: 'sql_injection_attempt', severity: 'critical', message: 'SQL injection attempt blocked' },
            { type: 'xss_attempt', severity: 'critical', message: 'XSS attack attempt blocked' }
        ];

        for (let i = 0; i < count; i++) {
            const eventType = eventTypes[Math.floor(Math.random() * eventTypes.length)];
            const timestamp = new Date(Date.now() - Math.random() * 24 * 60 * 60 * 1000);
            
            events.push({
                id: `evt_${Date.now()}_${i}`,
                type: eventType.type,
                severity: eventType.severity,
                message: eventType.message,
                userId: `user_${Math.floor(Math.random() * 1000)}`,
                userEmail: `user${Math.floor(Math.random() * 1000)}@example.com`,
                ipAddress: this.generateRandomIP(),
                timestamp: timestamp
            });
        }

        return events.sort((a, b) => b.timestamp - a.timestamp);
    }

    generateThreatAlerts(count) {
        const threats = [];
        const threatTypes = [
            { type: 'brute_force', severity: 'critical', description: 'Multiple failed login attempts detected' },
            { type: 'sql_injection', severity: 'critical', description: 'SQL injection pattern detected in request' },
            { type: 'xss_attack', severity: 'critical', description: 'Cross-site scripting attempt blocked' },
            { type: 'ddos', severity: 'critical', description: 'Potential DDoS attack detected' },
            { type: 'credential_stuffing', severity: 'warning', description: 'Credential stuffing attempt detected' },
            { type: 'suspicious_location', severity: 'warning', description: 'Login from unusual location' },
            { type: 'api_abuse', severity: 'warning', description: 'Unusual API usage pattern detected' }
        ];

        for (let i = 0; i < count; i++) {
            const threat = threatTypes[Math.floor(Math.random() * threatTypes.length)];
            const timestamp = new Date(Date.now() - Math.random() * 12 * 60 * 60 * 1000);
            
            threats.push({
                id: `threat_${Date.now()}_${i}`,
                type: threat.type,
                severity: threat.severity,
                description: threat.description,
                source: this.generateRandomIP(),
                targetUser: `user_${Math.floor(Math.random() * 1000)}`,
                timestamp: timestamp,
                status: Math.random() > 0.3 ? 'blocked' : 'investigating',
                affectedSystems: this.generateAffectedSystems()
            });
        }

        return threats.sort((a, b) => b.timestamp - a.timestamp);
    }

    generateAuthAttempts(count) {
        const attempts = [];
        const statuses = ['success', 'failed', 'blocked', 'mfa_required'];

        for (let i = 0; i < count; i++) {
            const status = statuses[Math.floor(Math.random() * statuses.length)];
            const timestamp = new Date(Date.now() - Math.random() * 24 * 60 * 60 * 1000);
            const isAnomaly = Math.random() > 0.85;
            
            attempts.push({
                id: `auth_${Date.now()}_${i}`,
                userId: `user_${Math.floor(Math.random() * 1000)}`,
                userEmail: `user${Math.floor(Math.random() * 1000)}@example.com`,
                status: status,
                ipAddress: this.generateRandomIP(),
                location: this.generateRandomLocation(),
                device: this.generateRandomDevice(),
                timestamp: timestamp,
                isAnomaly: isAnomaly,
                anomalyReason: isAnomaly ? this.generateAnomalyReason() : null
            });
        }

        return attempts.sort((a, b) => b.timestamp - a.timestamp);
    }

    generateRateLimitData(count) {
        const data = [];
        const limit = 100;

        for (let i = 0; i < count; i++) {
            const currentRate = Math.floor(Math.random() * 150);
            const status = currentRate > limit ? 'exceeded' : currentRate > limit * 0.8 ? 'warning' : 'normal';
            
            data.push({
                userId: `user_${1000 + i}`,
                userEmail: `user${1000 + i}@example.com`,
                currentRate: currentRate,
                limit: limit,
                status: status,
                lastRequest: new Date(Date.now() - Math.random() * 60 * 1000),
                requestsBlocked: status === 'exceeded' ? Math.floor(Math.random() * 50) : 0
            });
        }

        return data.sort((a, b) => b.currentRate - a.currentRate);
    }

    generateRandomIP() {
        return `${Math.floor(Math.random() * 256)}.${Math.floor(Math.random() * 256)}.${Math.floor(Math.random() * 256)}.${Math.floor(Math.random() * 256)}`;
    }

    generateRandomLocation() {
        const locations = ['New York, US', 'London, UK', 'Tokyo, JP', 'Sydney, AU', 'Berlin, DE', 'Paris, FR', 'Toronto, CA', 'Mumbai, IN'];
        return locations[Math.floor(Math.random() * locations.length)];
    }

    generateRandomDevice() {
        const devices = ['Chrome on Windows', 'Safari on macOS', 'Firefox on Linux', 'Chrome on Android', 'Safari on iOS'];
        return devices[Math.floor(Math.random() * devices.length)];
    }

    generateAnomalyReason() {
        const reasons = [
            'Login from new location',
            'Unusual time of access',
            'Multiple failed attempts',
            'Device fingerprint mismatch',
            'Impossible travel detected'
        ];
        return reasons[Math.floor(Math.random() * reasons.length)];
    }

    generateAffectedSystems() {
        const systems = ['Authentication Service', 'API Gateway', 'Database', 'User Management'];
        const count = Math.floor(Math.random() * 3) + 1;
        return systems.slice(0, count);
    }

    renderDashboard() {
        this.updateStatCards();
        this.renderThreatAlerts();
        this.renderSecurityEvents();
        this.renderAuthAttempts();
        this.renderRateLimitTable();
    }

    updateStatCards() {
        const criticalAlerts = this.threatAlerts.filter(t => t.severity === 'critical').length;
        const failedLogins = this.authAttempts.filter(a => a.status === 'failed').length;
        const rateLimitHits = this.rateLimitData.filter(r => r.status === 'exceeded').length;

        document.getElementById('criticalAlerts').textContent = criticalAlerts;
        document.getElementById('threatCount').textContent = this.threatAlerts.length;
        document.getElementById('failedLogins').textContent = failedLogins;
        document.getElementById('rateLimitHits').textContent = rateLimitHits;
    }

    renderThreatAlerts() {
        const container = document.getElementById('threatAlerts');
        
        if (this.threatAlerts.length === 0) {
            container.innerHTML = '<p class="text-muted text-center py-4">No active threats detected</p>';
            return;
        }

        container.innerHTML = this.threatAlerts.map(threat => `
            <div class="threat-alert ${threat.severity}">
                <div class="threat-header">
                    <div class="threat-info">
                        <span class="threat-badge ${threat.severity}">
                            <i class="bi bi-${this.getThreatIcon(threat.severity)}"></i>
                            ${threat.severity.toUpperCase()}
                        </span>
                        <h6>${threat.description}</h6>
                    </div>
                    <span class="threat-status ${threat.status}">${threat.status}</span>
                </div>
                <div class="threat-details">
                    <div class="detail-item">
                        <i class="bi bi-shield-exclamation"></i>
                        <span>Type: ${this.formatThreatType(threat.type)}</span>
                    </div>
                    <div class="detail-item">
                        <i class="bi bi-geo-alt"></i>
                        <span>Source: ${threat.source}</span>
                    </div>
                    <div class="detail-item">
                        <i class="bi bi-clock"></i>
                        <span>${this.formatTimestamp(threat.timestamp)}</span>
                    </div>
                    <div class="detail-item">
                        <i class="bi bi-hdd-network"></i>
                        <span>Affected: ${threat.affectedSystems.join(', ')}</span>
                    </div>
                </div>
                <div class="threat-actions">
                    <button class="btn btn-sm btn-outline-primary" onclick="securityMonitoring.viewThreatDetails('${threat.id}')">
                        <i class="bi bi-eye"></i> View Details
                    </button>
                    <button class="btn btn-sm btn-outline-success" onclick="securityMonitoring.resolveThreat('${threat.id}')">
                        <i class="bi bi-check-circle"></i> Resolve
                    </button>
                </div>
            </div>
        `).join('');
    }

    renderSecurityEvents() {
        const container = document.getElementById('securityEvents');
        const filteredEvents = this.currentFilter === 'all' 
            ? this.securityEvents 
            : this.securityEvents.filter(e => e.severity === this.currentFilter);

        if (filteredEvents.length === 0) {
            container.innerHTML = '<p class="text-muted text-center py-4">No events found</p>';
            return;
        }

        container.innerHTML = filteredEvents.slice(0, 20).map(event => `
            <div class="security-event ${event.severity}">
                <div class="event-icon ${event.severity}">
                    <i class="bi bi-${this.getEventIcon(event.type)}"></i>
                </div>
                <div class="event-content">
                    <div class="event-header">
                        <span class="event-message">${event.message}</span>
                        <span class="event-time">${this.formatTimestamp(event.timestamp)}</span>
                    </div>
                    <div class="event-details">
                        <span class="event-user">${event.userEmail}</span>
                        <span class="event-ip">${event.ipAddress}</span>
                    </div>
                </div>
            </div>
        `).join('');
    }

    renderAuthAttempts() {
        const container = document.getElementById('authAttempts');

        if (this.authAttempts.length === 0) {
            container.innerHTML = '<p class="text-muted text-center py-4">No authentication attempts</p>';
            return;
        }

        container.innerHTML = this.authAttempts.slice(0, 15).map(attempt => `
            <div class="auth-attempt ${attempt.isAnomaly ? 'anomaly' : ''}">
                <div class="auth-status ${attempt.status}">
                    <i class="bi bi-${this.getAuthIcon(attempt.status)}"></i>
                </div>
                <div class="auth-content">
                    <div class="auth-header">
                        <span class="auth-email">${attempt.userEmail}</span>
                        ${attempt.isAnomaly ? '<span class="anomaly-badge"><i class="bi bi-exclamation-triangle"></i> Anomaly</span>' : ''}
                    </div>
                    <div class="auth-details">
                        <span><i class="bi bi-geo-alt"></i> ${attempt.location}</span>
                        <span><i class="bi bi-laptop"></i> ${attempt.device}</span>
                        <span><i class="bi bi-clock"></i> ${this.formatTimestamp(attempt.timestamp)}</span>
                    </div>
                    ${attempt.isAnomaly ? `<div class="anomaly-reason">${attempt.anomalyReason}</div>` : ''}
                </div>
            </div>
        `).join('');
    }

    renderRateLimitTable() {
        const tbody = document.getElementById('rateLimitTable');

        if (this.rateLimitData.length === 0) {
            tbody.innerHTML = '<tr><td colspan="7" class="text-center text-muted">No rate limit data</td></tr>';
            return;
        }

        tbody.innerHTML = this.rateLimitData.map(data => `
            <tr class="${data.status === 'exceeded' ? 'table-danger' : data.status === 'warning' ? 'table-warning' : ''}">
                <td>${data.userId}</td>
                <td>${data.userEmail}</td>
                <td>
                    <div class="rate-progress">
                        <div class="progress">
                            <div class="progress-bar ${this.getRateProgressClass(data.status)}" 
                                 style="width: ${(data.currentRate / data.limit) * 100}%">
                            </div>
                        </div>
                        <span>${data.currentRate}/min</span>
                    </div>
                </td>
                <td>${data.limit}/min</td>
                <td>
                    <span class="badge bg-${this.getRateStatusColor(data.status)}">
                        ${data.status.toUpperCase()}
                    </span>
                </td>
                <td>${this.formatTimestamp(data.lastRequest)}</td>
                <td>
                    ${data.status === 'exceeded' ? `
                        <button class="btn btn-sm btn-outline-warning" onclick="securityMonitoring.resetRateLimit('${data.userId}')">
                            <i class="bi bi-arrow-counterclockwise"></i> Reset
                        </button>
                    ` : '-'}
                </td>
            </tr>
        `).join('');
    }

    getThreatIcon(severity) {
        const icons = {
            critical: 'exclamation-triangle-fill',
            warning: 'exclamation-circle-fill',
            info: 'info-circle-fill'
        };
        return icons[severity] || 'info-circle';
    }

    getEventIcon(type) {
        const icons = {
            login_success: 'check-circle',
            login_failed: 'x-circle',
            password_reset: 'key',
            suspicious_activity: 'exclamation-triangle',
            rate_limit_exceeded: 'speedometer',
            unauthorized_access: 'shield-x',
            data_export: 'download',
            permission_change: 'person-gear',
            sql_injection_attempt: 'bug',
            xss_attempt: 'code-slash'
        };
        return icons[type] || 'circle';
    }

    getAuthIcon(status) {
        const icons = {
            success: 'check-circle-fill',
            failed: 'x-circle-fill',
            blocked: 'shield-x',
            mfa_required: 'shield-check'
        };
        return icons[status] || 'circle';
    }

    getRateProgressClass(status) {
        return status === 'exceeded' ? 'bg-danger' : status === 'warning' ? 'bg-warning' : 'bg-success';
    }

    getRateStatusColor(status) {
        return status === 'exceeded' ? 'danger' : status === 'warning' ? 'warning' : 'success';
    }

    formatThreatType(type) {
        return type.split('_').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ');
    }

    formatTimestamp(timestamp) {
        const now = new Date();
        const diff = now - timestamp;
        const minutes = Math.floor(diff / 60000);
        const hours = Math.floor(diff / 3600000);
        const days = Math.floor(diff / 86400000);

        if (minutes < 1) return 'Just now';
        if (minutes < 60) return `${minutes}m ago`;
        if (hours < 24) return `${hours}h ago`;
        if (days < 7) return `${days}d ago`;
        return timestamp.toLocaleDateString();
    }

    attachEventListeners() {
        document.querySelectorAll('[data-filter]').forEach(btn => {
            btn.addEventListener('click', (e) => {
                document.querySelectorAll('[data-filter]').forEach(b => b.classList.remove('active'));
                e.target.classList.add('active');
                this.currentFilter = e.target.dataset.filter;
                this.renderSecurityEvents();
            });
        });

        document.getElementById('refreshThreats')?.addEventListener('click', () => {
            this.threatAlerts = this.generateThreatAlerts(8);
            this.renderThreatAlerts();
            this.updateStatCards();
            showNotification('Threat alerts refreshed', 'success');
        });

        document.getElementById('exportAuthLog')?.addEventListener('click', () => {
            this.exportAuthLog();
        });

        document.getElementById('generateReport')?.addEventListener('click', () => {
            this.generateSecurityReport();
        });
    }

    viewThreatDetails(threatId) {
        const threat = this.threatAlerts.find(t => t.id === threatId);
        if (threat) {
            showNotification(`Viewing details for ${threat.type}`, 'info');
        }
    }

    resolveThreat(threatId) {
        const index = this.threatAlerts.findIndex(t => t.id === threatId);
        if (index !== -1) {
            this.threatAlerts[index].status = 'resolved';
            this.renderThreatAlerts();
            this.updateStatCards();
            showNotification('Threat marked as resolved', 'success');
        }
    }

    resetRateLimit(userId) {
        const user = this.rateLimitData.find(u => u.userId === userId);
        if (user) {
            user.currentRate = 0;
            user.status = 'normal';
            user.requestsBlocked = 0;
            this.renderRateLimitTable();
            this.updateStatCards();
            showNotification(`Rate limit reset for ${user.userEmail}`, 'success');
        }
    }

    exportAuthLog() {
        const csvContent = this.authAttempts.map(attempt => 
            `${attempt.timestamp.toISOString()},${attempt.userEmail},${attempt.status},${attempt.ipAddress},${attempt.location},${attempt.device},${attempt.isAnomaly ? attempt.anomalyReason : 'N/A'}`
        ).join('\n');

        const blob = new Blob([`Timestamp,Email,Status,IP Address,Location,Device,Anomaly\n${csvContent}`], { type: 'text/csv' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `auth-log-${new Date().toISOString().split('T')[0]}.csv`;
        a.click();
        window.URL.revokeObjectURL(url);
        
        showNotification('Authentication log exported successfully', 'success');
    }

    generateSecurityReport() {
        const reportType = document.getElementById('reportType').value;
        const dateRange = document.getElementById('reportDateRange').value;
        const format = document.getElementById('reportFormat').value;

        showNotification(`Generating ${reportType} report in ${format.toUpperCase()} format for ${dateRange}...`, 'info');

        setTimeout(() => {
            showNotification('Security report generated successfully', 'success');
        }, 1500);
    }

    startAutoRefresh() {
        setInterval(() => {
            const newEvent = this.generateSecurityEvents(1)[0];
            this.securityEvents.unshift(newEvent);
            this.securityEvents = this.securityEvents.slice(0, 50);
            this.renderSecurityEvents();
            this.updateStatCards();
        }, 30000);
    }
}

let securityMonitoring;
document.addEventListener('DOMContentLoaded', () => {
    securityMonitoring = new SecurityMonitoring();
});
