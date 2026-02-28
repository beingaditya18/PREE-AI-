// Parent Risk Alert and Consent Management JavaScript
// Handles risk alerts, consent settings, and privacy controls

// Mock data for development
const mockChildren = [
    { 
        id: 'child-1', 
        name: 'Emma Johnson', 
        grade: '10th Grade',
        avatar: 'EJ'
    },
    { 
        id: 'child-2', 
        name: 'Liam Johnson', 
        grade: '8th Grade',
        avatar: 'LJ'
    }
];

const mockRiskAlerts = [
    {
        id: 'alert-1',
        severity: 'high',
        type: 'dropout',
        title: 'Elevated Dropout Risk Score',
        description: 'Dropout risk score has increased to 75% based on recent engagement patterns and mastery trends.',
        indicators: [
            'Decreased engagement in Mathematics (40% drop)',
            'Missed 3 consecutive study sessions',
            'Mastery level declining in 2 subjects'
        ],
        timestamp: new Date(Date.now() - 2 * 60 * 60 * 1000),
        acknowledged: false,
        counselorNotified: true,
        recommendations: [
            'Schedule check-in with student',
            'Review study schedule and workload',
            'Consider tutoring support for struggling subjects'
        ]
    },
    {
        id: 'alert-2',
        severity: 'medium',
        type: 'wellbeing',
        title: 'Stress Indicators Detected',
        description: 'MindShield detected elevated stress levels in recent interactions.',
        indicators: [
            '3 consecutive negative sentiment interactions',
            'Expressed feeling overwhelmed with assignments',
            'Study session duration decreased by 30%'
        ],
        timestamp: new Date(Date.now() - 5 * 60 * 60 * 1000),
        acknowledged: false,
        counselorNotified: false,
        recommendations: [
            'Discuss workload and time management',
            'Encourage breaks and stress management techniques',
            'Monitor for continued patterns'
        ]
    },
    {
        id: 'alert-3',
        severity: 'critical',
        type: 'wellbeing',
        title: 'Critical Wellbeing Concern',
        description: 'Critical risk indicators detected requiring immediate attention.',
        indicators: [
            'Severe distress language detected',
            'Significant decline in all engagement metrics',
            'Emergency escalation protocol activated'
        ],
        timestamp: new Date(Date.now() - 24 * 60 * 60 * 1000),
        acknowledged: true,
        counselorNotified: true,
        parentNotified: true,
        recommendations: [
            'Immediate counselor intervention scheduled',
            'Parent-counselor meeting recommended',
            'Professional support resources provided'
        ]
    },
    {
        id: 'alert-4',
        severity: 'medium',
        type: 'academic',
        title: 'Academic Performance Concern',
        description: 'Mastery levels below 50% in multiple subjects.',
        indicators: [
            'Mathematics mastery at 45%',
            'Physics mastery at 48%',
            'Assignment completion rate at 60%'
        ],
        timestamp: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000),
        acknowledged: true,
        counselorNotified: false,
        recommendations: [
            'Review study habits and techniques',
            'Consider additional tutoring support',
            'Set up regular progress check-ins'
        ]
    }
];

