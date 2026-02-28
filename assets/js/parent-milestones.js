// Parent Milestones JavaScript
// Handles milestone notification display with filtering, celebration animations, and sharing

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

const mockMilestones = [
    { 
        id: 1, 
        type: 'MASTERY', 
        title: 'Algebra Mastery Achieved', 
        description: 'Reached 85% mastery in Algebra - demonstrating strong understanding of quadratic equations, polynomials, and factoring',
        subject: 'Mathematics',
        timestamp: new Date(Date.now() - 2 * 60 * 60 * 1000), // 2 hours ago
        icon: 'trophy',
        color: 'success',
        studentId: 'child-1'
    },
    { 
        id: 2, 
        type: 'STREAK', 
        title: '7-Day Study Streak', 
        description: 'Maintained consistent study habits for a week - showing dedication and discipline',
        subject: 'General',
        timestamp: new Date(Date.now() - 24 * 60 * 60 * 1000), // 1 day ago
        icon: 'fire',
        color: 'warning',
        studentId: 'child-1'
    },
    { 
        id: 3, 
        type: 'ACHIEVEMENT', 
        title: 'Perfect Assignment Score', 
        description: 'Scored 100% on Physics Lab Report - excellent experimental design and analysis',
        subject: 'Physics',
        timestamp: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000), // 3 days ago
        icon: 'star',
        color: 'primary',
        studentId: 'child-1'
    },
    { 
        id: 4, 
        type: 'MASTERY', 
        title: 'Chemistry Mastery Achieved', 
        description: 'Reached 90% mastery in Chemistry - exceptional understanding of chemical reactions and bonding',
        subject: 'Chemistry',
        timestamp: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000), // 5 days ago
        icon: 'trophy',
        color: 'success',
        studentId: 'child-1'
    },
    { 
        id: 5, 
        type: 'ACHIEVEMENT', 
        title: 'Outstanding Essay', 
        description: 'Received highest grade in class for English Literature essay on Shakespeare',
        subject: 'English',
        timestamp: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000), // 7 days ago
        icon: 'star',
        color: 'primary',
        studentId: 'child-1'
    },
    { 
        id: 6, 
        type: 'STREAK', 
        title: '14-Day Study Streak', 
        description: 'Two weeks of consistent learning - building strong study habits',
        subject: 'General',
        timestamp: new Date(Date.now() - 14 * 24 * 60 * 60 * 1000), // 14 days ago
        icon: 'fire',
        color: 'warning',
        studentId: 'child-1'
    },
    { 
        id: 7, 
        type: 'MASTERY', 
        title: 'Biology Mastery Achieved', 
        description: 'Reached 88% mastery in Biology - strong grasp of cellular processes and genetics',
        subject: 'Biology',
        timestamp: new Date(Date.now() - 20 * 24 * 60 * 60 * 1000), // 20 days ago
        icon: 'trophy',
        color: 'success',
        studentId: 'child-1'
    },
    { 
        id: 8, 
        type: 'ACHIEVEMENT', 
        title: 'Coding Challenge Winner', 
        description: 'Won first place in school coding competition with innovative algorithm',
        subject: 'Computer Science',
        timestamp: new Date(Date.now() - 25 * 24 * 60 * 60 * 1000), // 25 days ago
        icon: 'star',
        color: 'primary',
        studentId: 'child-1'
    },
    { 
        id: 9, 
        type: 'STREAK', 
        title: '30-Day Study Streak', 
        description: 'One month of dedicated learning - exceptional commitment to education',
        subject: 'General',
        timestamp: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000), // 30 days ago
        icon: 'fire',
        color: 'warning',
        studentId: 'child-1'
    },
    { 
        id: 10, 
        type: 'MASTERY', 
        title: 'History Mastery Achieved', 
        description: 'Reached 82% mastery in World History - comprehensive understanding of historical events',
        subject: 'History',
        timestamp: new Date(Date.now() - 45 * 24 * 60 * 60 * 1000), // 45 days ago
        icon: 'trophy',
        color: 'success',
        studentId: 'child-1'
    }
];

