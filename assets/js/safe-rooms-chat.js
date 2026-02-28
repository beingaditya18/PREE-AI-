/**
 * PREE AI - Safe Rooms Chat Interface
 * Real-time chat with AI moderation, typing indicators, and participant management
 */

class SafeRoomsChat {
    constructor() {
        this.roomId = this.getRoomIdFromUrl();
        this.currentUser = this.getCurrentUser();
        this.room = null;
        this.messages = [];
        this.participants = [];
        this.typingUsers = new Set();
        this.typingTimeout = null;
        this.messagePollingInterval = null;
        this.moderationHistory = [];
        this.activityLog = [];
        this.participantToKick = null;
        
        this.init();
    }

    init() {
        if (!this.roomId) {
            Notifications.show('No room ID provided', 'danger');
            setTimeout(() => window.location.href = 'safe-rooms-lobby.html', 2000);
            return;
        }

        this.loadModerationHistory();
        this.loadRoomData();
        this.attachEventListeners();
        this.startMessagePolling();
        this.initializeEmojiPicker();
    }

    getRoomIdFromUrl() {
        const params = new URLSearchParams(window.location.search);
        return params.get('roomId');
    }

    getCurrentUser() {
        // Mock current user - in production, get from auth
        return {
            userId: 'user_' + Date.now(),
            name: 'Alex Johnson',
            role: 'STUDENT'
        };
    }

