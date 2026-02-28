/**
 * PREE AI - Responsive Behavior Handler
 * Handles mobile navigation, touch interactions, and responsive UI behaviors
 */

(function() {
    'use strict';

    // ============================================
    // Mobile Navigation Handler
    // ============================================
    
    function initMobileNavigation() {
        // Create hamburger menu button if it doesn't exist
        const header = document.querySelector('.dashboard-header, .glass-header, header');
        if (header && !document.querySelector('.hamburger-menu')) {
            const hamburger = document.createElement('button');
            hamburger.className = 'hamburger-menu d-desktop-none';
            hamburger.setAttribute('aria-label', 'Toggle navigation menu');
            hamburger.innerHTML = `
                <span></span>
                <span></span>
                <span></span>
            `;
            header.insertBefore(hamburger, header.firstChild);
        }

        // Create sidebar overlay if it doesn't exist
        if (!document.querySelector('.sidebar-overlay')) {
            const overlay = document.createElement('div');
            overlay.className = 'sidebar-overlay';
            document.body.appendChild(overlay);
        }

        // Toggle sidebar on hamburger click
        document.addEventListener('click', function(e) {
            if (e.target.closest('.hamburger-menu')) {
                toggleSidebar();
            }
            
            // Close sidebar when clicking overlay
            if (e.target.classList.contains('sidebar-overlay')) {
                closeSidebar();
            }
        });

        // Close sidebar when clicking a navigation link on mobile
        document.addEventListener('click', function(e) {
            if (window.innerWidth < 1024 && e.target.closest('.sidebar a, .dashboard-sidebar a')) {
                closeSidebar();
            }
        });

        // Handle window resize
        let resizeTimer;
        window.addEventListener('resize', function() {
            clearTimeout(resizeTimer);
            resizeTimer = setTimeout(function() {
                if (window.innerWidth >= 1024) {
                    closeSidebar();
                }
            }, 250);
        });
    }

    function toggleSidebar() {
        const sidebar = document.querySelector('.sidebar, .dashboard-sidebar, .glass-sidebar');
        const overlay = document.querySelector('.sidebar-overlay');
        
        if (sidebar) {
            sidebar.classList.toggle('active');
            sidebar.classList.toggle('mobile-open');
        }
        
        if (overlay) {
            overlay.classList.toggle('active');
        }

        // Toggle hamburger animation
        const hamburger = document.querySelector('.hamburger-menu');
        if (hamburger) {
            hamburger.classList.toggle('active');
        }

        // Prevent body scroll when sidebar is open
        document.body.style.overflow = sidebar && sidebar.classList.contains('active') ? 'hidden' : '';
    }

    function closeSidebar() {
        const sidebar = document.querySelector('.sidebar, .dashboard-sidebar, .glass-sidebar');
        const overlay = document.querySelector('.sidebar-overlay');
        const hamburger = document.querySelector('.hamburger-menu');
        
        if (sidebar) {
            sidebar.classList.remove('active', 'mobile-open');
        }
        
        if (overlay) {
            overlay.classList.remove('active');
        }

        if (hamburger) {
            hamburger.classList.remove('active');
        }

        document.body.style.overflow = '';
    }

    // ============================================
    // Touch-Friendly Enhancements
    // ============================================
    
    function initTouchEnhancements() {
        // Add touch-friendly class to body on touch devices
        if ('ontouchstart' in window || navigator.maxTouchPoints > 0) {
            document.body.classList.add('touch-device');
        }

        // Improve tap targets on mobile
        if (window.innerWidth < 768) {
            const buttons = document.querySelectorAll('.btn, button, a');
            buttons.forEach(button => {
                if (!button.classList.contains('btn-mobile-full')) {
                    const computedStyle = window.getComputedStyle(button);
                    const height = parseInt(computedStyle.height);
                    if (height < 44) {
                        button.style.minHeight = '44px';
                    }
                }
            });
        }

        // Handle swipe gestures for sidebar
        let touchStartX = 0;
        let touchEndX = 0;

        document.addEventListener('touchstart', function(e) {
            touchStartX = e.changedTouches[0].screenX;
        }, { passive: true });

        document.addEventListener('touchend', function(e) {
            touchEndX = e.changedTouches[0].screenX;
            handleSwipe();
        }, { passive: true });

        function handleSwipe() {
            const swipeThreshold = 100;
            const sidebar = document.querySelector('.sidebar, .dashboard-sidebar');
            
            if (!sidebar) return;

            // Swipe right to open sidebar (from left edge)
            if (touchStartX < 50 && touchEndX - touchStartX > swipeThreshold) {
                if (!sidebar.classList.contains('active')) {
                    toggleSidebar();
                }
            }
            
            // Swipe left to close sidebar
            if (sidebar.classList.contains('active') && touchStartX - touchEndX > swipeThreshold) {
                closeSidebar();
            }
        }
    }

    // ============================================
    // Responsive Tables
    // ============================================
    
    function initResponsiveTables() {
        const tables = document.querySelectorAll('table:not(.table-responsive)');
        
        tables.forEach(table => {
            if (!table.parentElement.classList.contains('table-responsive')) {
                const wrapper = document.createElement('div');
                wrapper.className = 'table-responsive';
                table.parentNode.insertBefore(wrapper, table);
                wrapper.appendChild(table);
            }
        });
    }

    // ============================================
    // Responsive Modals
    // ============================================
    
    function initResponsiveModals() {
        // Make modals full-screen on mobile
        const modals = document.querySelectorAll('.modal');
        
        modals.forEach(modal => {
            modal.addEventListener('show.bs.modal', function() {
                if (window.innerWidth < 768) {
                    const dialog = modal.querySelector('.modal-dialog');
                    if (dialog && !dialog.classList.contains('modal-fullscreen')) {
                        dialog.classList.add('modal-fullscreen-mobile');
                    }
                }
            });
        });
    }

    // ============================================
    // Responsive Grid Adjustments
    // ============================================
    
    function adjustResponsiveGrids() {
        const grids = document.querySelectorAll('.dashboard-grid, .card-grid-desktop, .card-grid-tablet');
        
        grids.forEach(grid => {
            if (window.innerWidth < 768) {
                grid.style.gridTemplateColumns = '1fr';
            } else if (window.innerWidth < 1024) {
                if (grid.classList.contains('dashboard-grid-4')) {
                    grid.style.gridTemplateColumns = 'repeat(2, 1fr)';
                } else {
                    grid.style.gridTemplateColumns = 'repeat(2, 1fr)';
                }
            } else {
                grid.style.gridTemplateColumns = '';
            }
        });
    }

    // ============================================
    // Button Group Stacking
    // ============================================
    
    function initResponsiveButtonGroups() {
        const buttonGroups = document.querySelectorAll('.btn-group');
        
        function updateButtonGroups() {
            buttonGroups.forEach(group => {
                if (window.innerWidth < 768) {
                    group.classList.add('btn-group-mobile-stack');
                    group.classList.remove('btn-group');
                } else {
                    group.classList.remove('btn-group-mobile-stack');
                    if (!group.classList.contains('btn-group')) {
                        group.classList.add('btn-group');
                    }
                }
            });
        }

        updateButtonGroups();
        window.addEventListener('resize', updateButtonGroups);
    }

    // ============================================
    // Collapsible Participants Sidebar (Safe Rooms)
    // ============================================
    
    function initCollapsibleParticipants() {
        const participantsSidebar = document.querySelector('.participants-sidebar');
        
        if (participantsSidebar && window.innerWidth < 768) {
            // Create toggle button if it doesn't exist
            if (!document.querySelector('.participants-toggle')) {
                const toggleBtn = document.createElement('button');
                toggleBtn.className = 'btn btn-primary-glass participants-toggle d-desktop-none';
                toggleBtn.innerHTML = '<i class="bi bi-people"></i> Participants';
                toggleBtn.style.position = 'fixed';
                toggleBtn.style.bottom = '20px';
                toggleBtn.style.right = '20px';
                toggleBtn.style.zIndex = '1001';
                document.body.appendChild(toggleBtn);

                toggleBtn.addEventListener('click', function() {
                    participantsSidebar.classList.toggle('active');
                });

                // Close when clicking outside
                document.addEventListener('click', function(e) {
                    if (!e.target.closest('.participants-sidebar') && 
                        !e.target.closest('.participants-toggle') &&
                        participantsSidebar.classList.contains('active')) {
                        participantsSidebar.classList.remove('active');
                    }
                });
            }
        }
    }

    // ============================================
    // Responsive Chart Sizing
    // ============================================
    
    function adjustChartSizes() {
        const chartContainers = document.querySelectorAll('.chart-container, canvas');
        
        chartContainers.forEach(container => {
            if (window.innerWidth < 768) {
                container.style.height = '250px';
            } else if (window.innerWidth < 1024) {
                container.style.height = '300px';
            } else {
                container.style.height = '';
            }
        });
    }

    // ============================================
    // Orientation Change Handler
    // ============================================
    
    function handleOrientationChange() {
        window.addEventListener('orientationchange', function() {
            setTimeout(function() {
                adjustResponsiveGrids();
                adjustChartSizes();
                closeSidebar();
            }, 200);
        });
    }

    // ============================================
    // Keyboard Navigation Enhancement
    // ============================================
    
    function enhanceKeyboardNavigation() {
        // Close sidebar with Escape key
        document.addEventListener('keydown', function(e) {
            if (e.key === 'Escape') {
                closeSidebar();
                
                // Close any open dropdowns
                const openDropdowns = document.querySelectorAll('.dropdown-menu.show');
                openDropdowns.forEach(dropdown => {
                    dropdown.classList.remove('show');
                });
            }
        });

        // Tab trap for mobile sidebar
        const sidebar = document.querySelector('.sidebar, .dashboard-sidebar');
        if (sidebar) {
            sidebar.addEventListener('keydown', function(e) {
                if (e.key === 'Tab' && sidebar.classList.contains('active')) {
                    const focusableElements = sidebar.querySelectorAll(
                        'a, button, input, select, textarea, [tabindex]:not([tabindex="-1"])'
                    );
                    const firstElement = focusableElements[0];
                    const lastElement = focusableElements[focusableElements.length - 1];

                    if (e.shiftKey && document.activeElement === firstElement) {
                        e.preventDefault();
                        lastElement.focus();
                    } else if (!e.shiftKey && document.activeElement === lastElement) {
                        e.preventDefault();
                        firstElement.focus();
                    }
                }
            });
        }
    }

    // ============================================
    // Viewport Height Fix for Mobile Browsers
    // ============================================
    
    function fixMobileViewportHeight() {
        // Fix for mobile browsers where 100vh includes the address bar
        function setVH() {
            const vh = window.innerHeight * 0.01;
            document.documentElement.style.setProperty('--vh', `${vh}px`);
        }

        setVH();
        window.addEventListener('resize', setVH);
        window.addEventListener('orientationchange', setVH);
    }

    // ============================================
    // Initialize All Responsive Features
    // ============================================
    
    function init() {
        // Wait for DOM to be ready
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', function() {
                initializeResponsiveFeatures();
            });
        } else {
            initializeResponsiveFeatures();
        }
    }

    function initializeResponsiveFeatures() {
        initMobileNavigation();
        initTouchEnhancements();
        initResponsiveTables();
        initResponsiveModals();
        initResponsiveButtonGroups();
        initCollapsibleParticipants();
        enhanceKeyboardNavigation();
        fixMobileViewportHeight();
        handleOrientationChange();

        // Initial adjustments
        adjustResponsiveGrids();
        adjustChartSizes();

        // Re-adjust on window resize
        let resizeTimer;
        window.addEventListener('resize', function() {
            clearTimeout(resizeTimer);
            resizeTimer = setTimeout(function() {
                adjustResponsiveGrids();
                adjustChartSizes();
            }, 250);
        });

        console.log('✓ Responsive features initialized');
    }

    // ============================================
    // Public API
    // ============================================
    
    window.PREEAIResponsive = {
        toggleSidebar: toggleSidebar,
        closeSidebar: closeSidebar,
        adjustGrids: adjustResponsiveGrids,
        adjustCharts: adjustChartSizes
    };

    // Auto-initialize
    init();

})();
