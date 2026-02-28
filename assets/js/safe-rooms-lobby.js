/**
 * PREE AI - Safe Rooms Lobby
 * Handles room listing, creation, search, and filtering
 */

class SafeRoomsLobby {
    constructor() {
        this.rooms = [];
        this.filteredRooms = [];
        this.currentUser = this.getCurrentUser();
        this.selectedRoom = null;
        
        this.init();
    }

    init() {
        this.loadRooms();
        this.attachEventListeners();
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
        // Create room button
        document.getElementById('createRoomBtn').addEventListener('click', () => {
            this.showCreateRoomModal();
        });

        // Confirm create room
        document.getElementById('confirmCreateRoom').addEventListener('click', () => {
            this.createRoom();
        });

        // Search input
        document.getElementById('searchInput').addEventListener('input', 
            Utils.debounce(() => this.filterRooms(), 300)
        );

        // Status filter
        document.getElementById('statusFilter').addEventListener('change', () => {
            this.filterRooms();
        });

        // Topic filter
        document.getElementById('topicFilter').addEventListener('change', () => {
            this.filterRooms();
        });

        // Join room from details modal
        document.getElementById('joinRoomFromDetails').addEventListener('click', () => {
            if (this.selectedRoom) {
                this.joinRoom(this.selectedRoom.roomId);
            }
        });
    }

    async loadRooms() {
        try {
            // Show loading state
            document.getElementById('loadingState').style.display = 'block';
            document.getElementById('emptyState').style.display = 'none';
            document.getElementById('roomsGrid').style.display = 'none';

            // Simulate API call
            await MockAPI.delay(800);
            
            // Generate mock rooms
            this.rooms = this.generateMockRooms(12);
            this.filteredRooms = [...this.rooms];
            
            // Update UI
            this.updateStats();
            this.renderRooms();
            
            // Hide loading, show content
            document.getElementById('loadingState').style.display = 'none';
            
            if (this.filteredRooms.length === 0) {
                document.getElementById('emptyState').style.display = 'block';
            } else {
                document.getElementById('roomsGrid').style.display = 'flex';
            }
            
        } catch (error) {
            console.error('Error loading rooms:', error);
            Notifications.show('Failed to load rooms', 'danger');
        }
    }

    generateMockRooms(count) {
        const topics = ['mathematics', 'physics', 'chemistry', 'biology', 'programming', 'literature', 'history'];
        const topicNames = {
            'mathematics': 'Mathematics',
            'physics': 'Physics',
            'chemistry': 'Chemistry',
            'biology': 'Biology',
            'programming': 'Programming',
            'literature': 'Literature',
            'history': 'History'
        };
        
        const roomNames = {
            'mathematics': ['Calculus Study Group', 'Algebra Help', 'Geometry Problems', 'Statistics Discussion'],
            'physics': ['Mechanics Review', 'Quantum Physics', 'Thermodynamics Help', 'Electromagnetism Study'],
            'chemistry': ['Organic Chemistry', 'Chemical Reactions', 'Periodic Table', 'Lab Prep'],
            'biology': ['Cell Biology', 'Genetics Study', 'Ecology Discussion', 'Human Anatomy'],
            'programming': ['Python Basics', 'Algorithm Practice', 'Web Development', 'Data Structures'],
            'literature': ['Shakespeare Analysis', 'Poetry Discussion', 'Novel Study', 'Essay Writing'],
            'history': ['World War II', 'Ancient Civilizations', 'American History', 'Renaissance Era']
        };

        const rooms = [];
        
        for (let i = 0; i < count; i++) {
            const topic = topics[Math.floor(Math.random() * topics.length)];
            const names = roomNames[topic];
            const name = names[Math.floor(Math.random() * names.length)];
            const maxParticipants = [3, 5, 8, 10][Math.floor(Math.random() * 4)];
            const currentParticipants = Math.floor(Math.random() * maxParticipants);
            const status = currentParticipants < maxParticipants && Math.random() > 0.2 ? 'ACTIVE' : 'CLOSED';
            const isCreator = Math.random() > 0.7;
            const isParticipant = isCreator || Math.random() > 0.6;
            
            const createdDate = new Date();
            createdDate.setHours(createdDate.getHours() - Math.floor(Math.random() * 48));
            
            rooms.push({
                roomId: 'room_' + Utils.generateId(),
                name: name,
                topic: topic,
                topicName: topicNames[topic],
                description: `Collaborative study session for ${topicNames[topic]}. Share hints and guiding questions to help each other learn.`,
                creatorId: isCreator ? this.currentUser.userId : 'user_' + Math.random(),
                creatorName: isCreator ? this.currentUser.name : this.getRandomName(),
                maxParticipants: maxParticipants,
                currentParticipants: currentParticipants,
                participants: this.generateParticipants(currentParticipants, isParticipant),
                status: status,
                createdAt: createdDate.toISOString(),
                lastActivity: new Date(createdDate.getTime() + Math.random() * 3600000).toISOString(),
                messageCount: Math.floor(Math.random() * 50),
                isCreator: isCreator,
                isParticipant: isParticipant
            });
        }
        
        // Sort by last activity (most recent first)
        rooms.sort((a, b) => new Date(b.lastActivity) - new Date(a.lastActivity));
        
        return rooms;
    }