const mockConsentSettings = [
    {
        id: 'progress-sharing',
        category: 'Progress Monitoring',
        title: 'Progress Updates',
        description: 'Receive notifications about academic progress, mastery milestones, and grade updates',
        enabled: true,
        icon: 'graph-up',
        tooltip: 'You will receive real-time updates when your child achieves mastery milestones or receives grades'
    },
    {
        id: 'risk-alerts',
        category: 'Risk Monitoring',
        title: 'Risk Alerts',
        description: 'Receive alerts when dropout risk score exceeds threshold (70%)',
        enabled: true,
        icon: 'exclamation-triangle',
        tooltip: 'Early warning system helps identify when your child may need additional support'
    },
    {
        id: 'wellbeing-escalation',
        category: 'Wellbeing Support',
        title: 'Wellbeing Escalations',
        description: 'Receive notifications when MindShield detects elevated stress or wellbeing concerns',
        enabled: true,
        icon: 'heart-pulse',
        tooltip: 'Student consent is required for non-emergency escalations. Emergency situations bypass consent.'
    },
    {
        id: 'milestone-notifications',
        category: 'Achievements',
        title: 'Milestone Notifications',
        description: 'Celebrate achievements and milestones with real-time notifications',
        enabled: true,
        icon: 'trophy',
        tooltip: 'Get notified when your child reaches 80%+ mastery, maintains study streaks, or earns achievements'
    },
    {
        id: 'assignment-submissions',
        category: 'Academic Activity',
        title: 'Assignment Submissions',
        description: 'Receive notifications when assignments are submitted and graded',
        enabled: false,
        icon: 'file-earmark-check',
        tooltip: 'Track assignment completion and feedback in real-time'
    },
    {
        id: 'integrity-alerts',
        category: 'Academic Integrity',
        title: 'Integrity Alerts',
        description: 'Receive notifications about originality concerns or citation issues',
        enabled: true,
        icon: 'shield-check',
        tooltip: 'Be informed if academic integrity concerns are flagged by the system'
    },
    {
        id: 'safe-rooms-activity',
        category: 'Collaboration',
        title: 'Safe Rooms Activity',
        description: 'Receive summaries of peer collaboration activity',
        enabled: false,
        icon: 'chat-dots',
        tooltip: 'Weekly summaries of Safe Rooms participation and moderation flags'
    },
    {
        id: 'data-sharing',
        category: 'Data Privacy',
        title: 'Progress Data Sharing',
        description: 'Allow sharing of progress data with teachers and counselors for intervention support',
        enabled: true,
        icon: 'share',
        tooltip: 'Enables educators to provide targeted support based on comprehensive progress data'
    }
];

const mockEmergencySettings = {
    emergencyEscalation: true,
    emergencyContacts: [
        { name: 'Primary: Parent', phone: '(555) 123-4567', email: 'parent@example.com' },
        { name: 'Secondary: Guardian', phone: '(555) 987-6543', email: 'guardian@example.com' }
    ],
    escalationThreshold: 'critical',
    bypassConsent: true
};

const mockConsentHistory = [
    {
        id: 'history-1',
        action: 'enabled',
        setting: 'Risk Alerts',
        timestamp: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
        changedBy: 'Parent',
        previousValue: false,
        newValue: true
    },
    {
        id: 'history-2',
        action: 'disabled',
        setting: 'Safe Rooms Activity',
        timestamp: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000),
        changedBy: 'Parent',
        previousValue: true,
        newValue: false
    },
    {
        id: 'history-3',
        action: 'enabled',
        setting: 'Wellbeing Escalations',
        timestamp: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000),
        changedBy: 'Parent',
        previousValue: false,
        newValue: true
    },
    {
        id: 'history-4',
        action: 'updated',
        setting: 'Emergency Escalation Threshold',
        timestamp: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000),
        changedBy: 'Parent',
        previousValue: 'high',
        newValue: 'critical'
    }
];

// State
let currentChild = null;
let currentFilter = 'all';

// Initialize
document.addEventListener('DOMContentLoaded', function() {
    initializePage();
    setupEventListeners();
    loadChildren();
});

function initializePage() {
    // Initialize sidebar toggle for mobile
    const sidebarToggle = document.getElementById('parentSidebarToggle');
    const sidebar = document.getElementById('parentSidebar');
    
    if (sidebarToggle && sidebar) {
        sidebarToggle.addEventListener('click', function() {
            sidebar.classList.toggle('show');
        });
    }
}

function setupEventListeners() {
    // Risk alert filter buttons
    document.querySelectorAll('[data-filter]').forEach(btn => {
        btn.addEventListener('click', function() {
            document.querySelectorAll('[data-filter]').forEach(b => b.classList.remove('active'));
            this.classList.add('active');
            currentFilter = this.dataset.filter;
            loadRiskAlerts();
        });
    });

    // Export consent history button
    document.getElementById('exportConsentHistoryBtn')?.addEventListener('click', exportConsentHistory);

    // Acknowledge alert button
    document.getElementById('acknowledgeAlertBtn')?.addEventListener('click', acknowledgeAlert);
}

