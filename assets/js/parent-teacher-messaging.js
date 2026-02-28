/**
 * Parent-Teacher Messaging Interface
 * Handles message threads, real-time notifications, rich text editing, and file attachments
 */

class ParentTeacherMessaging {
    constructor() {
        this.currentThreadId = null;
        this.threads = [];
        this.messages = [];
        this.attachments = [];
        this.teachers = [];
        this.unreadCount = 0;
        this.searchQuery = '';
        this.filterStatus = 'all';
        this.filterTeacher = 'all';
        
        this.init();
    }

    init() {
        this.loadMockData();
        this.setupEventListeners();
        this.renderThreadList();
        this.startRealTimeNotifications();
    }

    loadMockData() {
        // Mock teachers data
        this.teachers = [
            { id: 'T001', name: 'Dr. Sarah Johnson', subject: 'Mathematics' },
            { id: 'T002', name: 'Prof. Michael Chen', subject: 'Science' },
            { id: 'T003', name: 'Ms. Emily Rodriguez', subject: 'English' },
            { id: 'T004', name: 'Mr. David Kim', subject: 'History' }
        ];

        // Mock message threads
        this.threads = [
            {
                id: 'thread-1',
                teacherId: 'T001',
                teacherName: 'Dr. Sarah Johnson',
                subject: 'Math Assignment Question',
                lastMessage: 'Thank you for reaching out. I\'ll review the assignment...',
                lastMessageTime: new Date(Date.now() - 2 * 60 * 60 * 1000),
                unread: true,
                status: 'active'
            },
            {
                id: 'thread-2',
                teacherId: 'T002',
                teacherName: 'Prof. Michael Chen',
                subject: 'Science Fair Project',
                lastMessage: 'The project looks great! Here are some suggestions...',
                lastMessageTime: new Date(Date.now() - 24 * 60 * 60 * 1000),
                unread: false,
                status: 'active'
            },
            {
                id: 'thread-3',
                teacherId: 'T003',
                teacherName: 'Ms. Emily Rodriguez',
                subject: 'Reading Progress Update',
                lastMessage: 'Your child is making excellent progress in reading...',
                lastMessageTime: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000),
                unread: true,
                status: 'active'
            }
        ];