// State
let currentChild = null;
let filteredMilestones = [];
let currentFilters = {
    type: 'all',
    subject: 'all',
    dateRange: 'all'
};
let sortOrder = 'newest'; // 'newest' or 'oldest'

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
    // Filter controls
    document.getElementById('filterType')?.addEventListener('change', function() {
        currentFilters.type = this.value;
        applyFilters();
    });
    
    document.getElementById('filterSubject')?.addEventListener('change', function() {
        currentFilters.subject = this.value;
        applyFilters();
    });
    
    document.getElementById('filterDateRange')?.addEventListener('change', function() {
        currentFilters.dateRange = this.value;
        applyFilters();
    });
    
    // Reset filters
    document.getElementById('resetFiltersBtn')?.addEventListener('click', resetFilters);
    
    // Sort controls
    document.getElementById('sortNewestBtn')?.addEventListener('click', function() {
        sortOrder = 'newest';
        this.classList.add('active');
        document.getElementById('sortOldestBtn')?.classList.remove('active');
        renderMilestones();
    });
    
    document.getElementById('sortOldestBtn')?.addEventListener('click', function() {
        sortOrder = 'oldest';
        this.classList.add('active');
        document.getElementById('sortNewestBtn')?.classList.remove('active');
        renderMilestones();
    });
    
    // Share buttons
    document.getElementById('shareTwitterBtn')?.addEventListener('click', () => shareToTwitter());
    document.getElementById('shareFacebookBtn')?.addEventListener('click', () => shareToFacebook());
    document.getElementById('shareLinkedInBtn')?.addEventListener('click', () => shareToLinkedIn());
    document.getElementById('copyLinkBtn')?.addEventListener('click', () => copyShareLink());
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
    
    // Load child's milestones
    loadMilestones();
}

function loadMilestones() {
    if (!currentChild) return;
    
    // Filter milestones for current child
    const childMilestones = mockMilestones.filter(m => m.studentId === currentChild.id);
    
    // Populate subject filter
    populateSubjectFilter(childMilestones);
    
    // Apply filters
    filteredMilestones = childMilestones;
    applyFilters();
    
    // Update statistics
    updateStatistics(childMilestones);
}

function populateSubjectFilter(milestones) {
    const subjects = [...new Set(milestones.map(m => m.subject))].sort();
    const filterSubject = document.getElementById('filterSubject');
    
    if (!filterSubject) return;
    
    // Keep "All Subjects" option and add unique subjects
    filterSubject.innerHTML = '<option value="all">All Subjects</option>' + 
        subjects.map(subject => `<option value="${subject}">${subject}</option>`).join('');
}

function applyFilters() {
    if (!currentChild) return;
    
    let milestones = mockMilestones.filter(m => m.studentId === currentChild.id);
    
    // Filter by type
    if (currentFilters.type !== 'all') {
        milestones = milestones.filter(m => m.type === currentFilters.type);
    }
    
    // Filter by subject
    if (currentFilters.subject !== 'all') {
        milestones = milestones.filter(m => m.subject === currentFilters.subject);
    }
    
    // Filter by date range
    if (currentFilters.dateRange !== 'all') {
        const now = new Date();
        milestones = milestones.filter(m => {
            const daysDiff = Math.floor((now - m.timestamp) / (1000 * 60 * 60 * 24));
            
            switch (currentFilters.dateRange) {
                case 'today':
                    return daysDiff === 0;
                case 'week':
                    return daysDiff <= 7;
                case 'month':
                    return daysDiff <= 30;
                case 'semester':
                    return daysDiff <= 120;
                default:
                    return true;
            }
        });
    }
    
    filteredMilestones = milestones;
    renderMilestones();
}