function loadChildren() {
    const childDropdown = document.getElementById('childDropdown');
    if (!childDropdown) return;

    childDropdown.innerHTML = mockChildren.map(child => `
        <li>
            <a class="dropdown-item-glass" href="#" data-child-id="${child.id}">
                <div class="d-flex align-items-center">
                    <img src="https://ui-avatars.com/api/?name=${child.avatar}&background=random" 
                         class="rounded-circle me-2" 
                         width="24" 
                         height="24" 
                         alt="${child.name}">
                    <div>
                        <div>${child.name}</div>
                        <small class="text-muted">${child.grade}</small>
                    </div>
                </div>
            </a>
        </li>
    `).join('');

    // Add click handlers
    childDropdown.querySelectorAll('a').forEach(link => {
        link.addEventListener('click', function(e) {
            e.preventDefault();
            const childId = this.dataset.childId;
            selectChild(childId);
        });
    });

    // Select first child by default
    if (mockChildren.length > 0) {
        selectChild(mockChildren[0].id);
    }
}

function selectChild(childId) {
    currentChild = mockChildren.find(c => c.id === childId);
    if (!currentChild) return;

    // Update UI
    document.getElementById('selectedChildName').textContent = currentChild.name;
    
    // Load child data
    loadRiskAlerts();
    loadConsentSettings();
    loadEmergencySettings();
    loadConsentHistory();
}

function loadRiskAlerts() {
    const riskAlertsList = document.getElementById('riskAlertsList');
    if (!riskAlertsList) return;

    // Filter alerts
    let filteredAlerts = mockRiskAlerts;
    if (currentFilter !== 'all') {
        filteredAlerts = mockRiskAlerts.filter(alert => alert.severity === currentFilter);
    }

    if (filteredAlerts.length === 0) {
        riskAlertsList.innerHTML = `
            <div class="text-center py-5">
                <i class="bi bi-shield-check text-success" style="font-size: 3rem;"></i>
                <p class="text-muted mt-3">No ${currentFilter === 'all' ? '' : currentFilter} risk alerts</p>
            </div>
        `;
        return;
    }

    riskAlertsList.innerHTML = filteredAlerts.map(alert => `
        <div class="risk-alert-card ${alert.severity} ${alert.acknowledged ? 'acknowledged' : ''}" data-alert-id="${alert.id}">
            <div class="risk-alert-header">
                <div class="risk-alert-severity">
                    <i class="bi bi-${getSeverityIcon(alert.severity)}"></i>
                    <span class="severity-badge ${alert.severity}">${alert.severity.toUpperCase()}</span>
                </div>
                <div class="risk-alert-type">
                    <span class="type-badge ${alert.type}">
                        <i class="bi bi-${getTypeIcon(alert.type)} me-1"></i>${alert.type}
                    </span>
                </div>
            </div>
            <div class="risk-alert-content">
                <h6 class="risk-alert-title">${alert.title}</h6>
                <p class="risk-alert-description">${alert.description}</p>
                <div class="risk-alert-indicators">
                    <div class="indicators-label">Key Indicators:</div>
                    <ul class="indicators-list">
                        ${alert.indicators.map(indicator => `<li>${indicator}</li>`).join('')}
                    </ul>
                </div>
            </div>
            <div class="risk-alert-footer">
                <div class="risk-alert-meta">
                    <span class="alert-time">
                        <i class="bi bi-clock me-1"></i>${formatTimeAgo(alert.timestamp)}
                    </span>
                    ${alert.counselorNotified ? '<span class="alert-status"><i class="bi bi-check-circle me-1"></i>Counselor Notified</span>' : ''}
                    ${alert.parentNotified ? '<span class="alert-status"><i class="bi bi-check-circle me-1"></i>Parent Notified</span>' : ''}
                </div>
                <div class="risk-alert-actions">
                    ${!alert.acknowledged ? `<button class="btn btn-sm btn-primary" onclick="acknowledgeAlertFromCard('${alert.id}')">Acknowledge</button>` : '<span class="text-success"><i class="bi bi-check-circle-fill me-1"></i>Acknowledged</span>'}
                    <button class="btn btn-sm btn-glass" onclick="viewAlertDetails('${alert.id}')">View Details</button>
                </div>
            </div>
        </div>
    `).join('');
}