    generateParticipants(count, includeCurrentUser) {
        const participants = [];
        const names = ['Emma Wilson', 'Liam Brown', 'Olivia Davis', 'Noah Miller', 'Ava Garcia', 'Ethan Martinez', 'Sophia Rodriguez', 'Mason Anderson'];
        
        if (includeCurrentUser && count > 0) {
            participants.push({
                userId: this.currentUser.userId,
                name: this.currentUser.name,
                isOnline: true
            });
            count--;
        }
        
        for (let i = 0; i < count; i++) {
            participants.push({
                userId: 'user_' + Utils.generateId(),
                name: names[Math.floor(Math.random() * names.length)],
                isOnline: Math.random() > 0.3
            });
        }
        
        return participants;
    }

    getRandomName() {
        const names = ['Emma Wilson', 'Liam Brown', 'Olivia Davis', 'Noah Miller', 'Ava Garcia', 'Ethan Martinez', 'Sophia Rodriguez', 'Mason Anderson'];
        return names[Math.floor(Math.random() * names.length)];
    }

    updateStats() {
        const activeRooms = this.rooms.filter(r => r.status === 'ACTIVE').length;
        const totalParticipants = this.rooms.reduce((sum, r) => sum + r.currentParticipants, 0);
        const myRooms = this.rooms.filter(r => r.isParticipant).length;
        const recentActivity = this.rooms.filter(r => {
            const lastActivity = new Date(r.lastActivity);
            const hourAgo = new Date(Date.now() - 3600000);
            return lastActivity > hourAgo;
        }).length;

        document.getElementById('activeRoomsCount').textContent = activeRooms;
        document.getElementById('totalParticipantsCount').textContent = totalParticipants;
        document.getElementById('myRoomsCount').textContent = myRooms;
        document.getElementById('recentActivityCount').textContent = recentActivity;
    }

    filterRooms() {
        const searchTerm = document.getElementById('searchInput').value.toLowerCase();
        const statusFilter = document.getElementById('statusFilter').value;
        const topicFilter = document.getElementById('topicFilter').value;

        this.filteredRooms = this.rooms.filter(room => {
            // Search filter
            const matchesSearch = searchTerm === '' || 
                room.name.toLowerCase().includes(searchTerm) ||
                room.topicName.toLowerCase().includes(searchTerm) ||
                room.description.toLowerCase().includes(searchTerm);

            // Status filter
            const matchesStatus = statusFilter === 'all' || 
                (statusFilter === 'active' && room.status === 'ACTIVE') ||
                (statusFilter === 'closed' && room.status === 'CLOSED');

            // Topic filter
            const matchesTopic = topicFilter === 'all' || room.topic === topicFilter;

            return matchesSearch && matchesStatus && matchesTopic;
        });

        this.renderRooms();
    }

    renderRooms() {
        const grid = document.getElementById('roomsGrid');
        const emptyState = document.getElementById('emptyState');

        if (this.filteredRooms.length === 0) {
            grid.style.display = 'none';
            emptyState.style.display = 'block';
            return;
        }

        grid.style.display = 'flex';
        emptyState.style.display = 'none';
        grid.innerHTML = '';

        this.filteredRooms.forEach(room => {
            const card = this.createRoomCard(room);
            grid.appendChild(card);
        });
    }