function resetFilters() {
    currentFilters = {
        type: 'all',
        subject: 'all',
        dateRange: 'all'
    };
    
    document.getElementById('filterType').value = 'all';
    document.getElementById('filterSubject').value = 'all';
    document.getElementById('filterDateRange').value = 'all';
    
    applyFilters();
}

function renderMilestones() {
    const milestoneFeed = document.getElementById('milestoneFeed');
    const noMilestonesMessage = document.getElementById('noMilestonesMessage');
    
    if (!milestoneFeed) return;
    
    // Sort milestones
    const sortedMilestones = [...filteredMilestones].sort((a, b) => {
        return sortOrder === 'newest' 
            ? b.timestamp - a.timestamp 
            : a.timestamp - b.timestamp;
    });
    
    if (sortedMilestones.length === 0) {
        milestoneFeed.style.display = 'none';
        noMilestonesMessage.style.display = 'block';
        return;
    }
    
    milestoneFeed.style.display = 'block';
    noMilestonesMessage.style.display = 'none';
    
    milestoneFeed.innerHTML = sortedMilestones.map(milestone => `
        <div class="milestone-card ${milestone.color}" data-milestone-id="${milestone.id}">
            <div class="milestone-card-icon">
                <i class="bi bi-${milestone.icon}"></i>
            </div>
            <div class="milestone-card-content">
                <div class="milestone-card-header">
                    <h5 class="milestone-card-title">${milestone.title}</h5>
                    <span class="milestone-card-badge badge-${milestone.type.toLowerCase()}">${milestone.type}</span>
                </div>
                <p class="milestone-card-description">${milestone.description}</p>
                <div class="milestone-card-meta">
                    <span class="milestone-card-subject">
                        <i class="bi bi-book me-1"></i>${milestone.subject}
                    </span>
                    <span class="milestone-card-date">
                        <i class="bi bi-calendar3 me-1"></i>${formatDate(milestone.timestamp)}
                    </span>
                </div>
            </div>
            <button class="milestone-card-action" data-milestone-id="${milestone.id}">
                <i class="bi bi-eye"></i>
            </button>
        </div>
    `).join('');
    
    // Add click handlers for milestone cards
    milestoneFeed.querySelectorAll('.milestone-card-action').forEach(btn => {
        btn.addEventListener('click', function() {
            const milestoneId = parseInt(this.dataset.milestoneId);
            showMilestoneDetail(milestoneId);
        });
    });
    
    // Add click handlers for entire card
    milestoneFeed.querySelectorAll('.milestone-card').forEach(card => {
        card.addEventListener('click', function(e) {
            // Don't trigger if clicking the action button
            if (e.target.closest('.milestone-card-action')) return;
            
            const milestoneId = parseInt(this.dataset.milestoneId);
            showMilestoneDetail(milestoneId);
        });
    });
}

function showMilestoneDetail(milestoneId) {
    const milestone = mockMilestones.find(m => m.id === milestoneId);
    if (!milestone) return;
    
    // Update modal content
    document.getElementById('modalMilestoneTitle').textContent = milestone.title;
    document.getElementById('modalMilestoneDescription').textContent = milestone.description;
    document.getElementById('modalMilestoneDate').textContent = formatFullDate(milestone.timestamp);
    document.getElementById('modalMilestoneSubject').textContent = milestone.subject;
    
    // Update celebration icon
    const celebrationIcon = document.getElementById('celebrationIcon');
    celebrationIcon.innerHTML = `<i class="bi bi-${milestone.icon}"></i>`;
    celebrationIcon.className = `celebration-icon ${milestone.color}`;
    
    // Store current milestone for sharing
    window.currentMilestone = milestone;
    
    // Show modal
    const modal = new bootstrap.Modal(document.getElementById('milestoneDetailModal'));
    modal.show();
    
    // Trigger celebration animation
    triggerCelebration();
}