function loadConsentSettings() {
    const consentSettingsPanel = document.getElementById('consentSettingsPanel');
    if (!consentSettingsPanel) return;

    // Group settings by category
    const categories = {};
    mockConsentSettings.forEach(setting => {
        if (!categories[setting.category]) {
            categories[setting.category] = [];
        }
        categories[setting.category].push(setting);
    });

    consentSettingsPanel.innerHTML = Object.entries(categories).map(([category, settings]) => `
        <div class="consent-category mb-4">
            <h6 class="consent-category-title">${category}</h6>
            <div class="consent-settings-list">
                ${settings.map(setting => `
                    <div class="consent-setting-item">
                        <div class="consent-setting-icon">
                            <i class="bi bi-${setting.icon}"></i>
                        </div>
                        <div class="consent-setting-content">
                            <div class="consent-setting-header">
                                <div class="consent-setting-title">
                                    ${setting.title}
                                    <button class="btn btn-link p-0 ms-1" data-bs-toggle="tooltip" title="${setting.tooltip}">
                                        <i class="bi bi-info-circle text-muted"></i>
                                    </button>
                                </div>
                                <div class="form-check form-switch">
                                    <input class="form-check-input" type="checkbox" id="${setting.id}" 
                                           ${setting.enabled ? 'checked' : ''} 
                                           onchange="toggleConsentSetting('${setting.id}', this.checked)">
                                </div>
                            </div>
                            <p class="consent-setting-description">${setting.description}</p>
                        </div>
                    </div>
                `).join('')}
            </div>
        </div>
    `).join('');

    // Initialize tooltips
    const tooltipTriggerList = document.querySelectorAll('[data-bs-toggle="tooltip"]');
    [...tooltipTriggerList].map(tooltipTriggerEl => new bootstrap.Tooltip(tooltipTriggerEl));
}

function loadEmergencySettings() {
    const emergencySettingsPanel = document.getElementById('emergencySettingsPanel');
    if (!emergencySettingsPanel) return;

    emergencySettingsPanel.innerHTML = `
        <div class="emergency-settings">
            <div class="emergency-setting-item">
                <div class="d-flex justify-content-between align-items-start mb-3">
                    <div>
                        <h6 class="mb-1">Emergency Escalation</h6>
                        <p class="text-muted small mb-0">Bypass consent for critical situations</p>
                    </div>
                    <div class="form-check form-switch">
                        <input class="form-check-input" type="checkbox" id="emergencyEscalation" 
                               ${mockEmergencySettings.emergencyEscalation ? 'checked' : ''}
                               onchange="toggleEmergencySetting('emergencyEscalation', this.checked)">
                    </div>
                </div>
                <div class="alert alert-warning-glass mb-3">
                    <i class="bi bi-exclamation-triangle me-2"></i>
                    <small>When enabled, critical wellbeing concerns will notify you immediately without requiring student consent.</small>
                </div>
            </div>

            <div class="emergency-setting-item">
                <h6 class="mb-3">Emergency Contacts</h6>
                <div class="emergency-contacts-list">
                    ${mockEmergencySettings.emergencyContacts.map((contact, index) => `
                        <div class="emergency-contact-card">
                            <div class="contact-icon">
                                <i class="bi bi-person-circle"></i>
                            </div>
                            <div class="contact-info">
                                <div class="contact-name">${contact.name}</div>
                                <div class="contact-details">
                                    <div><i class="bi bi-telephone me-1"></i>${contact.phone}</div>
                                    <div><i class="bi bi-envelope me-1"></i>${contact.email}</div>
                                </div>
                            </div>
                        </div>
                    `).join('')}
                </div>
                <button class="btn btn-sm btn-glass mt-3 w-100" onclick="editEmergencyContacts()">
                    <i class="bi bi-pencil me-2"></i>Edit Contacts
                </button>
            </div>

            <div class="emergency-setting-item">
                <h6 class="mb-2">Escalation Threshold</h6>
                <p class="text-muted small mb-3">Minimum severity level for emergency notifications</p>
                <select class="form-select form-select-glass" id="escalationThreshold" 
                        onchange="updateEscalationThreshold(this.value)">
                    <option value="medium" ${mockEmergencySettings.escalationThreshold === 'medium' ? 'selected' : ''}>Medium & Above</option>
                    <option value="high" ${mockEmergencySettings.escalationThreshold === 'high' ? 'selected' : ''}>High & Above</option>
                    <option value="critical" ${mockEmergencySettings.escalationThreshold === 'critical' ? 'selected' : ''}>Critical Only</option>
                </select>
            </div>
        </div>
    `;
}

