/**
 * PREE AI - Scholarship Guidance Interface
 * Handles essay feedback, application tips, and document uploads
 */

(function() {
    // State management
    let uploadedDocuments = [];
    let currentScholarship = null;
    let applicationProgress = [];

    // Initialize on page load
    initializeGuidancePage();

    /**
     * Initialize scholarship guidance page
     */
    function initializeGuidancePage() {
        // Load mock data
        loadMockData();

        // Render components
        renderApplicationProgress();
        renderApplicationTips();
        renderDocumentUploadArea();
        renderEssayFeedback();

        // Setup event listeners
        setupEventListeners();
        setupSidebarToggle();
    }

    /**
     * Load mock data
     */
    function loadMockData() {
        // Mock scholarship data
        currentScholarship = {
            id: 'sch-001',
            name: 'STEM Excellence Scholarship',
            organization: 'National Science Foundation',
            deadline: '2026-04-15',
            amount: 5000
        };

        // Mock application progress
        applicationProgress = [
            {
                id: 'step-1',
                title: 'Personal Information',
                subtitle: 'Complete your profile',
                status: 'completed',
                icon: 'bi-person-check'
            },
            {
                id: 'step-2',
                title: 'Academic Records',
                subtitle: 'Upload transcripts',
                status: 'completed',
                icon: 'bi-file-earmark-text'
            },
            {
                id: 'step-3',
                title: 'Essay Submission',
                subtitle: 'Write and submit essay',
                status: 'in-progress',
                icon: 'bi-pencil-square'
            },
            {
                id: 'step-4',
                title: 'Letters of Recommendation',
                subtitle: '2 of 3 submitted',
                status: 'in-progress',
                icon: 'bi-envelope-check'
            },
            {
                id: 'step-5',
                title: 'Final Review',
                subtitle: 'Review and submit',
                status: 'pending',
                icon: 'bi-check-circle'
            }
        ];

        // Mock uploaded documents
        uploadedDocuments = [
            {
                id: 'doc-1',
                name: 'Personal_Statement_Draft.docx',
                type: 'essay',
                size: '45 KB',
                uploadedAt: new Date('2026-02-10'),
                status: 'analyzed'
            },
            {
                id: 'doc-2',
                name: 'Transcript_Fall2025.pdf',
                type: 'transcript',
                size: '1.2 MB',
                uploadedAt: new Date('2026-02-08'),
                status: 'verified'
            }
        ];
    }

    /**
     * Setup event listeners
     */
    function setupEventListeners() {
        // Guidance request modal buttons
        document.querySelectorAll('[data-guidance-type]').forEach(btn => {
            btn.addEventListener('click', () => {
                const guidanceType = btn.dataset.guidanceType;
                handleGuidanceRequest(guidanceType);
            });
        });

        // File upload
        const uploadZone = document.getElementById('uploadZone');
        const fileInput = document.getElementById('fileInput');

        if (uploadZone && fileInput) {
            uploadZone.addEventListener('click', () => fileInput.click());
            uploadZone.addEventListener('dragover', handleDragOver);
            uploadZone.addEventListener('dragleave', handleDragLeave);
            uploadZone.addEventListener('drop', handleDrop);
            fileInput.addEventListener('change', handleFileSelect);
        }
    }

    /**
     * Render application progress
     */
    function renderApplicationProgress() {
        const container = document.getElementById('applicationProgress');
        
        if (!container) return;

        const completedSteps = applicationProgress.filter(step => step.status === 'completed').length;
        const totalSteps = applicationProgress.length;
        const progressPercentage = (completedSteps / totalSteps) * 100;

        let html = `
            <div class="mb-3">
                <div class="d-flex justify-content-between align-items-center mb-2">
                    <span class="text-muted" style="font-size: 0.875rem;">Overall Progress</span>
                    <span class="text-primary" style="font-weight: 600;">${completedSteps}/${totalSteps}</span>
                </div>
                <div class="progress" style="height: 8px; background: rgba(30, 41, 59, 0.5);">
                    <div class="progress-bar" role="progressbar" 
                         style="width: ${progressPercentage}%; background: linear-gradient(90deg, var(--primary-color), var(--primary-light));"
                         aria-valuenow="${progressPercentage}" aria-valuemin="0" aria-valuemax="100">
                    </div>
                </div>
            </div>
            <div class="progress-tracker">
        `;

        applicationProgress.forEach(step => {
            html += `
                <div class="progress-item ${step.status}">
                    <div class="progress-icon ${step.status}">
                        <i class="${step.icon}"></i>
                    </div>
                    <div class="progress-content">
                        <div class="progress-title">${step.title}</div>
                        <div class="progress-subtitle">${step.subtitle}</div>
                    </div>
                </div>
            `;
        });

        html += '</div>';
        container.innerHTML = html;
    }

    /**
     * Render application tips
     */
    function renderApplicationTips() {
        const container = document.getElementById('applicationTips');
        
        if (!container) return;

        const tips = [
            {
                icon: 'bi-lightbulb',
                title: 'Start Early',
                content: 'Begin your application at least 4 weeks before the deadline to allow time for revisions and feedback.'
            },
            {
                icon: 'bi-pencil',
                title: 'Tell Your Story',
                content: 'Make your essay personal and authentic. Share specific experiences that shaped your goals and values.'
            },
            {
                icon: 'bi-check2-square',
                title: 'Follow Instructions',
                content: 'Carefully read all requirements. Ensure your essay meets word count, format, and topic guidelines.'
            },
            {
                icon: 'bi-people',
                title: 'Get Feedback',
                content: 'Have teachers, counselors, or mentors review your materials before submission.'
            },
            {
                icon: 'bi-file-earmark-check',
                title: 'Proofread Carefully',
                content: 'Check for grammar, spelling, and punctuation errors. Read your essay aloud to catch mistakes.'
            },
            {
                icon: 'bi-trophy',
                title: 'Highlight Achievements',
                content: 'Showcase your academic accomplishments, leadership roles, and community involvement.'
            }
        ];

        let html = '';
        tips.forEach(tip => {
            html += `
                <div class="tip-card">
                    <div class="d-flex align-items-start">
                        <span class="tip-icon">
                            <i class="${tip.icon}"></i>
                        </span>
                        <div>
                            <div class="tip-title">${tip.title}</div>
                            <div class="tip-content">${tip.content}</div>
                        </div>
                    </div>
                </div>
            `;
        });

        container.innerHTML = html;
    }

    /**
     * Render document upload area
     */
    function renderDocumentUploadArea() {
        const container = document.getElementById('documentUploadArea');
        
        if (!container) return;

        let html = `
            <div class="upload-zone" id="uploadZone">
                <div class="upload-icon">
                    <i class="bi bi-cloud-upload"></i>
                </div>
                <h6 class="mb-2">Drag & Drop Files Here</h6>
                <p class="text-muted mb-3" style="font-size: 0.875rem;">
                    or click to browse
                </p>
                <p class="text-muted" style="font-size: 0.75rem;">
                    Supported formats: PDF, DOC, DOCX (Max 10MB)
                </p>
                <input type="file" id="fileInput" class="d-none" accept=".pdf,.doc,.docx" multiple>
            </div>
        `;

        if (uploadedDocuments.length > 0) {
            html += '<div class="uploaded-files">';
            html += '<h6 class="mb-3">Uploaded Documents</h6>';
            
            uploadedDocuments.forEach(doc => {
                html += createFileItem(doc);
            });
            
            html += '</div>';
        }

        container.innerHTML = html;

        // Re-attach event listeners after rendering
        const uploadZone = document.getElementById('uploadZone');
        const fileInput = document.getElementById('fileInput');

        if (uploadZone && fileInput) {
            uploadZone.addEventListener('click', () => fileInput.click());
            uploadZone.addEventListener('dragover', handleDragOver);
            uploadZone.addEventListener('dragleave', handleDragLeave);
            uploadZone.addEventListener('drop', handleDrop);
            fileInput.addEventListener('change', handleFileSelect);
        }

        // Attach delete handlers
        document.querySelectorAll('.btn-delete-file').forEach(btn => {
            btn.addEventListener('click', () => {
                const docId = btn.dataset.docId;
                deleteDocument(docId);
            });
        });

        // Attach analyze handlers
        document.querySelectorAll('.btn-analyze-file').forEach(btn => {
            btn.addEventListener('click', () => {
                const docId = btn.dataset.docId;
                analyzeDocument(docId);
            });
        });
    }

    /**
     * Create file item HTML
     */
    function createFileItem(doc) {
        const iconClass = getFileIcon(doc.type);
        const statusBadge = getStatusBadge(doc.status);

        return `
            <div class="file-item">
                <div class="file-info">
                    <div class="file-icon">
                        <i class="${iconClass}"></i>
                    </div>
                    <div class="file-details">
                        <div class="file-name">${doc.name}</div>
                        <div class="file-meta">
                            ${doc.size} • Uploaded ${formatDate(doc.uploadedAt)} • ${statusBadge}
                        </div>
                    </div>
                </div>
                <div class="file-actions">
                    ${doc.status === 'analyzed' ? `
                        <button class="btn btn-sm btn-outline-primary" onclick="window.scrollTo({top: document.getElementById('essayFeedbackViewer').offsetTop - 100, behavior: 'smooth'})">
                            <i class="bi bi-eye"></i>
                        </button>
                    ` : `
                        <button class="btn btn-sm btn-outline-primary btn-analyze-file" data-doc-id="${doc.id}">
                            <i class="bi bi-search"></i>
                        </button>
                    `}
                    <button class="btn btn-sm btn-outline-danger btn-delete-file" data-doc-id="${doc.id}">
                        <i class="bi bi-trash"></i>
                    </button>
                </div>
            </div>
        `;
    }

    /**
     * Get file icon based on type
     */
    function getFileIcon(type) {
        const icons = {
            'essay': 'bi-file-text',
            'transcript': 'bi-file-earmark-pdf',
            'recommendation': 'bi-envelope',
            'resume': 'bi-file-person'
        };
        return icons[type] || 'bi-file-earmark';
    }

    /**
     * Get status badge
     */
    function getStatusBadge(status) {
        const badges = {
            'analyzed': '<span class="badge bg-success">Analyzed</span>',
            'verified': '<span class="badge bg-info">Verified</span>',
            'pending': '<span class="badge bg-warning">Pending</span>',
            'uploaded': '<span class="badge bg-secondary">Uploaded</span>'
        };
        return badges[status] || '';
    }

    /**
     * Render essay feedback
     */
    function renderEssayFeedback() {
        const container = document.getElementById('essayFeedbackViewer');
        
        if (!container) return;

        const analyzedDoc = uploadedDocuments.find(doc => doc.status === 'analyzed');

        if (!analyzedDoc) {
            container.innerHTML = `
                <div class="empty-state">
                    <div class="empty-state-icon">
                        <i class="bi bi-file-text"></i>
                    </div>
                    <h5 class="empty-state-title">No Essay Feedback Yet</h5>
                    <p class="empty-state-text">
                        Upload your essay to receive AI-powered feedback and suggestions
                    </p>
                    <button class="btn btn-primary" onclick="document.getElementById('uploadZone').click()">
                        <i class="bi bi-cloud-upload me-2"></i>Upload Essay
                    </button>
                </div>
            `;
            return;
        }

        // Mock feedback data
        const feedback = {
            overallScore: 85,
            sections: [
                {
                    title: 'Content & Relevance',
                    score: 90,
                    feedback: 'Your essay effectively addresses the prompt and demonstrates a clear understanding of your goals. The personal anecdotes are compelling and relevant.',
                    strengths: [
                        'Strong opening that captures attention',
                        'Clear thesis statement',
                        'Relevant examples from personal experience'
                    ],
                    improvements: [
                        'Consider adding more specific details about your future plans',
                        'Connect your experiences more explicitly to the scholarship\'s mission'
                    ]
                },
                {
                    title: 'Structure & Organization',
                    score: 82,
                    feedback: 'The essay follows a logical structure with clear transitions between paragraphs. However, some sections could be better connected.',
                    strengths: [
                        'Logical flow of ideas',
                        'Effective use of transitions',
                        'Well-defined introduction and conclusion'
                    ],
                    improvements: [
                        'Strengthen the connection between paragraphs 3 and 4',
                        'Consider reorganizing the middle section for better impact'
                    ]
                },
                {
                    title: 'Writing Quality',
                    score: 88,
                    feedback: 'Your writing is clear, concise, and engaging. The language is appropriate for a scholarship application.',
                    strengths: [
                        'Strong vocabulary usage',
                        'Varied sentence structure',
                        'Professional tone maintained throughout'
                    ],
                    improvements: [
                        'Watch for passive voice in paragraph 2',
                        'Consider using more active verbs to strengthen impact'
                    ]
                },
                {
                    title: 'Grammar & Mechanics',
                    score: 80,
                    feedback: 'Generally well-written with minor errors. A final proofread would help catch remaining issues.',
                    strengths: [
                        'Correct punctuation usage',
                        'Proper citation format'
                    ],
                    improvements: [
                        'Fix comma splice in paragraph 3, sentence 2',
                        'Check subject-verb agreement in paragraph 4',
                        'Correct spelling: "recieve" should be "receive"'
                    ]
                }
            ]
        };

        let html = `
            <div class="mb-4">
                <div class="d-flex justify-content-between align-items-center">
                    <h6 class="mb-0">Essay: ${analyzedDoc.name}</h6>
                    <div class="score-badge ${getScoreClass(feedback.overallScore)}">
                        Overall Score: ${feedback.overallScore}/100
                    </div>
                </div>
            </div>
        `;

        feedback.sections.forEach(section => {
            html += `
                <div class="feedback-section">
                    <div class="feedback-header">
                        <div class="feedback-title">${section.title}</div>
                        <div class="score-badge ${getScoreClass(section.score)}">
                            ${section.score}/100
                        </div>
                    </div>
                    <div class="feedback-content">
                        <p class="mb-3">${section.feedback}</p>
                        
                        <div class="mb-3">
                            <h6 style="font-size: 0.875rem; color: #10b981; margin-bottom: 0.5rem;">
                                <i class="bi bi-check-circle me-2"></i>Strengths
                            </h6>
                            <ul class="feedback-list">
                                ${section.strengths.map(s => `<li>${s}</li>`).join('')}
                            </ul>
                        </div>
                        
                        <div>
                            <h6 style="font-size: 0.875rem; color: #f59e0b; margin-bottom: 0.5rem;">
                                <i class="bi bi-exclamation-triangle me-2"></i>Areas for Improvement
                            </h6>
                            <ul class="feedback-list">
                                ${section.improvements.map(i => `<li>${i}</li>`).join('')}
                            </ul>
                        </div>
                    </div>
                </div>
            `;
        });

        html += `
            <div class="d-flex gap-2 mt-4">
                <button class="btn btn-primary" id="requestDetailedFeedback">
                    <i class="bi bi-chat-dots me-2"></i>Request Detailed Feedback
                </button>
                <button class="btn btn-outline-secondary" id="downloadFeedback">
                    <i class="bi bi-download me-2"></i>Download Report
                </button>
            </div>
        `;

        container.innerHTML = html;

        // Attach event listeners
        document.getElementById('requestDetailedFeedback')?.addEventListener('click', () => {
            handleGuidanceRequest('essay');
        });

        document.getElementById('downloadFeedback')?.addEventListener('click', () => {
            showNotification('Downloading feedback report...', 'info');
        });
    }

    /**
     * Get score class
     */
    function getScoreClass(score) {
        if (score >= 85) return 'excellent';
        if (score >= 70) return 'good';
        return 'needs-improvement';
    }

    /**
     * Handle drag over
     */
    function handleDragOver(e) {
        e.preventDefault();
        e.stopPropagation();
        e.currentTarget.classList.add('drag-over');
    }

    /**
     * Handle drag leave
     */
    function handleDragLeave(e) {
        e.preventDefault();
        e.stopPropagation();
        e.currentTarget.classList.remove('drag-over');
    }

    /**
     * Handle drop
     */
    function handleDrop(e) {
        e.preventDefault();
        e.stopPropagation();
        e.currentTarget.classList.remove('drag-over');

        const files = e.dataTransfer.files;
        handleFiles(files);
    }

    /**
     * Handle file select
     */
    function handleFileSelect(e) {
        const files = e.target.files;
        handleFiles(files);
    }

    /**
     * Handle files
     */
    function handleFiles(files) {
        Array.from(files).forEach(file => {
            // Validate file
            if (!validateFile(file)) {
                return;
            }

            // Create document object
            const doc = {
                id: `doc-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
                name: file.name,
                type: detectFileType(file.name),
                size: formatFileSize(file.size),
                uploadedAt: new Date(),
                status: 'uploaded'
            };

            uploadedDocuments.push(doc);
            showNotification(`${file.name} uploaded successfully!`, 'success');
        });

        // Re-render upload area
        renderDocumentUploadArea();
    }

    /**
     * Validate file
     */
    function validateFile(file) {
        const maxSize = 10 * 1024 * 1024; // 10MB
        const allowedTypes = ['.pdf', '.doc', '.docx'];
        const fileExt = '.' + file.name.split('.').pop().toLowerCase();

        if (file.size > maxSize) {
            showNotification('File size exceeds 10MB limit', 'error');
            return false;
        }

        if (!allowedTypes.includes(fileExt)) {
            showNotification('Invalid file type. Please upload PDF, DOC, or DOCX files', 'error');
            return false;
        }

        return true;
    }

    /**
     * Detect file type
     */
    function detectFileType(filename) {
        const lower = filename.toLowerCase();
        if (lower.includes('essay') || lower.includes('statement')) return 'essay';
        if (lower.includes('transcript')) return 'transcript';
        if (lower.includes('recommendation') || lower.includes('letter')) return 'recommendation';
        if (lower.includes('resume') || lower.includes('cv')) return 'resume';
        return 'document';
    }

    /**
     * Format file size
     */
    function formatFileSize(bytes) {
        if (bytes < 1024) return bytes + ' B';
        if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
        return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
    }

    /**
     * Delete document
     */
    function deleteDocument(docId) {
        if (confirm('Are you sure you want to delete this document?')) {
            uploadedDocuments = uploadedDocuments.filter(doc => doc.id !== docId);
            showNotification('Document deleted', 'info');
            renderDocumentUploadArea();
            renderEssayFeedback();
        }
    }

    /**
     * Analyze document
     */
    function analyzeDocument(docId) {
        const doc = uploadedDocuments.find(d => d.id === docId);
        if (!doc) return;

        showNotification('Analyzing document...', 'info');

        // Simulate analysis
        setTimeout(() => {
            doc.status = 'analyzed';
            renderDocumentUploadArea();
            renderEssayFeedback();
            showNotification('Analysis complete! View feedback below.', 'success');
        }, 2000);
    }

    /**
     * Handle guidance request
     */
    function handleGuidanceRequest(guidanceType) {
        const modal = bootstrap.Modal.getInstance(document.getElementById('guidanceRequestModal'));
        if (modal) modal.hide();

        const messages = {
            'essay': 'Connecting you with the Learning Engine for essay guidance...',
            'application': 'Preparing application strategy recommendations...',
            'documents': 'Loading document preparation checklist...',
            'general': 'Opening guidance chat...'
        };

        showNotification(messages[guidanceType] || 'Processing your request...', 'info');

        // In a real application, this would navigate to the Learning Engine or open a chat
        setTimeout(() => {
            showNotification('Guidance session started! Check your messages.', 'success');
        }, 1500);
    }

    /**
     * Format date
     */
    function formatDate(date) {
        const now = new Date();
        const diff = now - date;
        const days = Math.floor(diff / (1000 * 60 * 60 * 24));

        if (days === 0) return 'today';
        if (days === 1) return 'yesterday';
        if (days < 7) return `${days} days ago`;
        
        return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    }

    /**
     * Setup sidebar toggle for mobile
     */
    function setupSidebarToggle() {
        const sidebarToggle = document.getElementById('sidebarToggle');
        const sidebar = document.getElementById('dashboardSidebar');

        if (sidebarToggle && sidebar) {
            sidebarToggle.addEventListener('click', () => {
                sidebar.classList.toggle('show');
            });
        }
    }

    /**
     * Show notification
     */
    function showNotification(message, type = 'info') {
        if (window.showNotification) {
            window.showNotification(message, type);
        } else {
            console.log(`[${type.toUpperCase()}] ${message}`);
        }
    }

})();