    createRoomCard(room) {
        const col = document.createElement('div');
        col.className = 'col-md-6 col-lg-4';

        const isFull = room.currentParticipants >= room.maxParticipants;
        const statusClass = room.status === 'ACTIVE' ? 'success' : 'secondary';
        const statusIcon = room.status === 'ACTIVE' ? 'door-open' : 'door-closed';
        
        col.innerHTML = `
            <div class="glass-card p-4 h-100 room-card" data-room-id="${room.roomId}">
                <div class="d-flex justify-content-between align-items-start mb-3">
                    <div class="flex-grow-1">
                        <div class="d-flex align-items-center gap-2 mb-2">
                            <span class="badge-glass ${statusClass}">
                                <i class="bi bi-${statusIcon} me-1"></i>${room.status}
                            </span>
                            ${room.isCreator ? '<span class="badge-glass warning"><i class="bi bi-star-fill me-1"></i>Creator</span>' : ''}
                            ${room.isParticipant && !room.isCreator ? '<span class="badge-glass info"><i class="bi bi-person-check me-1"></i>Joined</span>' : ''}
                        </div>
                        <h5 class="mb-1">${Utils.escapeHtml(room.name)}</h5>
                        <p class="text-muted small mb-0">
                            <i class="bi bi-tag me-1"></i>${room.topicName}
                        </p>
                    </div>
                </div>

                <p class="text-secondary small mb-3">${Utils.truncateText(room.description, 100)}</p>

                <div class="d-flex align-items-center justify-content-between mb-3">
                    <div class="d-flex align-items-center gap-3">
                        <div class="text-center">
                            <i class="bi bi-people fs-5 text-primary"></i>
                            <div class="small text-muted">${room.currentParticipants}/${room.maxParticipants}</div>
                        </div>
                        <div class="text-center">
                            <i class="bi bi-chat-dots fs-5 text-success"></i>
                            <div class="small text-muted">${room.messageCount}</div>
                        </div>
                    </div>
                    <div class="text-end">
                        <div class="small text-muted">
                            <i class="bi bi-clock me-1"></i>${Utils.formatRelativeTime(room.lastActivity)}
                        </div>
                    </div>
                </div>

                <div class="d-flex align-items-center justify-content-between mb-3">
                    <div class="small text-muted">
                        <i class="bi bi-person me-1"></i>by ${Utils.escapeHtml(room.creatorName)}
                    </div>
                </div>

                <div class="d-flex gap-2">
                    <button class="btn btn-sm btn-secondary-glass flex-grow-1 view-details-btn">
                        <i class="bi bi-info-circle me-1"></i>Details
                    </button>
                    ${this.getJoinButton(room)}
                </div>
            </div>
        `;

        // Attach event listeners
        const viewDetailsBtn = col.querySelector('.view-details-btn');
        viewDetailsBtn.addEventListener('click', () => this.showRoomDetails(room));

        const joinBtn = col.querySelector('.join-room-btn');
        if (joinBtn) {
            joinBtn.addEventListener('click', () => this.joinRoom(room.roomId));
        }

        return col;
    }

    getJoinButton(room) {
        if (room.isParticipant) {
            return `
                <button class="btn btn-sm btn-success-glass flex-grow-1 join-room-btn">
                    <i class="bi bi-box-arrow-in-right me-1"></i>Enter
                </button>
            `;
        }

        if (room.status === 'CLOSED' || room.currentParticipants >= room.maxParticipants) {
            return `
                <button class="btn btn-sm btn-secondary-glass flex-grow-1" disabled>
                    <i class="bi bi-lock me-1"></i>Full
                </button>
            `;
        }

        return `
            <button class="btn btn-sm btn-primary-glass flex-grow-1 join-room-btn">
                <i class="bi bi-box-arrow-in-right me-1"></i>Join
            </button>
        `;
    }

    showCreateRoomModal() {
        const modal = new bootstrap.Modal(document.getElementById('createRoomModal'));
        
        // Reset form
        document.getElementById('createRoomForm').reset();
        
        modal.show();
    }