function triggerCelebration() {
    const confettiContainer = document.getElementById('confettiContainer');
    if (!confettiContainer) return;
    
    // Clear existing confetti
    confettiContainer.innerHTML = '';
    
    // Create confetti pieces
    const colors = ['#4CAF50', '#2196F3', '#FF9800', '#9C27B0', '#F44336', '#FFEB3B'];
    const confettiCount = 50;
    
    for (let i = 0; i < confettiCount; i++) {
        const confetti = document.createElement('div');
        confetti.className = 'confetti';
        confetti.style.left = Math.random() * 100 + '%';
        confetti.style.backgroundColor = colors[Math.floor(Math.random() * colors.length)];
        confetti.style.animationDelay = Math.random() * 0.5 + 's';
        confetti.style.animationDuration = (Math.random() * 2 + 2) + 's';
        confettiContainer.appendChild(confetti);
    }
    
    // Add celebration animation to icon
    const celebrationIcon = document.getElementById('celebrationIcon');
    celebrationIcon.classList.add('celebrating');
    
    setTimeout(() => {
        celebrationIcon.classList.remove('celebrating');
    }, 1000);
}

function updateStatistics(milestones) {
    // Total milestones
    document.getElementById('totalMilestones').textContent = milestones.length;
    
    // This month
    const now = new Date();
    const thisMonth = milestones.filter(m => {
        const daysDiff = Math.floor((now - m.timestamp) / (1000 * 60 * 60 * 24));
        return daysDiff <= 30;
    });
    document.getElementById('monthlyMilestones').textContent = thisMonth.length;
    
    // Mastery achievements
    const masteryCount = milestones.filter(m => m.type === 'MASTERY').length;
    document.getElementById('masteryMilestones').textContent = masteryCount;
    
    // Streak achievements
    const streakCount = milestones.filter(m => m.type === 'STREAK').length;
    document.getElementById('streakMilestones').textContent = streakCount;
}

// Share functionality
function shareToTwitter() {
    if (!window.currentMilestone) return;
    
    const milestone = window.currentMilestone;
    const text = `🎉 ${currentChild.name} just achieved: ${milestone.title}! ${milestone.description} #PREEAI #Achievement`;
    const url = `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}`;
    
    window.open(url, '_blank', 'width=600,height=400');
    showNotification('Opening Twitter...', 'info');
}

function shareToFacebook() {
    if (!window.currentMilestone) return;
    
    const milestone = window.currentMilestone;
    const url = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(window.location.href)}&quote=${encodeURIComponent(milestone.title)}`;
    
    window.open(url, '_blank', 'width=600,height=400');
    showNotification('Opening Facebook...', 'info');
}

function shareToLinkedIn() {
    if (!window.currentMilestone) return;
    
    const milestone = window.currentMilestone;
    const url = `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(window.location.href)}`;
    
    window.open(url, '_blank', 'width=600,height=400');
    showNotification('Opening LinkedIn...', 'info');
}

function copyShareLink() {
    if (!window.currentMilestone) return;
    
    const milestone = window.currentMilestone;
    const shareText = `${currentChild.name} achieved: ${milestone.title} - ${milestone.description}`;
    
    // Copy to clipboard
    navigator.clipboard.writeText(shareText).then(() => {
        showNotification('Achievement details copied to clipboard!', 'success');
    }).catch(() => {
        showNotification('Failed to copy to clipboard', 'error');
    });
}

// Utility functions
function formatDate(date) {
    const now = new Date();
    const diffMs = now - date;
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
    
    if (diffDays === 0) return 'Today';
    if (diffDays === 1) return 'Yesterday';
    if (diffDays < 7) return `${diffDays} days ago`;
    if (diffDays < 30) return `${Math.floor(diffDays / 7)} weeks ago`;
    if (diffDays < 365) return `${Math.floor(diffDays / 30)} months ago`;
    
    return date.toLocaleDateString();
}

function formatFullDate(date) {
    return date.toLocaleDateString('en-US', { 
        weekday: 'long', 
        year: 'numeric', 
        month: 'long', 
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
