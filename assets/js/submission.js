/**
 * PREE AI - Assignment Submission Module
 */

(function() {
    'use strict';

    // State
    let currentSubmissionType = 'essay';
    let uploadedFiles = [];
    let assignmentData = null;

    // Initialize when DOM is ready
    document.addEventListener('DOMContentLoaded', init);

    function init() {
        loadAssignmentData();
        setupSubmissionTypeSelector();
        setupEssayEditor();
        setupCodeEditor();
        setupFileUpload();
        setupSubmitButton();
        setupSidebarToggle();
        renderRubric();
    }

    /**
     * Load assignment data (mock)
     */
    function loadAssignmentData() {
        assignmentData = MockAPI.generateAssignment();
        
        document.getElementById('assignmentTitle').textContent = assignmentData.title;
        document.getElementById('assignmentDescription').textContent = assignmentData.description;
        document.getElementById('assignmentDueDate').textContent = Utils.formatDate(assignmentData.dueDate);
        document.getElementById('assignmentTimeLeft').textContent = calculateTimeLeft(assignmentData.dueDate);
        document.getElementById('assignmentPoints').textContent = assignmentData.points + ' pts';
        document.getElementById('integrityModeStatus').textContent = assignmentData.integrityMode ? 'Active' : 'Inactive';
        
        // Update integrity badge color
        const badge = document.getElementById('integrityModeBadge');
        if (!assignmentData.integrityMode) {
            badge.style.background = 'rgba(148, 163, 184, 0.2)';
            badge.style.borderColor = 'rgba(148, 163, 184, 0.3)';
            badge.style.color = 'var(--text-secondary)';
        }
    }

    /**
     * Calculate time left until due date
     */
    function calculateTimeLeft(dueDate) {
        const now = new Date();
        const due = new Date(dueDate);
        const diff = due - now;
        
        if (diff < 0) return 'Overdue';
        
        const days = Math.floor(diff / (1000 * 60 * 60 * 24));
        const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
        
        if (days > 0) return `${days} day${days > 1 ? 's' : ''} ${hours}h`;
        return `${hours} hour${hours > 1 ? 's' : ''}`;
    }

    /**
     * Setup submission type selector
     */
    function setupSubmissionTypeSelector() {
        const buttons = document.querySelectorAll('.submission-type-btn');
        
        buttons.forEach(btn => {
            btn.addEventListener('click', function() {
                // Remove active class from all buttons
                buttons.forEach(b => b.classList.remove('active'));
                
                // Add active class to clicked button
                this.classList.add('active');
                
                // Get submission type
                const type = this.dataset.type;
                currentSubmissionType = type;
                
                // Hide all submission content
                document.querySelectorAll('.submission-content').forEach(content => {
                    content.style.display = 'none';
                });
                
                // Show selected submission content
                if (type === 'essay') {
                    document.getElementById('essaySubmission').style.display = 'block';
                } else if (type === 'code') {
                    document.getElementById('codeSubmission').style.display = 'block';
                } else {
                    document.getElementById('fileSubmission').style.display = 'block';
                    document.getElementById('fileSubmissionTitle').textContent = 
                        type === 'presentation' ? 'Presentation Submission' : 'Lab Report Submission';
                }
            });
        });
    }

    /**
     * Setup essay editor
     */
    function setupEssayEditor() {
        const editor = document.getElementById('essayEditor');
        const wordCountEl = document.getElementById('wordCount');
        const charCountEl = document.getElementById('charCount');
        
        // Setup toolbar buttons
        document.querySelectorAll('.editor-btn').forEach(btn => {
            btn.addEventListener('click', function(e) {
                e.preventDefault();
                const command = this.dataset.command;
                document.execCommand(command, false, null);
                editor.focus();
            });
        });
        
        // Update word and character count
        editor.addEventListener('input', function() {
            const text = this.textContent.trim();
            const words = text ? text.split(/\s+/).length : 0;
            const chars = text.length;
            
            wordCountEl.textContent = words;
            charCountEl.textContent = chars;
        });
        
        // Prevent default paste behavior and paste as plain text
        editor.addEventListener('paste', function(e) {
            e.preventDefault();
            const text = e.clipboardData.getData('text/plain');
            document.execCommand('insertText', false, text);
        });
    }

    /**
     * Setup code editor
     */
    function setupCodeEditor() {
        const codeEditor = document.getElementById('codeEditor');
        const lineCountEl = document.getElementById('lineCount');
        const languageSelector = document.getElementById('codeLanguage');
        
        // Update line count
        codeEditor.addEventListener('input', function() {
            const lines = this.value.split('\n').length;
            lineCountEl.textContent = lines;
        });
        
        // Handle tab key for indentation
        codeEditor.addEventListener('keydown', function(e) {
            if (e.key === 'Tab') {
                e.preventDefault();
                const start = this.selectionStart;
                const end = this.selectionEnd;
                const value = this.value;
                
                this.value = value.substring(0, start) + '    ' + value.substring(end);
                this.selectionStart = this.selectionEnd = start + 4;
            }
        });
        
        // Apply syntax highlighting class based on language
        languageSelector.addEventListener('change', function() {
            codeEditor.className = 'code-editor language-' + this.value;
        });
    }

    /**
     * Setup file upload
     */
    function setupFileUpload() {
        const uploadArea = document.getElementById('fileUploadArea');
        const fileInput = document.getElementById('fileInput');
        const browseBtn = document.getElementById('browseFileBtn');
        
        // Browse button click
        browseBtn.addEventListener('click', () => fileInput.click());
        
        // File input change
        fileInput.addEventListener('change', function() {
            if (this.files.length > 0) {
                handleFiles(Array.from(this.files));
            }
        });
        
        // Drag and drop
        uploadArea.addEventListener('dragover', function(e) {
            e.preventDefault();
            this.classList.add('drag-over');
        });
        
        uploadArea.addEventListener('dragleave', function() {
            this.classList.remove('drag-over');
        });
        
        uploadArea.addEventListener('drop', function(e) {
            e.preventDefault();
            this.classList.remove('drag-over');
            
            const files = Array.from(e.dataTransfer.files);
            handleFiles(files);
        });
    }

    /**
     * Handle uploaded files
     */
    function handleFiles(files) {
        const maxSize = 50 * 1024 * 1024; // 50MB
        const allowedTypes = [
            'application/pdf',
            'application/vnd.ms-powerpoint',
            'application/vnd.openxmlformats-officedocument.presentationml.presentation',
            'application/msword',
            'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
            'application/vnd.ms-excel',
            'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
        ];
        
        files.forEach(file => {
            // Validate file size
            if (file.size > maxSize) {
                Notifications.error(`File "${file.name}" is too large. Maximum size is 50MB.`);
                return;
            }
            
            // Validate file type
            if (!allowedTypes.includes(file.type)) {
                Notifications.error(`File "${file.name}" has an unsupported format.`);
                return;
            }
            
            // Add to uploaded files
            uploadedFiles.push({
                id: Date.now() + Math.random(),
                file: file,
                name: file.name,
                size: file.size,
                type: file.type
            });
        });
        
        renderUploadedFiles();
    }

    /**
     * Render uploaded files
     */
    function renderUploadedFiles() {
        const container = document.getElementById('uploadedFiles');
        
        if (uploadedFiles.length === 0) {
            container.innerHTML = '';
            return;
        }
        
        container.innerHTML = uploadedFiles.map(file => {
            const icon = getFileIcon(file.type);
            const size = formatFileSize(file.size);
            
            return `
                <div class="uploaded-file-item" data-file-id="${file.id}">
                    <div class="file-info">
                        <div class="file-icon">
                            <i class="bi ${icon}"></i>
                        </div>
                        <div class="file-details">
                            <div class="file-name">${file.name}</div>
                            <div class="file-size">${size}</div>
                        </div>
                    </div>
                    <button class="file-remove-btn" onclick="removeFile(${file.id})">
                        <i class="bi bi-x-lg"></i>
                    </button>
                </div>
            `;
        }).join('');
    }

    /**
     * Remove uploaded file
     */
    window.removeFile = function(fileId) {
        uploadedFiles = uploadedFiles.filter(f => f.id !== fileId);
        renderUploadedFiles();
        Notifications.info('File removed');
    };

    /**
     * Get file icon based on type
     */
    function getFileIcon(type) {
        if (type.includes('pdf')) return 'bi-file-pdf';
        if (type.includes('presentation') || type.includes('powerpoint')) return 'bi-file-slides';
        if (type.includes('word') || type.includes('document')) return 'bi-file-word';
        if (type.includes('excel') || type.includes('spreadsheet')) return 'bi-file-excel';
        return 'bi-file-earmark';
    }

    /**
     * Format file size
     */
    function formatFileSize(bytes) {
        if (bytes === 0) return '0 Bytes';
        const k = 1024;
        const sizes = ['Bytes', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
    }

    /**
     * Setup submit button
     */
    function setupSubmitButton() {
        const submitBtn = document.getElementById('submitBtn');
        const saveDraftBtn = document.getElementById('saveDraftBtn');
        const confirmCheckbox = document.getElementById('confirmCheckbox');
        const confirmSubmitBtn = document.getElementById('confirmSubmitBtn');
        
        // Submit button click
        submitBtn.addEventListener('click', function() {
            if (!validateSubmission()) {
                return;
            }
            
            // Show confirmation modal
            showSubmissionModal();
        });
        
        // Save draft button click
        saveDraftBtn.addEventListener('click', function() {
            saveDraft();
        });
        
        // Confirmation checkbox
        confirmCheckbox.addEventListener('change', function() {
            confirmSubmitBtn.disabled = !this.checked;
        });
        
        // Confirm submit button
        confirmSubmitBtn.addEventListener('click', function() {
            submitAssignment();
        });
    }

    /**
     * Validate submission
     */
    function validateSubmission() {
        if (currentSubmissionType === 'essay') {
            const content = document.getElementById('essayEditor').textContent.trim();
            if (!content) {
                Notifications.error('Please write your essay before submitting.');
                return false;
            }
            if (content.split(/\s+/).length < 50) {
                Notifications.warning('Your essay seems short. Are you sure you want to submit?');
            }
        } else if (currentSubmissionType === 'code') {
            const code = document.getElementById('codeEditor').value.trim();
            if (!code) {
                Notifications.error('Please write your code before submitting.');
                return false;
            }
        } else {
            if (uploadedFiles.length === 0) {
                Notifications.error('Please upload a file before submitting.');
                return false;
            }
        }
        
        return true;
    }

    /**
     * Show submission confirmation modal
     */
    function showSubmissionModal() {
        document.getElementById('confirmAssignmentTitle').textContent = assignmentData.title;
        document.getElementById('confirmSubmissionType').textContent = 
            currentSubmissionType.charAt(0).toUpperCase() + currentSubmissionType.slice(1);
        
        let contentSize = '';
        if (currentSubmissionType === 'essay') {
            const words = document.getElementById('wordCount').textContent;
            contentSize = words + ' words';
        } else if (currentSubmissionType === 'code') {
            const lines = document.getElementById('lineCount').textContent;
            contentSize = lines + ' lines';
        } else {
            contentSize = uploadedFiles.length + ' file(s)';
        }
        document.getElementById('confirmContentSize').textContent = contentSize;
        
        document.getElementById('confirmIntegrityMode').textContent = 
            assignmentData.integrityMode ? 'Active' : 'Inactive';
        
        // Reset checkbox
        document.getElementById('confirmCheckbox').checked = false;
        document.getElementById('confirmSubmitBtn').disabled = true;
        
        // Show modal
        const modal = new bootstrap.Modal(document.getElementById('submissionModal'));
        modal.show();
    }

    /**
     * Submit assignment
     */
    function submitAssignment() {
        // Get submission content
        let content = '';
        if (currentSubmissionType === 'essay') {
            content = document.getElementById('essayEditor').innerHTML;
        } else if (currentSubmissionType === 'code') {
            content = document.getElementById('codeEditor').value;
        }
        
        // Create submission object
        const submission = {
            assignmentId: assignmentData.id,
            submissionType: currentSubmissionType,
            content: content,
            files: uploadedFiles.map(f => ({
                name: f.name,
                size: f.size,
                type: f.type
            })),
            submittedAt: new Date().toISOString(),
            integrityMode: assignmentData.integrityMode
        };
        
        // Simulate API call
        console.log('Submitting assignment:', submission);
        
        // Close modal
        bootstrap.Modal.getInstance(document.getElementById('submissionModal')).hide();
        
        // Show success notification
        Notifications.success('Assignment submitted successfully! You will receive feedback soon.');
        
        // Redirect to dashboard after 2 seconds
        setTimeout(() => {
            Navigation.navigateTo('student-dashboard');
        }, 2000);
    }

    /**
     * Save draft
     */
    function saveDraft() {
        let content = '';
        if (currentSubmissionType === 'essay') {
            content = document.getElementById('essayEditor').innerHTML;
        } else if (currentSubmissionType === 'code') {
            content = document.getElementById('codeEditor').value;
        }
        
        const draft = {
            assignmentId: assignmentData.id,
            submissionType: currentSubmissionType,
            content: content,
            files: uploadedFiles,
            savedAt: new Date().toISOString()
        };
        
        // Save to localStorage
        localStorage.setItem('assignment_draft_' + assignmentData.id, JSON.stringify(draft));
        
        Notifications.success('Draft saved successfully!');
    }

    /**
     * Render rubric
     */
    function renderRubric() {
        const container = document.getElementById('rubricDisplay');
        const rubric = assignmentData.rubric;
        
        container.innerHTML = rubric.map(criterion => `
            <div class="rubric-criterion">
                <div class="rubric-criterion-header">
                    <div class="rubric-criterion-name">${criterion.name}</div>
                    <div class="rubric-criterion-points">${criterion.points} pts</div>
                </div>
                <div class="rubric-criterion-description">${criterion.description}</div>
            </div>
        `).join('');
    }

    /**
     * Setup sidebar toggle for mobile
     */
    function setupSidebarToggle() {
        const sidebarToggle = document.getElementById('sidebarToggle');
        const sidebar = document.getElementById('dashboardSidebar');
        
        if (sidebarToggle) {
            sidebarToggle.addEventListener('click', () => {
                sidebar.classList.toggle('mobile-open');
            });
        }
    }

})();