    attachEventListeners() {
        // Send message
        document.getElementById('sendMessageBtn').addEventListener('click', () => {
            this.sendMessage();
        });

        // Message input - Enter to send, Shift+Enter for new line
        const messageInput = document.getElementById('messageInput');
        messageInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                this.sendMessage();
            }
        });

        // Character counter
        messageInput.addEventListener('input', () => {
            this.updateCharCount();
            this.handleTyping();
        });

        // Formatting buttons
        document.getElementById('boldBtn').addEventListener('click', () => {
            this.applyFormatting('bold');
        });

        document.getElementById('italicBtn').addEventListener('click', () => {
            this.applyFormatting('italic');
        });

        document.getElementById('codeBtn').addEventListener('click', () => {
            this.applyFormatting('code');
        });

        // Emoji button
        document.getElementById('emojiBtn').addEventListener('click', () => {
            this.showEmojiPicker();
        });

        // Toggle participants sidebar (mobile)
        const toggleBtn = document.getElementById('toggleParticipantsBtn');
        if (toggleBtn) {
            toggleBtn.addEventListener('click', () => {
                this.toggleParticipantsSidebar();
            });
        }

        // Leave room
        document.getElementById('leaveRoomBtn').addEventListener('click', () => {
            this.showLeaveRoomModal();
        });

        document.getElementById('confirmLeaveRoom').addEventListener('click', () => {
            this.leaveRoom();
        });

        // Copy invite link
        document.getElementById('inviteLinkBtn').addEventListener('click', () => {
            this.copyInviteLink();
        });

        // Room settings
        document.getElementById('roomSettingsBtn').addEventListener('click', () => {
            this.showRoomSettings();
        });

        // Save room settings
        document.getElementById('saveRoomSettingsBtn').addEventListener('click', () => {
            this.saveRoomSettings();
        });

        // Copy invite link from settings modal
        document.getElementById('copyInviteLinkBtn').addEventListener('click', () => {
            this.copyInviteLink();
        });

        // View activity log
        document.getElementById('viewActivityLogBtn').addEventListener('click', () => {
            this.showActivityLog();
        });

        // Close room
        document.getElementById('closeRoomBtn').addEventListener('click', () => {
            this.showCloseRoomModal();
        });

        document.getElementById('confirmCloseRoom').addEventListener('click', () => {
            this.closeRoom();
        });

        // Kick participant
        document.getElementById('confirmKickParticipant').addEventListener('click', () => {
            this.kickParticipant();
        });

        // Export activity log
        document.getElementById('exportActivityLogBtn').addEventListener('click', () => {
            this.exportActivityLog();
        });

        // Activity log filters
        document.querySelectorAll('[data-filter]').forEach(btn => {
            btn.addEventListener('click', (e) => {
                this.filterActivityLog(e.target.dataset.filter);
            });
        });

        // View moderation history
        document.getElementById('viewModerationHistoryBtn').addEventListener('click', () => {
            this.showModerationHistory();
        });
    }

    async loadRoomData() {
        try {
            // Simulate API call
            await MockAPI.delay(500);

            // Generate mock room data
            this.room = this.generateMockRoom();
            this.participants = this.room.participants;
            this.messages = this.generateMockMessages(15);

            // Update UI
            this.updateRoomHeader();
            this.renderParticipants();
            this.renderMessages();

        } catch (error) {
            console.error('Error loading room data:', error);
            Notifications.show('Failed to load room', 'danger');
        }
    }

    generateMockRoom() {
        const topics = {
            'mathematics': 'Mathematics',
            'physics': 'Physics',
            'chemistry': 'Chemistry',
            'programming': 'Programming'
        };

        const topic = Object.keys(topics)[Math.floor(Math.random() * 4)];

        return {
            roomId: this.roomId,
            name: 'Calculus Study Group',
            topic: topic,
            topicName: topics[topic],
            maxParticipants: 5,
            participants: this.generateMockParticipants(4),
            createdAt: new Date(Date.now() - 3600000).toISOString(),
            status: 'ACTIVE'
        };
    }

    generateMockParticipants(count) {
        const names = ['Emma Wilson', 'Liam Brown', 'Olivia Davis', 'Noah Miller'];
        const participants = [];

        // Add current user
        participants.push({
            userId: this.currentUser.userId,
            name: this.currentUser.name,
            isOnline: true,
            isCreator: true
        });

        // Add other participants
        for (let i = 0; i < Math.min(count - 1, names.length); i++) {
            participants.push({
                userId: 'user_' + Utils.generateId(),
                name: names[i],
                isOnline: Math.random() > 0.3,
                isCreator: false
            });
        }

        return participants;
    }

    generateMockMessages(count) {
        const messages = [];
        const messageTemplates = [
            "Can someone help me understand this concept?",
            "Have you tried looking at the formula from a different angle?",
            "What if we break this problem into smaller steps?",
            "I think the key is to identify the variables first",
            "Does anyone know which theorem applies here?",
            "Let me share a hint: think about the relationship between x and y",
            "Great question! What have you tried so far?",
            "Remember what we learned about this topic last week?",
            "I'm stuck on step 3. Any suggestions?",
            "That's a good approach! Have you considered the edge cases?"
        ];

        const baseTime = Date.now() - 3600000; // 1 hour ago

        for (let i = 0; i < count; i++) {
            const participant = this.participants[Math.floor(Math.random() * this.participants.length)];
            const timestamp = new Date(baseTime + (i * 180000)); // 3 minutes apart

            messages.push({
                messageId: 'msg_' + Utils.generateId(),
                senderId: participant.userId,
                senderName: participant.name,
                content: messageTemplates[Math.floor(Math.random() * messageTemplates.length)],
                timestamp: timestamp.toISOString(),
                moderationStatus: 'APPROVED',
                isFlagged: Math.random() > 0.9
            });
        }

        return messages;
    }

    updateRoomHeader() {
        document.getElementById('roomName').textContent = this.room.name;
        document.getElementById('roomTopic').textContent = this.room.topicName;
        document.getElementById('participantCount').textContent = this.participants.length;
        document.getElementById('participantCountBadge').textContent = this.participants.length;
    }

    renderParticipants() {
        const container = document.getElementById('participantsList');
        container.innerHTML = '';

        this.participants.forEach(participant => {
            const div = document.createElement('div');
            div.className = 'glass-card p-3 mb-2';
            
            const statusClass = participant.isOnline ? 'success' : 'secondary';
            const statusIcon = participant.isOnline ? 'circle-fill' : 'circle';
            
            div.innerHTML = `
                <div class="d-flex align-items-center gap-2">
                    <i class="bi bi-${statusIcon} text-${statusClass}" style="font-size: 0.6rem;"></i>
                    <div class="flex-grow-1">
                        <div class="d-flex align-items-center gap-2">
                            <strong class="small">${Utils.escapeHtml(participant.name)}</strong>
                            ${participant.isCreator ? '<span class="badge-glass warning" style="font-size: 0.6rem;"><i class="bi bi-star-fill"></i></span>' : ''}
                            ${participant.userId === this.currentUser.userId ? '<span class="badge-glass info" style="font-size: 0.6rem;">You</span>' : ''}
                        </div>
                        <div class="text-muted" style="font-size: 0.7rem;">
                            ${participant.isOnline ? 'Online' : 'Offline'}
                        </div>
                    </div>
                </div>
            `;

            container.appendChild(div);
        });
    }

    renderMessages() {
        const container = document.getElementById('messagesContainer');
        
        // Keep welcome message, clear other messages
        const welcomeMsg = container.querySelector('.text-center');
        container.innerHTML = '';
        if (welcomeMsg) {
            container.appendChild(welcomeMsg);
        }

        this.messages.forEach(message => {
            const messageEl = this.createMessageElement(message);
            container.appendChild(messageEl);
        });

        // Scroll to bottom
        this.scrollToBottom();
    }

    createMessageElement(message) {
        const isOwnMessage = message.senderId === this.currentUser.userId;
        const div = document.createElement('div');
        div.className = `message-bubble ${isOwnMessage ? 'own-message' : 'other-message'}`;
        
        // Add flagged class if message is flagged
        if (message.isFlagged) {
            div.classList.add('flagged');
        }
        
        div.dataset.messageId = message.messageId;

        const time = Utils.formatTime(message.timestamp);
        
        // Create moderation badge HTML if needed
        let moderationBadgeHtml = '';
        if (message.isFlagged) {
            moderationBadgeHtml = `
                <span class="moderation-tooltip">
                    <span class="moderation-flagged-badge">
                        <i class="bi bi-flag-fill"></i>
                        Flagged
                    </span>
                    <div class="tooltip-content">
                        <strong>Flagged for Review</strong>
                        <p class="mb-0 mt-1">This message has been flagged for teacher review due to potentially sharing direct answers or hints that are too specific.</p>
                    </div>
                </span>
            `;
        }
        
        div.innerHTML = `
            <div class="message-header">
                <div class="d-flex align-items-center gap-2">
                    ${!isOwnMessage ? `<strong class="small">${Utils.escapeHtml(message.senderName)}</strong>` : ''}
                    <span class="text-muted small">${time}</span>
                    ${moderationBadgeHtml}
                </div>
            </div>
            <div class="message-content">
                ${this.formatMessageContent(message.content)}
            </div>
        `;

        return div;
    }

    formatMessageContent(content) {
        // Escape HTML
        let formatted = Utils.escapeHtml(content);
        
        // Apply formatting
        formatted = formatted.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>'); // Bold
        formatted = formatted.replace(/\*(.*?)\*/g, '<em>$1</em>'); // Italic
        formatted = formatted.replace(/`(.*?)`/g, '<code>$1</code>'); // Code
        
        // Convert line breaks
        formatted = formatted.replace(/\n/g, '<br>');
        
        return formatted;
    }

    async sendMessage() {
        const input = document.getElementById('messageInput');
        const content = input.value.trim();

        if (!content) {
            return;
        }

        if (content.length > 500) {
            Notifications.show('Message too long (max 500 characters)', 'warning');
            return;
        }

        try {
            // Disable send button
            const sendBtn = document.getElementById('sendMessageBtn');
            sendBtn.disabled = true;
            sendBtn.innerHTML = '<span class="spinner-border spinner-border-sm me-2"></span>Sending...';

            // Simulate AI moderation check
            await MockAPI.delay(500);
            const moderationResult = this.simulateModeration(content);

            if (moderationResult.status === 'BLOCKED') {
                // Show moderation warning
                this.showModerationWarning(moderationResult);
                return;
            }

            // Create message
            const message = {
                messageId: 'msg_' + Utils.generateId(),
                senderId: this.currentUser.userId,
                senderName: this.currentUser.name,
                content: content,
                timestamp: new Date().toISOString(),
                moderationStatus: moderationResult.status,
                isFlagged: moderationResult.status === 'FLAGGED'
            };

            // Add to messages
            this.messages.push(message);

            // Render new message
            const messageEl = this.createMessageElement(message);
            document.getElementById('messagesContainer').appendChild(messageEl);

            // Clear input
            input.value = '';
            this.updateCharCount();

            // Scroll to bottom
            this.scrollToBottom();

            // Show success
            if (moderationResult.status === 'FLAGGED') {
                Notifications.show('Message sent (flagged for teacher review)', 'warning');
            } else {
                Notifications.show('Message sent', 'success');
            }

        } catch (error) {
            console.error('Error sending message:', error);
            Notifications.show('Failed to send message', 'danger');
        } finally {
            // Re-enable send button
            const sendBtn = document.getElementById('sendMessageBtn');
            sendBtn.disabled = false;
            sendBtn.innerHTML = '<i class="bi bi-send me-2"></i>Send';
        }
    }

    simulateModeration(content) {
        const lowerContent = content.toLowerCase();

        // Check for direct answer patterns
        const directAnswerPatterns = [
            /the answer is/i,
            /the solution is/i,
            /it equals/i,
            /the result is/i,
            /^[0-9]+$/,  // Just a number
            /^x\s*=\s*[0-9]+/i  // Direct equation solution
        ];

        for (const pattern of directAnswerPatterns) {
            if (pattern.test(content)) {
                return {
                    status: 'BLOCKED',
                    reason: 'Direct answer sharing detected',
                    explanation: 'Safe Rooms are designed for collaborative learning through hints and guidance, not direct answer sharing. This helps everyone learn more effectively by encouraging critical thinking.',
                    suggestion: 'Instead of providing the answer, try asking guiding questions that help your peers discover the solution themselves.',
                    examples: [
                        'What formula or concept might be relevant here?',
                        'Have you tried breaking this problem into smaller steps?',
                        'What patterns do you notice in the data?',
                        'Can you think of a similar problem we\'ve solved before?'
                    ]
                };
            }
        }

        // Check for inappropriate content
        const inappropriatePatterns = [
            /\b(stupid|dumb|idiot)\b/i
        ];

        for (const pattern of inappropriatePatterns) {
            if (pattern.test(content)) {
                return {
                    status: 'BLOCKED',
                    reason: 'Inappropriate language detected',
                    explanation: 'Safe Rooms maintain a respectful and supportive learning environment. Using disrespectful language can discourage participation and harm the collaborative atmosphere.',
                    suggestion: 'Please keep the conversation respectful and focused on learning.',
                    examples: [
                        'I\'m having trouble understanding this concept. Can someone help?',
                        'That\'s an interesting approach! Have you considered...',
                        'Let\'s work through this step by step together.',
                        'I appreciate your help with this problem.'
                    ]
                };
            }
        }

        // Flag suspicious patterns
        const suspiciousPatterns = [
            /here'?s? the full solution/i,
            /copy this/i,
            /just use this/i,
            /the exact answer/i
        ];

        for (const pattern of suspiciousPatterns) {
            if (pattern.test(content)) {
                return {
                    status: 'FLAGGED',
                    reason: 'Message flagged for teacher review',
                    explanation: 'Your message contains phrases that might indicate direct answer sharing. It will be sent but flagged for teacher review.',
                    suggestion: 'Consider rephrasing to focus on guiding questions and hints rather than complete solutions.',
                    examples: [
                        'What if you approached it from this angle?',
                        'Have you considered using [concept] to solve this?',
                        'Think about what happens when you apply [principle].',
                        'What\'s the first step you would take?'
                    ]
                };
            }
        }

        return {
            status: 'APPROVED'
        };
    }

    showModerationWarning(result) {
        // Add to moderation history
        this.addToModerationHistory({
            timestamp: new Date().toISOString(),
            status: result.status,
            reason: result.reason,
            message: document.getElementById('messageInput').value,
            suggestion: result.suggestion
        });

        // Update modal content
        document.getElementById('moderationReason').textContent = result.reason;
        document.getElementById('moderationExplanation').textContent = result.explanation || 'This message violates Safe Room guidelines.';
        document.getElementById('moderationSuggestion').textContent = result.suggestion;
        
        // Add suggestion examples if provided
        const examplesContainer = document.getElementById('suggestionExamples');
        examplesContainer.innerHTML = '';
        
        if (result.examples && result.examples.length > 0) {
            result.examples.forEach(example => {
                const exampleDiv = document.createElement('div');
                exampleDiv.className = 'suggestion-example';
                exampleDiv.innerHTML = `
                    <i class="bi bi-chat-quote me-2"></i>
                    "${Utils.escapeHtml(example)}"
                `;
                examplesContainer.appendChild(exampleDiv);
            });
        }
        
        const modal = new bootstrap.Modal(document.getElementById('moderationWarningModal'));
        modal.show();
    }

    addToModerationHistory(event) {
        this.moderationHistory.unshift(event);
        
        // Keep only last 20 events
        if (this.moderationHistory.length > 20) {
            this.moderationHistory = this.moderationHistory.slice(0, 20);
        }
        
        // Store in localStorage
        try {
            localStorage.setItem(
                `moderationHistory_${this.roomId}_${this.currentUser.userId}`,
                JSON.stringify(this.moderationHistory)
            );
        } catch (error) {
            console.error('Failed to save moderation history:', error);
        }
    }

    loadModerationHistory() {
        try {
            const stored = localStorage.getItem(
                `moderationHistory_${this.roomId}_${this.currentUser.userId}`
            );
            if (stored) {
                this.moderationHistory = JSON.parse(stored);
            }
        } catch (error) {
            console.error('Failed to load moderation history:', error);
            this.moderationHistory = [];
        }
    }

    showModerationHistory() {
        // Close the warning modal first
        const warningModal = bootstrap.Modal.getInstance(document.getElementById('moderationWarningModal'));
        if (warningModal) {
            warningModal.hide();
        }

        // Load history from storage
        this.loadModerationHistory();

        const historyList = document.getElementById('moderationHistoryList');
        const emptyState = document.getElementById('emptyModerationHistory');

        if (this.moderationHistory.length === 0) {
            historyList.style.display = 'none';
            emptyState.style.display = 'block';
        } else {
            historyList.style.display = 'block';
            emptyState.style.display = 'none';

            // Calculate stats
            const stats = {
                blocked: this.moderationHistory.filter(e => e.status === 'BLOCKED').length,
                flagged: this.moderationHistory.filter(e => e.status === 'FLAGGED').length,
                total: this.moderationHistory.length
            };

            // Render stats
            historyList.innerHTML = `
                <div class="moderation-stats">
                    <div class="moderation-stat-item">
                        <span class="moderation-stat-value blocked">${stats.blocked}</span>
                        <span class="moderation-stat-label">Blocked</span>
                    </div>
                    <div class="moderation-stat-item">
                        <span class="moderation-stat-value flagged">${stats.flagged}</span>
                        <span class="moderation-stat-label">Flagged</span>
                    </div>
                    <div class="moderation-stat-item">
                        <span class="moderation-stat-value">${stats.total}</span>
                        <span class="moderation-stat-label">Total Events</span>
                    </div>
                </div>
            `;

            // Render history items
            this.moderationHistory.forEach(event => {
                const item = document.createElement('div');
                item.className = `moderation-history-item ${event.status.toLowerCase()}`;
                
                const statusIcon = event.status === 'BLOCKED' ? 'x-circle-fill' : 'flag-fill';
                const statusColor = event.status === 'BLOCKED' ? 'danger' : 'warning';
                
                item.innerHTML = `
                    <div class="moderation-history-header">
                        <span class="moderation-history-status ${event.status.toLowerCase()}">
                            <i class="bi bi-${statusIcon}"></i>
                            ${event.status}
                        </span>
                        <small class="text-muted">${Utils.formatDateTime(event.timestamp)}</small>
                    </div>
                    <div class="moderation-history-message">
                        "${Utils.escapeHtml(event.message)}"
                    </div>
                    <div class="moderation-history-reason">
                        <i class="bi bi-info-circle me-1"></i>
                        ${Utils.escapeHtml(event.reason)}
                    </div>
                `;
                
                historyList.appendChild(item);
            });
        }

        // Show modal
        const modal = new bootstrap.Modal(document.getElementById('moderationHistoryModal'));
        modal.show();
    }

    updateCharCount() {
        const input = document.getElementById('messageInput');
        const count = input.value.length;
        document.getElementById('charCount').textContent = count;
    }

    handleTyping() {
        // Clear existing timeout
        if (this.typingTimeout) {
            clearTimeout(this.typingTimeout);
        }

        // Simulate sending typing indicator
        // In production, this would send to server via WebSocket

        // Stop typing after 2 seconds of inactivity
        this.typingTimeout = setTimeout(() => {
            // Stop typing indicator
        }, 2000);
    }

    showTypingIndicator(userName) {
        document.getElementById('typingUserName').textContent = userName;
        document.getElementById('typingIndicator').style.display = 'block';
    }

    hideTypingIndicator() {
        document.getElementById('typingIndicator').style.display = 'none';
    }

    applyFormatting(type) {
        const input = document.getElementById('messageInput');
        const start = input.selectionStart;
        const end = input.selectionEnd;
        const selectedText = input.value.substring(start, end);

        if (!selectedText) {
            Notifications.show('Please select text to format', 'info');
            return;
        }

        let formattedText = '';
        switch (type) {
            case 'bold':
                formattedText = `**${selectedText}**`;
                break;
            case 'italic':
                formattedText = `*${selectedText}*`;
                break;
            case 'code':
                formattedText = `\`${selectedText}\``;
                break;
        }

        // Replace selected text
        input.value = input.value.substring(0, start) + formattedText + input.value.substring(end);
        
        // Update cursor position
        input.selectionStart = start;
        input.selectionEnd = start + formattedText.length;
        input.focus();

        this.updateCharCount();
    }

    initializeEmojiPicker() {
        const emojis = [
            '😀', '😃', '😄', '😁', '😅', '😂', '🤣', '😊',
            '😇', '🙂', '🙃', '😉', '😌', '😍', '🥰', '😘',
            '👍', '👎', '👏', '🙌', '🤝', '💪', '✌️', '🤞',
            '🎉', '🎊', '🎈', '🎁', '🏆', '🥇', '🥈', '🥉',
            '📚', '📖', '📝', '✏️', '📊', '📈', '💡', '🔬',
            '🧪', '🧬', '🔭', '💻', '⌨️', '🖥️', '📱', '⚡'
        ];

        const grid = document.getElementById('emojiGrid');
        grid.innerHTML = '';

        emojis.forEach(emoji => {
            const btn = document.createElement('button');
            btn.className = 'btn btn-sm btn-secondary-glass';
            btn.textContent = emoji;
            btn.style.fontSize = '1.5rem';
            btn.addEventListener('click', () => {
                this.insertEmoji(emoji);
            });
            grid.appendChild(btn);
        });
    }

    showEmojiPicker() {
        const modal = new bootstrap.Modal(document.getElementById('emojiPickerModal'));
        modal.show();
    }

    insertEmoji(emoji) {
        const input = document.getElementById('messageInput');
        const cursorPos = input.selectionStart;
        const textBefore = input.value.substring(0, cursorPos);
        const textAfter = input.value.substring(cursorPos);
        
        input.value = textBefore + emoji + textAfter;
        input.selectionStart = input.selectionEnd = cursorPos + emoji.length;
        input.focus();

        this.updateCharCount();

        // Close modal
        const modal = bootstrap.Modal.getInstance(document.getElementById('emojiPickerModal'));
        if (modal) {
            modal.hide();
        }
    }

    toggleParticipantsSidebar() {
        const sidebar = document.getElementById('participantsSidebar');
        sidebar.classList.toggle('d-none');
        sidebar.classList.toggle('d-lg-block');
    }

    scrollToBottom() {
        const container = document.getElementById('messagesContainer');
        container.scrollTop = container.scrollHeight;
    }

    startMessagePolling() {
        // Simulate receiving new messages periodically
        this.messagePollingInterval = setInterval(() => {
            // Randomly show typing indicator
            if (Math.random() > 0.7) {
                const randomParticipant = this.participants.filter(p => p.userId !== this.currentUser.userId)[0];
                if (randomParticipant) {
                    this.showTypingIndicator(randomParticipant.name);
                    setTimeout(() => this.hideTypingIndicator(), 3000);
                }
            }

            // Randomly receive a message
            if (Math.random() > 0.8) {
                this.simulateIncomingMessage();
            }
        }, 10000); // Check every 10 seconds
    }

    simulateIncomingMessage() {
        const templates = [
            "Thanks for the hint!",
            "That makes sense now",
            "Can you explain that part again?",
            "I think I'm getting it",
            "Good point!"
        ];

        const otherParticipants = this.participants.filter(p => p.userId !== this.currentUser.userId);
        if (otherParticipants.length === 0) return;

        const sender = otherParticipants[Math.floor(Math.random() * otherParticipants.length)];
        
        const message = {
            messageId: 'msg_' + Utils.generateId(),
            senderId: sender.userId,
            senderName: sender.name,
            content: templates[Math.floor(Math.random() * templates.length)],
            timestamp: new Date().toISOString(),
            moderationStatus: 'APPROVED',
            isFlagged: false
        };

        this.messages.push(message);
        
        const messageEl = this.createMessageElement(message);
        document.getElementById('messagesContainer').appendChild(messageEl);
        
        this.scrollToBottom();
    }

    showLeaveRoomModal() {
        const modal = new bootstrap.Modal(document.getElementById('leaveRoomModal'));
        modal.show();
    }

    async leaveRoom() {
        try {
            // Simulate API call
            await MockAPI.delay(500);

            // Clear polling
            if (this.messagePollingInterval) {
                clearInterval(this.messagePollingInterval);
            }

            Notifications.show('Left room successfully', 'success');
            
            // Redirect to lobby
            setTimeout(() => {
                window.location.href = 'safe-rooms-lobby.html';
            }, 1000);

        } catch (error) {
            console.error('Error leaving room:', error);
            Notifications.show('Failed to leave room', 'danger');
        }
    }

    copyInviteLink() {
        const link = `${window.location.origin}/pages/safe-rooms-chat.html?roomId=${this.roomId}`;
        
        // Copy to clipboard
        navigator.clipboard.writeText(link).then(() => {
            Notifications.show('Invite link copied to clipboard', 'success');
        }).catch(() => {
            Notifications.show('Failed to copy link', 'danger');
        });
    }

    showRoomSettings() {
        // Populate room settings
        document.getElementById('settingsRoomName').value = this.room.name;
        document.getElementById('settingsRoomTopic').value = this.room.topicName;
        document.getElementById('settingsMaxParticipants').value = this.room.maxParticipants;
        document.getElementById('settingsRoomStatus').value = this.room.status;
        document.getElementById('settingsCreatedAt').value = Utils.formatDateTime(this.room.createdAt);

        // Set invite link
        const inviteLink = `${window.location.origin}/pages/safe-rooms-chat.html?roomId=${this.roomId}`;
        document.getElementById('inviteLinkInput').value = inviteLink;

        // Render participant management list
        this.renderParticipantManagement();

        // Show/hide room actions based on user role
        const isCreator = this.participants.find(p => p.userId === this.currentUser.userId)?.isCreator;
        document.getElementById('roomActionsPanel').style.display = isCreator ? 'block' : 'none';

        // Show modal
        const modal = new bootstrap.Modal(document.getElementById('roomSettingsModal'));
        modal.show();
    }

    renderParticipantManagement() {
        const container = document.getElementById('participantManagementList');
        container.innerHTML = '';

        const isCreator = this.participants.find(p => p.userId === this.currentUser.userId)?.isCreator;

        this.participants.forEach(participant => {
            const div = document.createElement('div');
            div.className = 'glass-card p-3 mb-2';
            
            const statusClass = participant.isOnline ? 'success' : 'secondary';
            const statusIcon = participant.isOnline ? 'circle-fill' : 'circle';
            const isCurrentUser = participant.userId === this.currentUser.userId;
            
            // Build action buttons HTML
            let actionsHtml = '';
            if (isCreator && !isCurrentUser && !participant.isCreator) {
                actionsHtml = `
                    <div class="btn-group btn-group-sm">
                        <button class="btn btn-secondary-glass" 
                                onclick="safeRoomsChatInstance.toggleMuteParticipant('${participant.userId}')"
                                title="${participant.isMuted ? 'Unmute' : 'Mute'}">
                            <i class="bi bi-mic${participant.isMuted ? '-mute' : ''}-fill"></i>
                        </button>
                        <button class="btn btn-danger-glass" 
                                onclick="safeRoomsChatInstance.showKickParticipantModal('${participant.userId}', '${Utils.escapeHtml(participant.name)}')"
                                title="Remove from room">
                            <i class="bi bi-person-x"></i>
                        </button>
                    </div>
                `;
            }
            
            div.innerHTML = `
                <div class="d-flex align-items-center justify-content-between">
                    <div class="d-flex align-items-center gap-2 flex-grow-1">
                        <i class="bi bi-${statusIcon} text-${statusClass}" style="font-size: 0.6rem;"></i>
                        <div class="flex-grow-1">
                            <div class="d-flex align-items-center gap-2">
                                <strong class="small">${Utils.escapeHtml(participant.name)}</strong>
                                ${participant.isCreator ? '<span class="badge-glass warning" style="font-size: 0.6rem;"><i class="bi bi-star-fill"></i> Creator</span>' : ''}
                                ${isCurrentUser ? '<span class="badge-glass info" style="font-size: 0.6rem;">You</span>' : ''}
                                ${participant.isMuted ? '<span class="badge-glass danger" style="font-size: 0.6rem;"><i class="bi bi-mic-mute-fill"></i> Muted</span>' : ''}
                            </div>
                            <div class="text-muted" style="font-size: 0.7rem;">
                                ${participant.isOnline ? 'Online' : 'Offline'}
                            </div>
                        </div>
                    </div>
                    ${actionsHtml}
                </div>
            `;

            container.appendChild(div);
        });
    }

    async saveRoomSettings() {
        try {
            const maxParticipants = parseInt(document.getElementById('settingsMaxParticipants').value);
            const status = document.getElementById('settingsRoomStatus').value;

            // Validate
            if (maxParticipants < this.participants.length) {
                Notifications.show('Max participants cannot be less than current participant count', 'warning');
                return;
            }

            if (maxParticipants < 2 || maxParticipants > 10) {
                Notifications.show('Max participants must be between 2 and 10', 'warning');
                return;
            }

            // Disable save button
            const saveBtn = document.getElementById('saveRoomSettingsBtn');
            saveBtn.disabled = true;
            saveBtn.innerHTML = '<span class="spinner-border spinner-border-sm me-2"></span>Saving...';

            // Simulate API call
            await MockAPI.delay(500);

            // Update room
            this.room.maxParticipants = maxParticipants;
            this.room.status = status;

            // Log activity
            this.logActivity({
                type: 'settings',
                action: 'Room settings updated',
                details: `Max participants: ${maxParticipants}, Status: ${status}`,
                userId: this.currentUser.userId,
                userName: this.currentUser.name
            });

            Notifications.show('Room settings saved', 'success');

            // Close modal
            const modal = bootstrap.Modal.getInstance(document.getElementById('roomSettingsModal'));
            if (modal) {
                modal.hide();
            }

        } catch (error) {
            console.error('Error saving room settings:', error);
            Notifications.show('Failed to save settings', 'danger');
        } finally {
            // Re-enable save button
            const saveBtn = document.getElementById('saveRoomSettingsBtn');
            saveBtn.disabled = false;
            saveBtn.innerHTML = '<i class="bi bi-check-circle me-2"></i>Save Changes';
        }
    }

    showKickParticipantModal(userId, userName) {
        this.participantToKick = userId;
        document.getElementById('kickParticipantName').textContent = userName;
        
        const modal = new bootstrap.Modal(document.getElementById('kickParticipantModal'));
        modal.show();
    }

    async kickParticipant() {
        if (!this.participantToKick) return;

        try {
            // Simulate API call
            await MockAPI.delay(500);

            // Find participant
            const participant = this.participants.find(p => p.userId === this.participantToKick);
            if (!participant) return;

            // Remove from participants
            this.participants = this.participants.filter(p => p.userId !== this.participantToKick);

            // Log activity
            this.logActivity({
                type: 'leave',
                action: 'Participant removed',
                details: `${participant.name} was removed from the room`,
                userId: this.currentUser.userId,
                userName: this.currentUser.name
            });

            // Update UI
            this.renderParticipants();
            this.updateRoomHeader();

            Notifications.show(`${participant.name} removed from room`, 'success');

            // Close modals
            const kickModal = bootstrap.Modal.getInstance(document.getElementById('kickParticipantModal'));
            if (kickModal) {
                kickModal.hide();
            }

            const settingsModal = bootstrap.Modal.getInstance(document.getElementById('roomSettingsModal'));
            if (settingsModal) {
                this.renderParticipantManagement();
            }

        } catch (error) {
            console.error('Error kicking participant:', error);
            Notifications.show('Failed to remove participant', 'danger');
        }
    }

    async toggleMuteParticipant(userId) {
        try {
            // Find participant
            const participant = this.participants.find(p => p.userId === userId);
            if (!participant) return;

            // Simulate API call
            await MockAPI.delay(300);

            // Toggle mute status
            participant.isMuted = !participant.isMuted;

            // Log activity
            this.logActivity({
                type: 'settings',
                action: participant.isMuted ? 'Participant muted' : 'Participant unmuted',
                details: `${participant.name} was ${participant.isMuted ? 'muted' : 'unmuted'}`,
                userId: this.currentUser.userId,
                userName: this.currentUser.name
            });

            // Update UI
            this.renderParticipantManagement();

            Notifications.show(
                `${participant.name} ${participant.isMuted ? 'muted' : 'unmuted'}`,
                'success'
            );

        } catch (error) {
            console.error('Error toggling mute:', error);
            Notifications.show('Failed to update participant', 'danger');
        }
    }

    showCloseRoomModal() {
        const modal = new bootstrap.Modal(document.getElementById('closeRoomModal'));
        modal.show();
    }

    async closeRoom() {
        try {
            // Simulate API call
            await MockAPI.delay(500);

            // Update room status
            this.room.status = 'CLOSED';

            // Log activity
            this.logActivity({
                type: 'settings',
                action: 'Room closed',
                details: 'Room was closed by creator',
                userId: this.currentUser.userId,
                userName: this.currentUser.name
            });

            // Clear polling
            if (this.messagePollingInterval) {
                clearInterval(this.messagePollingInterval);
            }

            Notifications.show('Room closed successfully', 'success');

            // Close all modals
            const closeModal = bootstrap.Modal.getInstance(document.getElementById('closeRoomModal'));
            if (closeModal) {
                closeModal.hide();
            }

            const settingsModal = bootstrap.Modal.getInstance(document.getElementById('roomSettingsModal'));
            if (settingsModal) {
                settingsModal.hide();
            }

            // Redirect to lobby after a delay
            setTimeout(() => {
                window.location.href = 'safe-rooms-lobby.html';
            }, 1500);

        } catch (error) {
            console.error('Error closing room:', error);
            Notifications.show('Failed to close room', 'danger');
        }
    }

    showActivityLog() {
        // Load activity log
        this.loadActivityLog();

        // Render activity log
        this.renderActivityLog('all');

        // Show modal
        const modal = new bootstrap.Modal(document.getElementById('activityLogModal'));
        modal.show();
    }

    loadActivityLog() {
        // Try to load from localStorage
        try {
            const stored = localStorage.getItem(`activityLog_${this.roomId}`);
            if (stored) {
                this.activityLog = JSON.parse(stored);
            } else {
                // Generate mock activity log
                this.activityLog = this.generateMockActivityLog();
            }
        } catch (error) {
            console.error('Failed to load activity log:', error);
            this.activityLog = this.generateMockActivityLog();
        }
    }

    generateMockActivityLog() {
        const log = [];
        const baseTime = new Date(this.room.createdAt).getTime();

        // Room created
        log.push({
            id: Utils.generateId(),
            type: 'settings',
            action: 'Room created',
            details: `Room "${this.room.name}" was created`,
            userId: this.participants[0].userId,
            userName: this.participants[0].name,
            timestamp: new Date(baseTime).toISOString()
        });

        // Participants joined
        this.participants.forEach((participant, index) => {
            if (index > 0) {
                log.push({
                    id: Utils.generateId(),
                    type: 'join',
                    action: 'Participant joined',
                    details: `${participant.name} joined the room`,
                    userId: participant.userId,
                    userName: participant.name,
                    timestamp: new Date(baseTime + (index * 300000)).toISOString()
                });
            }
        });

        // Some moderation events
        if (this.moderationHistory.length > 0) {
            this.moderationHistory.forEach(event => {
                log.push({
                    id: Utils.generateId(),
                    type: 'moderation',
                    action: `Message ${event.status.toLowerCase()}`,
                    details: event.reason,
                    userId: this.currentUser.userId,
                    userName: this.currentUser.name,
                    timestamp: event.timestamp
                });
            });
        }

        // Sort by timestamp
        log.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

        return log;
    }

    logActivity(activity) {
        const logEntry = {
            id: Utils.generateId(),
            ...activity,
            timestamp: new Date().toISOString()
        };

        if (!this.activityLog) {
            this.activityLog = [];
        }

        this.activityLog.unshift(logEntry);

        // Keep only last 100 entries
        if (this.activityLog.length > 100) {
            this.activityLog = this.activityLog.slice(0, 100);
        }

        // Save to localStorage
        try {
            localStorage.setItem(
                `activityLog_${this.roomId}`,
                JSON.stringify(this.activityLog)
            );
        } catch (error) {
            console.error('Failed to save activity log:', error);
        }
    }

    renderActivityLog(filter = 'all') {
        const container = document.getElementById('activityLogList');
        const emptyState = document.getElementById('emptyActivityLog');

        // Filter activities
        let filteredLog = this.activityLog;
        if (filter !== 'all') {
            filteredLog = this.activityLog.filter(activity => activity.type === filter);
        }

        if (filteredLog.length === 0) {
            container.style.display = 'none';
            emptyState.style.display = 'block';
            return;
        }

        container.style.display = 'block';
        emptyState.style.display = 'none';
        container.innerHTML = '';

        filteredLog.forEach(activity => {
            const div = document.createElement('div');
            div.className = 'glass-card p-3 mb-2';

            const iconMap = {
                'join': 'person-plus',
                'leave': 'person-dash',
                'moderation': 'shield-check',
                'settings': 'gear'
            };

            const colorMap = {
                'join': 'success',
                'leave': 'warning',
                'moderation': 'danger',
                'settings': 'info'
            };

            const icon = iconMap[activity.type] || 'circle';
            const color = colorMap[activity.type] || 'secondary';

            div.innerHTML = `
                <div class="d-flex gap-3">
                    <div class="flex-shrink-0">
                        <div class="activity-icon ${color}">
                            <i class="bi bi-${icon}"></i>
                        </div>
                    </div>
                    <div class="flex-grow-1">
                        <div class="d-flex justify-content-between align-items-start mb-1">
                            <strong class="small">${Utils.escapeHtml(activity.action)}</strong>
                            <small class="text-muted">${Utils.formatDateTime(activity.timestamp)}</small>
                        </div>
                        <p class="text-muted small mb-1">${Utils.escapeHtml(activity.details)}</p>
                        <small class="text-muted" style="font-size: 0.7rem;">
                            <i class="bi bi-person me-1"></i>${Utils.escapeHtml(activity.userName)}
                        </small>
                    </div>
                </div>
            `;

            container.appendChild(div);
        });
    }

    filterActivityLog(filter) {
        // Update active button
        document.querySelectorAll('[data-filter]').forEach(btn => {
            btn.classList.remove('active');
        });
        document.querySelector(`[data-filter="${filter}"]`).classList.add('active');

        // Render filtered log
        this.renderActivityLog(filter);
    }

    exportActivityLog() {
        try {
            // Create CSV content
            let csv = 'Timestamp,Type,Action,Details,User\n';
            
            this.activityLog.forEach(activity => {
                const row = [
                    Utils.formatDateTime(activity.timestamp),
                    activity.type,
                    activity.action,
                    activity.details.replace(/,/g, ';'),
                    activity.userName
                ].join(',');
                csv += row + '\n';
            });

            // Create blob and download
            const blob = new Blob([csv], { type: 'text/csv' });
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `room_${this.roomId}_activity_log_${Date.now()}.csv`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            window.URL.revokeObjectURL(url);

            Notifications.show('Activity log exported', 'success');

        } catch (error) {
            console.error('Error exporting activity log:', error);
            Notifications.show('Failed to export log', 'danger');
        }
    }
}

// Initialize when DOM is loaded
let safeRoomsChatInstance;
document.addEventListener('DOMContentLoaded', () => {
    safeRoomsChatInstance = new SafeRoomsChat();
});
