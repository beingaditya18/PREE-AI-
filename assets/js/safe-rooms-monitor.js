/**
 * PREE AI - Safe Rooms Monitor JavaScript
 * Handles Safe Rooms monitoring, message log viewing, and moderation actions
 */

// Mock data for Safe Rooms
const mockSafeRooms = [
    {
        id: 'room_001',
        topic: 'Calculus - Derivatives',
        topicId: 'topic_calc_001',
        status: 'active',
        createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000),
        participants: [
            { id: 'student_001', name: 'Alice Johnson', avatar: 'AJ', online: true },
            { id: 'student_002', name: 'Bob Smith', avatar: 'BS', online: true },
            { id: 'student_003', name: 'Carol Williams', avatar: 'CW', online: false }
        ],
        messages: [
            {
                id: 'msg_001',
                senderId: 'student_001',
                senderName: 'Alice Johnson',
                content: 'Can someone help me understand the chain rule?',
                timestamp: new Date(Date.now() - 90 * 60 * 1000),
                moderationStatus: 'approved',
                moderationReason: null
            },
            {
                id: 'msg_002',
                senderId: 'student_002',
                senderName: 'Bob Smith',
                content: 'The answer is just d/dx of the outer function times the derivative of the inner function.',
                timestamp: new Date(Date.now() - 85 * 60 * 1000),
                moderationStatus: 'blocked',
                moderationReason: 'Direct answer sharing detected'
            },
            {
                id: 'msg_003',
                senderId: 'student_003',
                senderName: 'Carol Williams',
                content: 'Think about it like peeling an onion - you work from the outside in. What would you differentiate first?',
                timestamp: new Date(Date.now() - 80 * 60 * 1000),
                moderationStatus: 'approved',
                moderationReason: null
            },
            {
                id: 'msg_004',
                senderId: 'student_001',
                senderName: 'Alice Johnson',
                content: 'Oh! So I differentiate the outer function first, then multiply by the derivative of the inner?',
                timestamp: new Date(Date.now() - 75 * 60 * 1000),
                moderationStatus: 'approved',
                moderationReason: null
            },
            {
                id: 'msg_005',
                senderId: 'student_003',
                senderName: 'Carol Williams',
                content: 'Exactly! Try applying that to your problem and see what you get.',
                timestamp: new Date(Date.now() - 70 * 60 * 1000),
                moderationStatus: 'approved',
                moderationReason: null
            }
        ],
        moderationFlags: [
            {
                id: 'flag_001',
                messageId: 'msg_002',
                senderId: 'student_002',
                senderName: 'Bob Smith',
                reason: 'Direct answer sharing detected',
                severity: 'high',
                flaggedAt: new Date(Date.now() - 85 * 60 * 1000),
                reviewed: false,
                reviewedBy: null,
                reviewedAt: null
            }
        ],
        maxParticipants: 10,
        teacherId: 'teacher_001'
    },
    {
        id: 'room_002',
        topic: 'Physics - Newton\'s Laws',
        topicId: 'topic_phys_001',
        status: 'active',
        createdAt: new Date(Date.now() - 1 * 60 * 60 * 1000),
        participants: [
            { id: 'student_004', name: 'David Brown', avatar: 'DB', online: true },
            { id: 'student_005', name: 'Emma Davis', avatar: 'ED', online: true }
        ],
        messages: [
            {
                id: 'msg_006',
                senderId: 'student_004',
                senderName: 'David Brown',
                content: 'I\'m confused about the difference between mass and weight.',
                timestamp: new Date(Date.now() - 50 * 60 * 1000),
                moderationStatus: 'approved',
                moderationReason: null
            },
            {
                id: 'msg_007',
                senderId: 'student_005',
                senderName: 'Emma Davis',
                content: 'Think about what happens when you go to the moon. Does your mass change? Does your weight change?',
                timestamp: new Date(Date.now() - 45 * 60 * 1000),
                moderationStatus: 'approved',
                moderationReason: null
            },
            {
                id: 'msg_008',
                senderId: 'student_004',
                senderName: 'David Brown',
                content: 'Hmm, my mass stays the same but my weight would be different because of gravity?',
                timestamp: new Date(Date.now() - 40 * 60 * 1000),
                moderationStatus: 'approved',
                moderationReason: null
            }
        ],
        moderationFlags: [],
        maxParticipants: 10,
        teacherId: 'teacher_001'
    },
    {
        id: 'room_003',
        topic: 'Chemistry - Balancing Equations',
        topicId: 'topic_chem_001',
        status: 'closed',
        createdAt: new Date(Date.now() - 5 * 60 * 60 * 1000),
        closedAt: new Date(Date.now() - 1 * 60 * 60 * 1000),
        participants: [
            { id: 'student_006', name: 'Frank Miller', avatar: 'FM', online: false },
            { id: 'student_007', name: 'Grace Lee', avatar: 'GL', online: false }
        ],
        messages: [
            {
                id: 'msg_009',
                senderId: 'student_006',
                senderName: 'Frank Miller',
                content: 'How do I balance this equation: H2 + O2 -> H2O?',
                timestamp: new Date(Date.now() - 4 * 60 * 60 * 1000),
                moderationStatus: 'approved',
                moderationReason: null
            },
            {
                id: 'msg_010',
                senderId: 'student_007',
                senderName: 'Grace Lee',
                content: 'Count the atoms on each side. Are they equal?',
                timestamp: new Date(Date.now() - 3.5 * 60 * 60 * 1000),
                moderationStatus: 'approved',
                moderationReason: null
            }
        ],
        moderationFlags: [],
        maxParticipants: 10,
        teacherId: 'teacher_001'
    }
];