    async createRoom() {
        const form = document.getElementById('createRoomForm');
        
        if (!form.checkValidity()) {
            form.reportValidity();
            return;
        }

        const topic = document.getElementById('roomTopic').value;
        const name = document.getElementById('roomName').value;
        const description = document.getElementById('roomDescription').value;
        const maxParticipants = parseInt(document.getElementById('maxParticipants').value);

        try {
            // Show loading state
            const btn = document.getElementById('confirmCreateRoom');
            const originalText = btn.innerHTML;
            btn.disabled = true;
            btn.innerHTML = '<span class="spinner-border spinner-border-sm me-2"></span>Creating...';

            // Simulate API call
            await MockAPI.delay(1000);

            // Create new room
            const newRoom = {
                roomId: 'room_' + Utils.generateId(),
                name: name,
                topic: topic,
                topicName: this.getTopicName(topic),
                description: description || `Collaborative study session for ${this.getTopicName(topic)}`,
                creatorId: this.currentUser.userId,
                creatorName: this.currentUser.name,
                maxParticipants: maxParticipants,
                currentParticipants: 1,
                participants: [{
                    userId: this.currentUser.userId,
                    name: this.currentUser.name,
                    isOnline: true
                }],
                status: 'ACTIVE',
                createdAt: new Date().toISOString(),
                lastActivity: new Date().toISOString(),
                messageCount: 0,
                isCreator: true,
                isParticipant: true
            };

            // Add to rooms list
            this.rooms.unshift(newRoom);
            this.filterRooms();
            this.updateStats();

            // Close modal
            const modal = bootstrap.Modal.getInstance(document.getElementById('createRoomModal'));
            modal.hide();

            // Show success message
            Notifications.show('Room created successfully!', 'success');

            // Redirect to room
            setTimeout(() => {
                window.location.href = `safe-rooms-chat.html?roomId=${newRoom.roomId}`;
            }, 1000);

        } catch (error) {
            console.error('Error creating room:', error);
            Notifications.show('Failed to create room', 'danger');
        } finally {
            // Reset button
            const btn = document.getElementById('confirmCreateRoom');
            btn.disabled = false;
            btn.innerHTML = '<i class="bi bi-plus-circle me-2"></i>Create Room';
        }
    }

    getTopicName(topic) {
        const topicNames = {
            'mathematics': 'Mathematics',
            'physics': 'Physics',
            'chemistry': 'Chemistry',
            'biology': 'Biology',
            'programming': 'Programming',
            'literature': 'Literature',
            'history': 'History',
            'other': 'Other'
        };
        return topicNames[topic] || topic;
    }