function loadConsentHistory() {
    const consentHistoryLog = document.getElementById('consentHistoryLog');
    if (!consentHistoryLog) return;

    if (mockConsentHistory.length === 0) {
        consentHistoryLog.innerHTML = '<p class="text-muted text-center py-3">No consent history</p>';
        return;
    }

    consentHistoryLog.innerHTML = `
        <div class="consent-history-timeline">
            ${mockConsentHistory.map(entry => `
                <div class="consent-history-item">
                    <div class="history-marker ${entry.action}">
                        <i class="bi bi-${getHistoryIcon(entry.action)}"></i>
                    </div>
                    <div class="history-content">
                        <div class="history-header">
                            <div class="history-action">
                                <span class="action-badge ${entry.action}">${entry.action}</span>
                                <span class="history-setting">${entry.setting}</span>
                            </div>
                            <div class="history-time">${formatDate(entry.timestamp)}</div>
                        </div>
                        <div class="history-details">
                            <span class="history-change">
                                ${entry.previousValue !== undefined ? `Changed from <strong>${entry.previousValue}</strong> to <strong>${entry.newValue}</strong>` : ''}
                            </span>
                            <span class="history-user">by ${entry.changedBy}</span>
                        </div>
                    </div>
                </div>
            `).join('')}
        </div>
    `;
}

// Event Handlers
function toggleConsentSetting(settingId, enabled) {
    const setting = mockConsentSettings.find(s => s.id === settingId);
    if (!setting) return;

    setting.enabled = enabled;
    
    // Add to history
    mockConsentHistory.unshift({
        id: `history-${Date.now()}`,
        action: enabled ? 'enabled' : 'disabled',
        setting: setting.title,
        timestamp: new Date(),
        changedBy: 'Parent',
        previousValue: !enabled,
        newValue: enabled
    });

    loadConsentHistory();
    showNotification(`${setting.title} ${enabled ? 'enabled' : 'disabled'}`, 'success');
}

function toggleEmergencySetting(settingId, enabled) {
    mockEmergencySettings[settingId] = enabled;
    
    // Add to history
    mockConsentHistory.unshift({
        id: `history-${Date.now()}`,
        action: 'updated',
        setting: 'Emergency Escalation',
        timestamp: new Date(),
        changedBy: 'Parent',
        previousValue: !enabled,
        newValue: enabled
    });

    loadConsentHistory();
    showNotification(`Emergency escalation ${enabled ? 'enabled' : 'disabled'}`, 'success');
}

function updateEscalationThreshold(threshold) {
    const previousThreshold = mockEmergencySettings.escalationThreshold;
    mockEmergencySettings.escalationThreshold = threshold;
    
    // Add to history
    mockConsentHistory.unshift({
        id: `history-${Date.now()}`,
        action: 'updated',
        setting: 'Escalation Threshold',
        timestamp: new Date(),
        changedBy: 'Parent',
        previousValue: previousThreshold,
        newValue: threshold
    });

    loadConsentHistory();
    showNotification(`Escalation threshold updated to ${threshold}`, 'success');
}