// State
let currentRooms = [];
let currentRoom = null;
let messageStreamInterval = null;
let filters = {
    search: '',
    status: 'active',
    flagFilter: 'all',
    sort: 'recent'
};

// Initialize
document.addEventListener('DOMContentLoaded', function() {
    initializeSafeRoomsMonitor();
    setupEventListeners();
    loadRooms();
});

function initializeSafeRoomsMonitor() {
    // Initialize sidebar toggle
    const sidebarToggle = document.getElementById('sidebarToggle');
    const sidebar = document.getElementById('teacherSidebar');
    
    if (sidebarToggle && sidebar) {
        sidebarToggle.addEventListener('click', function() {
            sidebar.classList.toggle('show');
        });
    }
}

function setupEventListeners() {
    // Search and filters
    document.getElementById('roomSearch')?.addEventListener('input', handleFilterChange);
    document.getElementById('statusFilter')?.addEventListener('change', handleFilterChange);
    document.getElementById('flagFilter')?.addEventListener('change', handleFilterChange);
    document.getElementById('sortFilter')?.addEventListener('change', handleFilterChange);
    document.getElementById('refreshBtn')?.addEventListener('click', loadRooms);

    // Modal action buttons
    document.getElementById('sendWarningBtn')?.addEventListener('click', openSendWarningModal);
    document.getElementById('closeRoomBtn')?.addEventListener('click', openCloseRoomModal);
    document.getElementById('confirmSendWarningBtn')?.addEventListener('click', confirmSendWarning);
    document.getElementById('confirmCloseRoomBtn')?.addEventListener('click', confirmCloseRoom);
    document.getElementById('scrollToBottomBtn')?.addEventListener('click', scrollToBottom);

    // Warning recipient change
    document.getElementById('warningRecipient')?.addEventListener('change', function() {
        const specificSelect = document.getElementById('specificStudentSelect');
        if (this.value === 'specific') {
            specificSelect.style.display = 'block';
        } else {
            specificSelect.style.display = 'none';
        }
    });

    // Modal close event - stop real-time updates
    const messageLogModal = document.getElementById('messageLogModal');
    if (messageLogModal) {
        messageLogModal.addEventListener('hidden.bs.modal', function() {
            stopRealTimeUpdates();
        });
    }
}

function handleFilterChange() {
    filters.search = document.getElementById('roomSearch')?.value.toLowerCase() || '';
    filters.status = document.getElementById('statusFilter')?.value || 'active';
    filters.flagFilter = document.getElementById('flagFilter')?.value || 'all';
    filters.sort = document.getElementById('sortFilter')?.value || 'recent';
    
    filterAndDisplayRooms();
}

function loadRooms() {
    currentRooms = [...mockSafeRooms];
    updateSummaryCards();
    filterAndDisplayRooms();
}