        // Mock messages for threads
        this.messages = {
            'thread-1': [
                {
                    id: 'msg-1',
                    senderId: 'parent',
                    senderName: 'You',
                    content: 'Hello Dr. Johnson, I have a question about the recent math assignment. My child is struggling with problem #5.',
                    timestamp: new Date(Date.now() - 3 * 60 * 60 * 1000),
                    attachments: []
                },
                {
                    id: 'msg-2',
                    senderId: 'T001',
                    senderName: 'Dr. Sarah Johnson',
                    content: 'Thank you for reaching out. I\'ll review the assignment and provide some additional guidance. Problem #5 involves quadratic equations.',
                    timestamp: new Date(Date.now() - 2 * 60 * 60 * 1000),
                    attachments: []
                }
            ],
            'thread-2': [
                {
                    id: 'msg-3',
                    senderId: 'parent',
                    senderName: 'You',
                    content: 'Hi Prof. Chen, we\'re working on the science fair project. Could you review our proposal?',
                    timestamp: new Date(Date.now() - 25 * 60 * 60 * 1000),
                    attachments: [
                        { name: 'project-proposal.pdf', size: '245 KB', type: 'pdf' }
                    ]
                },
                {
                    id: 'msg-4',
                    senderId: 'T002',
                    senderName: 'Prof. Michael Chen',
                    content: 'The project looks great! Here are some suggestions:\n\n1. Add more detail to the hypothesis\n2. Include a timeline for experiments\n3. Consider safety precautions',
                    timestamp: new Date(Date.now() - 24 * 60 * 60 * 1000),
                    attachments: []
                }
            ],
            'thread-3': [
                {
                    id: 'msg-5',
                    senderId: 'T003',
                    senderName: 'Ms. Emily Rodriguez',
                    content: 'Your child is making excellent progress in reading comprehension. I wanted to share some additional resources that might help.',
                    timestamp: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000),
                    attachments: [
                        { name: 'reading-resources.pdf', size: '1.2 MB', type: 'pdf' }
                    ]
                }
            ]
        };

        this.updateUnreadCount();
    }

    setupEventListeners() {
        // New message button
        document.getElementById('newMessageBtn').addEventListener('click', () => {
            this.showNewMessageModal();
        });

        // Create message button
        document.getElementById('createMessageBtn').addEventListener('click', () => {
            this.createNewMessage();
        });

        // Search
        document.getElementById('searchMessages').addEventListener('input', (e) => {
            this.searchQuery = e.target.value.toLowerCase();
            this.renderThreadList();
        });

        // Filters
        document.getElementById('filterStatus').addEventListener('change', (e) => {
            this.filterStatus = e.target.value;
            this.renderThreadList();
        });

        document.getElementById('filterTeacher').addEventListener('change', (e) => {
            this.filterTeacher = e.target.value;
            this.renderThreadList();
        });

        // Rich text toolbar
        document.querySelectorAll('[data-command]').forEach(button => {
            button.addEventListener('click', (e) => {
                e.preventDefault();
                const command = button.getAttribute('data-command');
                document.execCommand(command, false, null);
                document.getElementById('messageEditor').focus();
            });
        });

        // File attachment
        document.getElementById('attachFileBtn').addEventListener('click', () => {
            document.getElementById('fileInput').click();
        });

        document.getElementById('fileInput').addEventListener('change', (e) => {
            this.handleFileSelection(e.target.files);
        });

        // Send message
        document.getElementById('sendMessageBtn').addEventListener('click', () => {
            this.sendMessage();
        });

        // Archive thread
        document.getElementById('archiveThreadBtn').addEventListener('click', () => {
            this.archiveThread();
        });

        // Message editor placeholder
        const editor = document.getElementById('messageEditor');
        editor.addEventListener('focus', () => {
            if (editor.textContent === '') {
                editor.classList.remove('empty');
            }
        });
        editor.addEventListener('blur', () => {
            if (editor.textContent === '') {
                editor.classList.add('empty');
            }
        });
    }

    renderThreadList() {
        const container = document.getElementById('threadList');
        
        // Filter threads
        let filteredThreads = this.threads.filter(thread => {
            // Search filter
            if (this.searchQuery) {
                const searchMatch = 
                    thread.teacherName.toLowerCase().includes(this.searchQuery) ||
                    thread.subject.toLowerCase().includes(this.searchQuery) ||
                    thread.lastMessage.toLowerCase().includes(this.searchQuery);
                if (!searchMatch) return false;
            }

            // Status filter
            if (this.filterStatus === 'unread' && !thread.unread) return false;
            if (this.filterStatus === 'read' && thread.unread) return false;

            // Teacher filter
            if (this.filterTeacher !== 'all' && thread.teacherId !== this.filterTeacher) return false;

            return true;
        });

        // Sort by last message time
        filteredThreads.sort((a, b) => b.lastMessageTime - a.lastMessageTime);

        if (filteredThreads.length === 0) {
            container.innerHTML = `
                <div class="text-center py-4 text-muted">
                    <i class="bi bi-inbox"></i>
                    <p class="mb-0 mt-2">No messages found</p>
                </div>
            `;
            return;
        }

        container.innerHTML = filteredThreads.map(thread => `
            <div class="message-thread-item ${thread.id === this.currentThreadId ? 'active' : ''} ${thread.unread ? 'unread' : ''}" 
                 data-thread-id="${thread.id}">
                <div class="d-flex align-items-start">
                    <div class="thread-avatar me-3">
                        <i class="bi bi-person-circle"></i>
                    </div>
                    <div class="flex-grow-1 overflow-hidden">
                        <div class="d-flex justify-content-between align-items-start mb-1">
                            <h6 class="mb-0 text-truncate">${thread.teacherName}</h6>
                            <small class="text-muted">${this.formatTimeAgo(thread.lastMessageTime)}</small>
                        </div>
                        <div class="thread-subject text-truncate mb-1">${thread.subject}</div>
                        <div class="thread-preview text-truncate">${thread.lastMessage}</div>
                    </div>
                    ${thread.unread ? '<div class="unread-indicator"></div>' : ''}
                </div>
            </div>
        `).join('');

        // Add click listeners
        container.querySelectorAll('.message-thread-item').forEach(item => {
            item.addEventListener('click', () => {
                const threadId = item.getAttribute('data-thread-id');
                this.selectThread(threadId);
            });
        });

        // Populate teacher filter
        this.populateTeacherFilter();
    }

    populateTeacherFilter() {
        const filterSelect = document.getElementById('filterTeacher');
        const newMessageSelect = document.getElementById('newMessageTeacher');
        
        const teacherOptions = this.teachers.map(teacher => 
            `<option value="${teacher.id}">${teacher.name} - ${teacher.subject}</option>`
        ).join('');

        filterSelect.innerHTML = '<option value="all">All Teachers</option>' + teacherOptions;
        newMessageSelect.innerHTML = '<option value="">Select a teacher...</option>' + teacherOptions;
    }

    selectThread(threadId) {
        this.currentThreadId = threadId;
        const thread = this.threads.find(t => t.id === threadId);
        
        if (thread) {
            // Mark as read
            if (thread.unread) {
                thread.unread = false;
                this.updateUnreadCount();
            }

            // Update UI
            this.renderThreadList();
            this.renderConversation(thread);
        }
    }

    renderConversation(thread) {
        document.getElementById('emptyState').style.display = 'none';
        document.getElementById('conversationView').style.display = 'block';

        // Update header
        document.getElementById('conversationTeacher').textContent = thread.teacherName;
        document.getElementById('conversationSubject').textContent = thread.subject;

        // Render messages
        const messagesContainer = document.getElementById('messagesContainer');
        const threadMessages = this.messages[thread.id] || [];

        messagesContainer.innerHTML = threadMessages.map(message => {
            const isOwn = message.senderId === 'parent';
            return `
                <div class="message-bubble ${isOwn ? 'own-message' : 'other-message'}">
                    <div class="message-header">
                        <strong>${message.senderName}</strong>
                        <small class="text-muted ms-2">${this.formatMessageTime(message.timestamp)}</small>
                    </div>
                    <div class="message-content">${this.formatMessageContent(message.content)}</div>
                    ${message.attachments.length > 0 ? this.renderAttachments(message.attachments) : ''}
                </div>
            `;
        }).join('');

        // Scroll to bottom
        messagesContainer.scrollTop = messagesContainer.scrollHeight;

        // Clear composer
        this.clearComposer();
    }

    formatMessageContent(content) {
        // Convert line breaks to <br>
        return content.replace(/\n/g, '<br>');
    }

    renderAttachments(attachments) {
        return `
            <div class="message-attachments mt-2">
                ${attachments.map(att => `
                    <div class="attachment-item">
                        <i class="bi bi-file-earmark-${att.type}"></i>
                        <span>${att.name}</span>
                        <small class="text-muted">(${att.size})</small>
                    </div>
                `).join('')}
            </div>
        `;
    }

    handleFileSelection(files) {
        const maxSize = 10 * 1024 * 1024; // 10MB
        const maxFiles = 5;

        Array.from(files).forEach(file => {
            if (this.attachments.length >= maxFiles) {
                showNotification('Maximum 5 files allowed', 'warning');
                return;
            }

            if (file.size > maxSize) {
                showNotification(`File ${file.name} is too large (max 10MB)`, 'warning');
                return;
            }

            this.attachments.push({
                file: file,
                name: file.name,
                size: this.formatFileSize(file.size),
                type: this.getFileType(file.name)
            });
        });

        this.renderAttachmentPreview();
        document.getElementById('fileInput').value = ''; // Reset input
    }

    renderAttachmentPreview() {
        const preview = document.getElementById('attachmentPreview');
        const list = document.getElementById('attachmentList');

        if (this.attachments.length === 0) {
            preview.style.display = 'none';
            return;
        }

        preview.style.display = 'block';
        list.innerHTML = this.attachments.map((att, index) => `
            <div class="attachment-preview-item">
                <i class="bi bi-file-earmark-${att.type}"></i>
                <span>${att.name}</span>
                <small class="text-muted">(${att.size})</small>
                <button class="btn btn-sm btn-link text-danger" onclick="messaging.removeAttachment(${index})">
                    <i class="bi bi-x"></i>
                </button>
            </div>
        `).join('');

        document.getElementById('attachmentInfo').textContent = 
            `${this.attachments.length} file(s) attached`;
    }

    removeAttachment(index) {
        this.attachments.splice(index, 1);
        this.renderAttachmentPreview();
    }

    sendMessage() {
        const editor = document.getElementById('messageEditor');
        const content = editor.innerHTML.trim();

        if (!content && this.attachments.length === 0) {
            showNotification('Please enter a message or attach a file', 'warning');
            return;
        }

        if (!this.currentThreadId) {
            showNotification('Please select a conversation', 'warning');
            return;
        }

        // Create new message
        const newMessage = {
            id: `msg-${Date.now()}`,
            senderId: 'parent',
            senderName: 'You',
            content: editor.textContent, // Use textContent for plain text
            timestamp: new Date(),
            attachments: this.attachments.map(att => ({
                name: att.name,
                size: att.size,
                type: att.type
            }))
        };

        // Add to messages
        if (!this.messages[this.currentThreadId]) {
            this.messages[this.currentThreadId] = [];
        }
        this.messages[this.currentThreadId].push(newMessage);

        // Update thread
        const thread = this.threads.find(t => t.id === this.currentThreadId);
        if (thread) {
            thread.lastMessage = newMessage.content.substring(0, 50) + '...';
            thread.lastMessageTime = newMessage.timestamp;
        }

        // Re-render
        this.renderThreadList();
        this.renderConversation(thread);

        showNotification('Message sent successfully', 'success');

        // Simulate teacher response after 3 seconds
        setTimeout(() => {
            this.simulateTeacherResponse();
        }, 3000);
    }

    simulateTeacherResponse() {
        if (!this.currentThreadId) return;

        const thread = this.threads.find(t => t.id === this.currentThreadId);
        if (!thread) return;

        const responses = [
            'Thank you for your message. I\'ll get back to you shortly.',
            'I appreciate you reaching out. Let me review this and respond.',
            'Thanks for the update. I\'ll look into this right away.'
        ];

        const newMessage = {
            id: `msg-${Date.now()}`,
            senderId: thread.teacherId,
            senderName: thread.teacherName,
            content: responses[Math.floor(Math.random() * responses.length)],
            timestamp: new Date(),
            attachments: []
        };

        this.messages[this.currentThreadId].push(newMessage);
        thread.lastMessage = newMessage.content;
        thread.lastMessageTime = newMessage.timestamp;
        thread.unread = true;

        this.updateUnreadCount();
        this.renderThreadList();
        
        if (this.currentThreadId === thread.id) {
            this.renderConversation(thread);
        }

        // Show notification
        this.showNewMessageNotification(thread.teacherName);
    }

    clearComposer() {
        document.getElementById('messageEditor').innerHTML = '';
        this.attachments = [];
        this.renderAttachmentPreview();
    }

    showNewMessageModal() {
        const modal = new bootstrap.Modal(document.getElementById('newMessageModal'));
        modal.show();
    }

    createNewMessage() {
        const teacherId = document.getElementById('newMessageTeacher').value;
        const subject = document.getElementById('newMessageSubject').value.trim();
        const content = document.getElementById('newMessageContent').value.trim();

        if (!teacherId || !subject || !content) {
            showNotification('Please fill in all fields', 'warning');
            return;
        }

        const teacher = this.teachers.find(t => t.id === teacherId);
        if (!teacher) return;

        // Create new thread
        const newThread = {
            id: `thread-${Date.now()}`,
            teacherId: teacher.id,
            teacherName: teacher.name,
            subject: subject,
            lastMessage: content.substring(0, 50) + '...',
            lastMessageTime: new Date(),
            unread: false,
            status: 'active'
        };

        // Create first message
        const firstMessage = {
            id: `msg-${Date.now()}`,
            senderId: 'parent',
            senderName: 'You',
            content: content,
            timestamp: new Date(),
            attachments: []
        };

        this.threads.unshift(newThread);
        this.messages[newThread.id] = [firstMessage];

        // Close modal
        bootstrap.Modal.getInstance(document.getElementById('newMessageModal')).hide();

        // Clear form
        document.getElementById('newMessageTeacher').value = '';
        document.getElementById('newMessageSubject').value = '';
        document.getElementById('newMessageContent').value = '';

        // Select new thread
        this.selectThread(newThread.id);

        showNotification('Message sent successfully', 'success');
    }

    archiveThread() {
        if (!this.currentThreadId) return;

        const threadIndex = this.threads.findIndex(t => t.id === this.currentThreadId);
        if (threadIndex !== -1) {
            this.threads.splice(threadIndex, 1);
            this.currentThreadId = null;

            document.getElementById('emptyState').style.display = 'block';
            document.getElementById('conversationView').style.display = 'none';

            this.renderThreadList();
            showNotification('Conversation archived', 'success');
        }
    }

    updateUnreadCount() {
        this.unreadCount = this.threads.filter(t => t.unread).length;
    }

    startRealTimeNotifications() {
        // Simulate real-time notifications every 30 seconds
        setInterval(() => {
            if (Math.random() > 0.7) { // 30% chance
                this.simulateIncomingMessage();
            }
        }, 30000);
    }

    simulateIncomingMessage() {
        const randomThread = this.threads[Math.floor(Math.random() * this.threads.length)];
        if (!randomThread) return;

        const newMessage = {
            id: `msg-${Date.now()}`,
            senderId: randomThread.teacherId,
            senderName: randomThread.teacherName,
            content: 'I wanted to follow up on our previous conversation...',
            timestamp: new Date(),
            attachments: []
        };

        if (!this.messages[randomThread.id]) {
            this.messages[randomThread.id] = [];
        }
        this.messages[randomThread.id].push(newMessage);

        randomThread.lastMessage = newMessage.content;
        randomThread.lastMessageTime = newMessage.timestamp;
        randomThread.unread = true;

        this.updateUnreadCount();
        this.renderThreadList();

        this.showNewMessageNotification(randomThread.teacherName);
    }

    showNewMessageNotification(teacherName) {
        showNotification(`New message from ${teacherName}`, 'info');
    }

    formatTimeAgo(date) {
        const seconds = Math.floor((new Date() - date) / 1000);
        
        if (seconds < 60) return 'Just now';
        if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
        if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
        if (seconds < 604800) return `${Math.floor(seconds / 86400)}d ago`;
        
        return date.toLocaleDateString();
    }

    formatMessageTime(date) {
        const today = new Date();
        const messageDate = new Date(date);
        
        if (messageDate.toDateString() === today.toDateString()) {
            return messageDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        }
        
        return messageDate.toLocaleString([], { 
            month: 'short', 
            day: 'numeric', 
            hour: '2-digit', 
            minute: '2-digit' 
        });
    }

    formatFileSize(bytes) {
        if (bytes < 1024) return bytes + ' B';
        if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
        return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
    }

    getFileType(filename) {
        const ext = filename.split('.').pop().toLowerCase();
        const typeMap = {
            'pdf': 'pdf',
            'doc': 'word',
            'docx': 'word',
            'txt': 'text',
            'jpg': 'image',
            'jpeg': 'image',
            'png': 'image'
        };
        return typeMap[ext] || 'file';
    }
}

// Initialize messaging interface
let messaging;
document.addEventListener('DOMContentLoaded', () => {
    messaging = new ParentTeacherMessaging();
});