function viewAlertDetails(alertId) {
    const alert = mockRiskAlerts.find(a => a.id === alertId);
    if (!alert) return;

    const modal = new bootstrap.Modal(document.getElementById('riskAlertDetailModal'));
    const modalBody = document.getElementById('riskAlertDetailBody');
    const modalTitle = document.getElementById('riskAlertDetailTitle');

    modalTitle.textContent = alert.title;
    modalBody.innerHTML = `
        <div class="alert-detail-content">
            <div class="alert-detail-severity mb-4">
                <span class="severity-badge ${alert.severity} large">
                    <i class="bi bi-${getSeverityIcon(alert.severity)} me-2"></i>${alert.severity.toUpperCase()}
                </span>
                <span class="type-badge ${alert.type} large ms-2">
                    <i class="bi bi-${getTypeIcon(alert.type)} me-1"></i>${alert.type}
                </span>
            </div>

            <div class="alert-detail-section mb-4">
                <h6 class="section-title">Description</h6>
                <p>${alert.description}</p>
            </div>

            <div class="alert-detail-section mb-4">
                <h6 class="section-title">Key Indicators</h6>
                <ul class="indicators-list">
                    ${alert.indicators.map(indicator => `<li>${indicator}</li>`).join('')}
                </ul>
            </div>

            <div class="alert-detail-section mb-4">
                <h6 class="section-title">Recommended Actions</h6>
                <ul class="recommendations-list">
                    ${alert.recommendations.map(rec => `<li>${rec}</li>`).join('')}
                </ul>
            </div>

            <div class="alert-detail-section">
                <h6 class="section-title">Alert Information</h6>
                <div class="alert-info-grid">
                    <div class="info-item">
                        <span class="info-label">Timestamp:</span>
                        <span class="info-value">${formatDate(alert.timestamp)}</span>
                    </div>
                    <div class="info-item">
                        <span class="info-label">Counselor Notified:</span>
                        <span class="info-value">${alert.counselorNotified ? 'Yes' : 'No'}</span>
                    </div>
                    <div class="info-item">
                        <span class="info-label">Parent Notified:</span>
                        <span class="info-value">${alert.parentNotified ? 'Yes' : 'No'}</span>
                    </div>
                    <div class="info-item">
                        <span class="info-label">Status:</span>
                        <span class="info-value">${alert.acknowledged ? 'Acknowledged' : 'Pending'}</span>
                    </div>
                </div>
            </div>
        </div>
    `;

    // Store current alert ID for acknowledge button
    document.getElementById('acknowledgeAlertBtn').dataset.alertId = alertId;
    
    modal.show();
}

function acknowledgeAlert() {
    const alertId = document.getElementById('acknowledgeAlertBtn').dataset.alertId;
    acknowledgeAlertFromCard(alertId);
    bootstrap.Modal.getInstance(document.getElementById('riskAlertDetailModal')).hide();
}

function acknowledgeAlertFromCard(alertId) {
    const alert = mockRiskAlerts.find(a => a.id === alertId);
    if (!alert) return;

    alert.acknowledged = true;
    loadRiskAlerts();
    showNotification('Risk alert acknowledged', 'success');
}

function editEmergencyContacts() {
    showNotification('Emergency contacts editor coming soon', 'info');
}

function exportConsentHistory() {
    // Create CSV content
    const headers = ['Timestamp', 'Action', 'Setting', 'Previous Value', 'New Value', 'Changed By'];
    const rows = mockConsentHistory.map(entry => [
        entry.timestamp.toISOString(),
        entry.action,
        entry.setting,
        entry.previousValue,
        entry.newValue,
        entry.changedBy
    ]);

    const csvContent = [
        headers.join(','),
        ...rows.map(row => row.join(','))
    ].join('\n');

    // Create download link
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `consent-history-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);

    showNotification('Consent history exported', 'success');
}

// Utility Functions
function getSeverityIcon(severity) {
    const icons = {
        'critical': 'exclamation-octagon-fill',
        'high': 'exclamation-triangle-fill',
        'medium': 'exclamation-circle-fill',
        'low': 'info-circle-fill'
    };
    return icons[severity] || 'info-circle';
}

function getTypeIcon(type) {
    const icons = {
        'dropout': 'graph-down',
        'wellbeing': 'heart-pulse',
        'academic': 'book',
        'integrity': 'shield-check'
    };
    return icons[type] || 'flag';
}

function getHistoryIcon(action) {
    const icons = {
        'enabled': 'toggle-on',
        'disabled': 'toggle-off',
        'updated': 'pencil'
    };
    return icons[action] || 'circle';
}

function formatTimeAgo(date) {
    const seconds = Math.floor((new Date() - date) / 1000);
    
    if (seconds < 60) return 'Just now';
    if (seconds < 3600) return `${Math.floor(seconds / 60)} mins ago`;
    if (seconds < 86400) return `${Math.floor(seconds / 3600)} hours ago`;
    if (seconds < 604800) return `${Math.floor(seconds / 86400)} days ago`;
    
    return date.toLocaleDateString();
}

function formatDate(date) {
    return date.toLocaleString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
}

function showNotification(message, type = 'info') {
    if (typeof window.showToast === 'function') {
        window.showToast(message, type);
    } else {
        console.log(`[${type}] ${message}`);
    }
}