function updateSummaryCards() {
    const activeRooms = currentRooms.filter(r => r.status === 'active').length;
    const activeParticipants = currentRooms
        .filter(r => r.status === 'active')
        .reduce((sum, r) => sum + r.participants.filter(p => p.online).length, 0);
    const flaggedMessages = currentRooms
        .reduce((sum, r) => sum + r.moderationFlags.filter(f => !f.reviewed).length, 0);
    const closedToday = currentRooms.filter(r => {
        if (r.status !== 'closed' || !r.closedAt) return false;
        const today = new Date();
        const closedDate = new Date(r.closedAt);
        return closedDate.toDateString() === today.toDateString();
    }).length;

    document.getElementById('activeRoomsCount').textContent = activeRooms;
    document.getElementById('activeParticipantsCount').textContent = activeParticipants;
    document.getElementById('flaggedMessagesCount').textContent = flaggedMessages;
    document.getElementById('closedTodayCount').textContent = closedToday;
}

function filterAndDisplayRooms() {
    let filtered = currentRooms.filter(room => {
        // Search filter
        if (filters.search) {
            const searchLower = filters.search.toLowerCase();
            const participantNames = room.participants.map(p => p.name.toLowerCase()).join(' ');
            if (!room.topic.toLowerCase().includes(searchLower) && 
                !participantNames.includes(searchLower)) {
                return false;
            }
        }

        // Status filter
        if (filters.status !== 'all' && room.status !== filters.status) {
            return false;
        }

        // Flag filter
        if (filters.flagFilter === 'flagged' && room.moderationFlags.length === 0) {
            return false;
        }
        if (filters.flagFilter === 'blocked') {
            const hasBlockedMessages = room.messages.some(m => m.moderationStatus === 'blocked');
            if (!hasBlockedMessages) return false;
        }

        return true;
    });

    // Sort
    filtered.sort((a, b) => {
        switch(filters.sort) {
            case 'participants':
                return b.participants.length - a.participants.length;
            case 'flags':
                return b.moderationFlags.length - a.moderationFlags.length;
            case 'recent':
            default:
                return new Date(b.createdAt) - new Date(a.createdAt);
        }
    });

    displayRooms(filtered);
}

function displayRooms(rooms) {
    const roomsList = document.getElementById('roomsList');
    if (!roomsList) return;

    if (rooms.length === 0) {
        roomsList.innerHTML = `
            <div class="text-center py-5">
                <i class="bi bi-chat-square-dots" style="font-size: 3rem; color: var(--secondary);"></i>
                <p class="text-muted mt-3">No Safe Rooms found</p>
            </div>
        `;
        return;
    }

    roomsList.innerHTML = rooms.map(room => createRoomCard(room)).join('');

    // Add click handlers
    rooms.forEach(room => {
        const card = document.getElementById(`room-${room.id}`);
        if (card) {
            card.addEventListener('click', () => openMessageLogViewer(room));
        }
    });
}