    showRoomDetails(room) {
        this.selectedRoom = room;
        
        const content = document.getElementById('roomDetailsContent');
        const isFull = room.currentParticipants >= room.maxParticipants;
        
        content.innerHTML = `
            <div class="row g-4">
                <div class="col-12">
                    <div class="d-flex align-items-center gap-3 mb-3">
                        <div class="stat-card-icon primary">
                            <i class="bi bi-door-open"></i>
                        </div>
                        <div>
                            <h4 class="mb-1">${Utils.escapeHtml(room.name)}</h4>
                            <div class="d-flex gap-2">
                                <span class="badge-glass ${room.status === 'ACTIVE' ? 'success' : 'secondary'}">
                                    ${room.status}
                                </span>
                                <span class="badge-glass info">
                                    <i class="bi bi-tag me-1"></i>${room.topicName}
                                </span>
                            </div>
                        </div>
                    </div>
                </div>

                <div class="col-md-6">
                    <div class="glass-card p-3">
                        <div class="small text-muted mb-1">Created By</div>
                        <div class="d-flex align-items-center gap-2">
                            <i class="bi bi-person-circle fs-4 text-primary"></i>
                            <strong>${Utils.escapeHtml(room.creatorName)}</strong>
                        </div>
                    </div>
                </div>

                <div class="col-md-6">
                    <div class="glass-card p-3">
                        <div class="small text-muted mb-1">Created</div>
                        <div>
                            <i class="bi bi-clock me-1"></i>
                            ${Utils.formatRelativeTime(room.createdAt)}
                        </div>
                    </div>
                </div>

                <div class="col-md-4">
                    <div class="glass-card p-3 text-center">
                        <i class="bi bi-people fs-3 text-primary mb-2 d-block"></i>
                        <div class="h4 mb-0">${room.currentParticipants}/${room.maxParticipants}</div>
                        <div class="small text-muted">Participants</div>
                    </div>
                </div>

                <div class="col-md-4">
                    <div class="glass-card p-3 text-center">
                        <i class="bi bi-chat-dots fs-3 text-success mb-2 d-block"></i>
                        <div class="h4 mb-0">${room.messageCount}</div>
                        <div class="small text-muted">Messages</div>
                    </div>
                </div>

                <div class="col-md-4">
                    <div class="glass-card p-3 text-center">
                        <i class="bi bi-clock-history fs-3 text-warning mb-2 d-block"></i>
                        <div class="h6 mb-0">${Utils.formatRelativeTime(room.lastActivity)}</div>
                        <div class="small text-muted">Last Activity</div>
                    </div>
                </div>

                <div class="col-12">
                    <div class="glass-card p-3">
                        <div class="small text-muted mb-2">Description</div>
                        <p class="mb-0">${Utils.escapeHtml(room.description)}</p>
                    </div>
                </div>

                <div class="col-12">
                    <div class="glass-card p-3">
                        <div class="small text-muted mb-3">
                            <i class="bi bi-people me-1"></i>Participants (${room.participants.length})
                        </div>
                        <div class="d-flex flex-wrap gap-2">
                            ${room.participants.map(p => `
                                <div class="badge-glass ${p.isOnline ? 'success' : 'secondary'}">
                                    <i class="bi bi-circle-fill me-1" style="font-size: 0.5rem;"></i>
                                    ${Utils.escapeHtml(p.name)}
                                </div>
                            `).join('')}
                        </div>
                    </div>
                </div>

                ${!room.isParticipant && (room.status === 'CLOSED' || isFull) ? `
                    <div class="col-12">
                        <div class="alert alert-warning glass-card border-0 mb-0">
                            <i class="bi bi-exclamation-triangle me-2"></i>
                            This room is ${room.status === 'CLOSED' ? 'closed' : 'full'} and cannot accept new participants.
                        </div>
                    </div>
                ` : ''}

                <div class="col-12">
                    <div class="alert alert-info glass-card border-0 mb-0">
                        <i class="bi bi-shield-check me-2"></i>
                        <strong>AI Moderation:</strong> All messages are monitored to ensure academic integrity. Share hints and guiding questions, not direct answers.
                    </div>
                </div>
            </div>
        `;

        // Update join button state
        const joinBtn = document.getElementById('joinRoomFromDetails');
        if (room.isParticipant) {
            joinBtn.innerHTML = '<i class="bi bi-box-arrow-in-right me-2"></i>Enter Room';
            joinBtn.disabled = false;
        } else if (room.status === 'CLOSED' || isFull) {
            joinBtn.innerHTML = '<i class="bi bi-lock me-2"></i>Room Full';
            joinBtn.disabled = true;
        } else {
            joinBtn.innerHTML = '<i class="bi bi-box-arrow-in-right me-2"></i>Join Room';
            joinBtn.disabled = false;
        }

        const modal = new bootstrap.Modal(document.getElementById('roomDetailsModal'));
        modal.show();
    }

    async joinRoom(roomId) {
        const room = this.rooms.find(r => r.roomId === roomId);
        
        if (!room) {
            Notifications.show('Room not found', 'danger');
            return;
        }

        if (room.isParticipant) {
            // Already a participant, just enter
            Notifications.show('Entering room...', 'info');
            setTimeout(() => {
                window.location.href = `safe-rooms-chat.html?roomId=${roomId}`;
            }, 500);
            return;
        }

        if (room.currentParticipants >= room.maxParticipants) {
            Notifications.show('Room is full', 'warning');
            return;
        }

        try {
            // Simulate API call
            await MockAPI.delay(800);

            // Add current user to participants
            room.participants.push({
                userId: this.currentUser.userId,
                name: this.currentUser.name,
                isOnline: true
            });
            room.currentParticipants++;
            room.isParticipant = true;

            // Update UI
            this.filterRooms();
            this.updateStats();

            // Close modals
            const detailsModal = bootstrap.Modal.getInstance(document.getElementById('roomDetailsModal'));
            if (detailsModal) {
                detailsModal.hide();
            }

            // Show success and redirect
            Notifications.show('Joined room successfully!', 'success');
            setTimeout(() => {
                window.location.href = `safe-rooms-chat.html?roomId=${roomId}`;
            }, 1000);

        } catch (error) {
            console.error('Error joining room:', error);
            Notifications.show('Failed to join room', 'danger');
        }
    }
}

// Initialize when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    new SafeRoomsLobby();
});