function createRoomCard(room) {
    const statusClass = room.status === 'active' ? 'success' : 'secondary';
    const statusIcon = room.status === 'active' ? 'circle-fill' : 'archive';
    const timeAgo = getTimeAgo(room.createdAt);
    const onlineCount = room.participants.filter(p => p.online).length;
    const flagCount = room.moderationFlags.filter(f => !f.reviewed).length;

    return `
        <div class="room-card" id="room-${room.id}" style="cursor: pointer;">
            <div class="room-card-header">
                <div class="d-flex align-items-start justify-content-between">
                    <div class="flex-grow-1">
                        <div class="d-flex align-items-center mb-2">
                            <div class="room-status-icon ${statusClass}">
                                <i class="bi bi-${statusIcon}"></i>
                            </div>
                            <h6 class="mb-0 ms-2">${room.topic}</h6>
                        </div>
                        <div class="d-flex gap-2 align-items-center flex-wrap">
                            <span class="badge bg-${statusClass}">${room.status.toUpperCase()}</span>
                            <small class="text-muted">
                                <i class="bi bi-clock me-1"></i>${timeAgo}
                            </small>
                            ${room.status === 'active' ? `
                                <small class="text-success">
                                    <i class="bi bi-circle-fill me-1" style="font-size: 0.5rem;"></i>
                                    ${onlineCount} online
                                </small>
                            ` : ''}
                        </div>
                    </div>
                    ${flagCount > 0 ? `
                        <div class="flag-badge">
                            <i class="bi bi-flag-fill"></i>
                            <span>${flagCount}</span>
                        </div>
                    ` : ''}
                </div>
            </div>
            <div class="room-card-body">
                <div class="row g-3">
                    <div class="col-md-6">
                        <div class="room-detail">
                            <i class="bi bi-people me-2"></i>
                            <strong>Participants:</strong> ${room.participants.length}/${room.maxParticipants}
                        </div>
                        <div class="participants-avatars mt-2">
                            ${room.participants.slice(0, 5).map(p => `
                                <img src="https://ui-avatars.com/api/?name=${p.avatar}&background=random" 
                                     class="participant-avatar ${p.online ? 'online' : ''}" 
                                     title="${p.name}${p.online ? ' (online)' : ''}"
                                     alt="${p.name}">
                            `).join('')}
                            ${room.participants.length > 5 ? `
                                <span class="participant-avatar-more">+${room.participants.length - 5}</span>
                            ` : ''}
                        </div>
                    </div>
                    <div class="col-md-6">
                        <div class="room-detail">
                            <i class="bi bi-chat-dots me-2"></i>
                            <strong>Messages:</strong> ${room.messages.length}
                        </div>
                        <div class="room-detail">
                            <i class="bi bi-shield-exclamation me-2"></i>
                            <strong>Blocked:</strong> ${room.messages.filter(m => m.moderationStatus === 'blocked').length}
                        </div>
                    </div>
                </div>
                ${room.moderationFlags.length > 0 ? `
                    <div class="mt-3">
                        <div class="alert alert-warning mb-0 py-2">
                            <i class="bi bi-exclamation-triangle me-2"></i>
                            <small><strong>${room.moderationFlags.length}</strong> moderation flag${room.moderationFlags.length > 1 ? 's' : ''} require${room.moderationFlags.length === 1 ? 's' : ''} review</small>
                        </div>
                    </div>
                ` : ''}
            </div>
            <div class="room-card-footer">
                <button class="btn btn-sm btn-glass" onclick="event.stopPropagation(); openMessageLogViewer(${JSON.stringify(room).replace(/"/g, '&quot;')})">
                    <i class="bi bi-eye me-1"></i> View Messages
                </button>
                ${room.status === 'active' ? `
                    <button class="btn btn-sm btn-glass" onclick="event.stopPropagation(); quickCloseRoom('${room.id}')">
                        <i class="bi bi-x-circle me-1"></i> Close Room
                    </button>
                ` : ''}
            </div>
        </div>
    `;
}

function openMessageLogViewer(room) {
    if (typeof room === 'string') {
        room = JSON.parse(room);
    }
    
    currentRoom = room;
    
    // Populate modal
    document.getElementById('modalRoomTitle').textContent = `${room.topic} - Messages`;
    document.getElementById('modalRoomTopic').textContent = room.topic;
    document.getElementById('modalRoomParticipants').textContent = `${room.participants.length} participants`;
    
    const statusBadge = room.status === 'active' 
        ? '<span class="badge bg-success">Active</span>' 
        : '<span class="badge bg-secondary">Closed</span>';
    document.getElementById('modalRoomStatus').innerHTML = statusBadge;
    
    // Display messages
    displayMessages(room.messages);
    
    // Display moderation flags
    displayModerationFlags(room.moderationFlags);
    
    // Populate warning student dropdown
    populateWarningStudents(room.participants);
    
    // Show/hide live indicator and enable real-time updates for active rooms
    const liveIndicator = document.getElementById('liveIndicator');
    if (room.status === 'active') {
        liveIndicator.style.display = 'inline-block';
        startRealTimeUpdates();
    } else {
        liveIndicator.style.display = 'none';
    }
    
    // Show modal
    const modal = new bootstrap.Modal(document.getElementById('messageLogModal'));
    modal.show();
    
    // Scroll to bottom
    setTimeout(scrollToBottom, 300);
}

function displayMessages(messages) {
    const messageStream = document.getElementById('messageStream');
    if (!messageStream) return;
    
    if (messages.length === 0) {
        messageStream.innerHTML = '<p class="text-muted text-center py-3">No messages yet</p>';
        return;
    }
    
    messageStream.innerHTML = messages.map(msg => {
        const moderationClass = msg.moderationStatus === 'blocked' ? 'blocked' : 
                               msg.moderationStatus === 'flagged' ? 'flagged' : '';
        const timeStr = formatTime(msg.timestamp);
        
        return `
            <div class="message-item ${moderationClass}">
                <div class="message-header">
                    <div class="d-flex align-items-center">
                        <img src="https://ui-avatars.com/api/?name=${msg.senderName.split(' ').map(n => n[0]).join('')}&background=random" 
                             class="message-avatar" 
                             alt="${msg.senderName}">
                        <div class="ms-2">
                            <div class="message-sender">${msg.senderName}</div>
                            <div class="message-time">${timeStr}</div>
                        </div>
                    </div>
                    ${msg.moderationStatus !== 'approved' ? `
                        <div class="moderation-badge ${msg.moderationStatus}">
                            <i class="bi bi-${msg.moderationStatus === 'blocked' ? 'x-circle' : 'flag'}"></i>
                            ${msg.moderationStatus.toUpperCase()}
                        </div>
                    ` : ''}
                </div>
                <div class="message-content">
                    ${msg.content}
                </div>
                ${msg.moderationReason ? `
                    <div class="message-moderation-reason">
                        <i class="bi bi-info-circle me-1"></i>
                        <strong>Reason:</strong> ${msg.moderationReason}
                    </div>
                ` : ''}
            </div>
        `;
    }).join('');
}

function displayModerationFlags(flags) {
    const container = document.getElementById('moderationFlags');
    if (!container) return;
    
    if (flags.length === 0) {
        container.innerHTML = `
            <div class="text-center py-3">
                <i class="bi bi-check-circle text-success" style="font-size: 2rem;"></i>
                <p class="text-muted mt-2">No moderation flags</p>
            </div>
        `;
        return;
    }
    
    container.innerHTML = flags.map(flag => {
        const severityClass = flag.severity === 'high' ? 'danger' : 
                             flag.severity === 'medium' ? 'warning' : 'info';
        const timeAgo = getTimeAgo(flag.flaggedAt);
        
        return `
            <div class="moderation-flag-item ${flag.reviewed ? 'reviewed' : ''}">
                <div class="d-flex align-items-start">
                    <div class="flag-icon ${severityClass}">
                        <i class="bi bi-flag-fill"></i>
                    </div>
                    <div class="flex-grow-1 ms-3">
                        <div class="d-flex justify-content-between align-items-start mb-2">
                            <div>
                                <strong>${flag.senderName}</strong>
                                <span class="badge bg-${severityClass} ms-2">${flag.severity.toUpperCase()}</span>
                                ${flag.reviewed ? '<span class="badge bg-success ms-1">Reviewed</span>' : ''}
                            </div>
                            <small class="text-muted">${timeAgo}</small>
                        </div>
                        <div class="flag-reason mb-2">
                            <i class="bi bi-exclamation-triangle me-1"></i>
                            ${flag.reason}
                        </div>
                        ${flag.reviewed ? `
                            <div class="flag-review-info">
                                <small class="text-muted">
                                    Reviewed by ${flag.reviewedBy} on ${formatDate(flag.reviewedAt)}
                                </small>
                            </div>
                        ` : `
                            <div class="mt-2">
                                <button class="btn btn-sm btn-success" onclick="reviewFlag('${flag.id}')">
                                    <i class="bi bi-check-circle me-1"></i> Mark as Reviewed
                                </button>
                            </div>
                        `}
                    </div>
                </div>
            </div>
        `;
    }).join('');
}

function populateWarningStudents(participants) {
    const select = document.getElementById('warningStudent');
    if (!select) return;
    
    select.innerHTML = participants.map(p => 
        `<option value="${p.id}">${p.name}</option>`
    ).join('');
}

function startRealTimeUpdates() {
    // Simulate real-time message updates every 5 seconds
    messageStreamInterval = setInterval(() => {
        if (currentRoom && currentRoom.status === 'active') {
            // In a real implementation, this would fetch new messages from the server
            // For now, we'll just indicate that updates are happening
            console.log('Checking for new messages...');
        }
    }, 5000);
}

function stopRealTimeUpdates() {
    if (messageStreamInterval) {
        clearInterval(messageStreamInterval);
        messageStreamInterval = null;
    }
}

function scrollToBottom() {
    const messageStream = document.getElementById('messageStream');
    if (messageStream) {
        messageStream.scrollTop = messageStream.scrollHeight;
    }
}

function openSendWarningModal() {
    const modal = new bootstrap.Modal(document.getElementById('sendWarningModal'));
    modal.show();
}

function openCloseRoomModal() {
    const modal = new bootstrap.Modal(document.getElementById('closeRoomConfirmModal'));
    modal.show();
}

function confirmSendWarning() {
    const recipient = document.getElementById('warningRecipient')?.value;
    const message = document.getElementById('warningMessage')?.value;
    const studentId = document.getElementById('warningStudent')?.value;
    
    if (!message || message.trim() === '') {
        showNotification('Please enter a warning message', 'warning');
        return;
    }
    
    const recipientText = recipient === 'all' ? 'all participants' : 
                         currentRoom.participants.find(p => p.id === studentId)?.name || 'selected student';
    
    showNotification(`Warning sent to ${recipientText}`, 'success');
    
    // Close modal
    const modal = bootstrap.Modal.getInstance(document.getElementById('sendWarningModal'));
    if (modal) modal.hide();
    
    // Clear form
    document.getElementById('warningMessage').value = '';
}

function confirmCloseRoom() {
    if (!currentRoom) return;
    
    const reason = document.getElementById('closeReason')?.value || 'No reason provided';
    
    // Update room status
    const roomIndex = currentRooms.findIndex(r => r.id === currentRoom.id);
    if (roomIndex !== -1) {
        currentRooms[roomIndex].status = 'closed';
        currentRooms[roomIndex].closedAt = new Date();
    }
    
    showNotification(`Safe Room "${currentRoom.topic}" has been closed`, 'success');
    
    // Close modals
    const confirmModal = bootstrap.Modal.getInstance(document.getElementById('closeRoomConfirmModal'));
    if (confirmModal) confirmModal.hide();
    
    const messageModal = bootstrap.Modal.getInstance(document.getElementById('messageLogModal'));
    if (messageModal) messageModal.hide();
    
    // Refresh display
    updateSummaryCards();
    filterAndDisplayRooms();
}

function quickCloseRoom(roomId) {
    const room = currentRooms.find(r => r.id === roomId);
    if (!room) return;
    
    if (confirm(`Are you sure you want to close the Safe Room "${room.topic}"?`)) {
        const roomIndex = currentRooms.findIndex(r => r.id === roomId);
        if (roomIndex !== -1) {
            currentRooms[roomIndex].status = 'closed';
            currentRooms[roomIndex].closedAt = new Date();
        }
        
        showNotification(`Safe Room "${room.topic}" has been closed`, 'success');
        updateSummaryCards();
        filterAndDisplayRooms();
    }
}

function reviewFlag(flagId) {
    if (!currentRoom) return;
    
    const flagIndex = currentRoom.moderationFlags.findIndex(f => f.id === flagId);
    if (flagIndex !== -1) {
        currentRoom.moderationFlags[flagIndex].reviewed = true;
        currentRoom.moderationFlags[flagIndex].reviewedBy = 'Teacher';
        currentRoom.moderationFlags[flagIndex].reviewedAt = new Date();
        
        // Update in main array
        const roomIndex = currentRooms.findIndex(r => r.id === currentRoom.id);
        if (roomIndex !== -1) {
            currentRooms[roomIndex] = currentRoom;
        }
        
        displayModerationFlags(currentRoom.moderationFlags);
        showNotification('Flag marked as reviewed', 'success');
        updateSummaryCards();
    }
}

// Helper functions
function getTimeAgo(date) {
    const now = new Date();
    const diff = now - new Date(date);
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const minutes = Math.floor(diff / (1000 * 60));
    
    if (days > 0) return `${days} day${days > 1 ? 's' : ''} ago`;
    if (hours > 0) return `${hours} hour${hours > 1 ? 's' : ''} ago`;
    if (minutes > 0) return `${minutes} minute${minutes > 1 ? 's' : ''} ago`;
    return 'Just now';
}

function formatTime(date) {
    return new Date(date).toLocaleTimeString('en-US', { 
        hour: '2-digit', 
        minute: '2-digit' 
    });
}

function formatDate(date) {
    return new Date(date).toLocaleDateString('en-US', { 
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
        alert(message);
    }
}

// Make functions globally accessible
window.openMessageLogViewer = openMessageLogViewer;
window.quickCloseRoom = quickCloseRoom;
window.reviewFlag = reviewFlag;
