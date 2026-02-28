/**
 * PREE AI - Animation Utilities
 */

const Animations = {
    /**
     * Initialize animations
     */
    init() {
        this.setupHoverEffects();
        this.setupScrollAnimations();
        this.setupRippleEffects();
        this.setupStaggerAnimations();
    },

    /**
     * Setup hover effects on interactive elements
     */
    setupHoverEffects() {
        // Add hover-lift to cards
        document.querySelectorAll('.stat-card, .card, .room-card').forEach(card => {
            if (!card.classList.contains('hover-lift')) {
                card.classList.add('hover-lift');
            }
        });

        // Add hover-scale to buttons
        document.querySelectorAll('.btn').forEach(btn => {
            if (!btn.classList.contains('hover-scale')) {
                btn.classList.add('hover-scale');
            }
        });

        // Add hover-glow to form controls on focus
        document.querySelectorAll('.form-control-glass').forEach(input => {
            input.addEventListener('focus', () => {
                input.classList.add('hover-glow');
            });
            input.addEventListener('blur', () => {
                input.classList.remove('hover-glow');
            });
        });
    },

    /**
     * Setup scroll-triggered animations
     */
    setupScrollAnimations() {
        const observerOptions = {
            threshold: 0.1,
            rootMargin: '0px 0px -50px 0px'
        };

        const observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('page-transition-up');
                    observer.unobserve(entry.target);
                }
            });
        }, observerOptions);

        // Observe elements with animate-on-scroll class
        document.querySelectorAll('.animate-on-scroll').forEach(el => {
            observer.observe(el);
        });
    },

    /**
     * Setup ripple effects on buttons
     */
    setupRippleEffects() {
        document.querySelectorAll('.btn-primary-glass, .btn-secondary-glass, .btn-success-glass').forEach(btn => {
            if (!btn.classList.contains('btn-ripple')) {
                btn.classList.add('btn-ripple');
            }
        });
    },

    /**
     * Setup stagger animations for lists
     */
    setupStaggerAnimations() {
        document.querySelectorAll('.stagger-container').forEach(container => {
            const items = container.children;
            Array.from(items).forEach((item, index) => {
                item.classList.add('stagger-item');
                item.style.animationDelay = `${index * 0.1}s`;
            });
        });
    },

    /**
     * Animate element entrance
     */
    animateIn(element, animation = 'fadeInUp') {
        element.style.opacity = '0';
        element.classList.add(`page-transition-${animation}`);
        
        setTimeout(() => {
            element.style.opacity = '1';
        }, 10);
    },

    /**
     * Animate element exit
     */
    animateOut(element, animation = 'fadeOut') {
        return new Promise((resolve) => {
            element.style.transition = 'opacity 0.3s ease-out, transform 0.3s ease-out';
            element.style.opacity = '0';
            element.style.transform = 'translateY(-20px)';
            
            setTimeout(() => {
                resolve();
            }, 300);
        });
    },

    /**
     * Show skeleton loader
     */
    showSkeleton(container, type = 'card') {
        const skeletons = {
            card: `
                <div class="skeleton skeleton-card mb-3"></div>
            `,
            text: `
                <div class="skeleton skeleton-title mb-3"></div>
                <div class="skeleton skeleton-text mb-2"></div>
                <div class="skeleton skeleton-text skeleton-text-medium mb-2"></div>
                <div class="skeleton skeleton-text skeleton-text-short"></div>
            `,
            list: `
                <div class="d-flex align-items-center mb-3">
                    <div class="skeleton skeleton-avatar me-3"></div>
                    <div class="flex-grow-1">
                        <div class="skeleton skeleton-text mb-2" style="width: 60%;"></div>
                        <div class="skeleton skeleton-text" style="width: 40%;"></div>
                    </div>
                </div>
            `,
            table: `
                <div class="skeleton skeleton-text mb-3" style="height: 40px;"></div>
                <div class="skeleton skeleton-text mb-2" style="height: 50px;"></div>
                <div class="skeleton skeleton-text mb-2" style="height: 50px;"></div>
                <div class="skeleton skeleton-text" style="height: 50px;"></div>
            `
        };

        container.innerHTML = skeletons[type] || skeletons.card;
    },

    /**
     * Show loading spinner
     */
    showSpinner(container, size = 'md') {
        const sizeClass = size === 'lg' ? 'spinner-glass-lg' : size === 'sm' ? 'spinner-glass-sm' : '';
        container.innerHTML = `
            <div class="d-flex justify-content-center align-items-center p-4">
                <div class="spinner-glass ${sizeClass}"></div>
            </div>
        `;
    },

    /**
     * Show progress bar
     */
    showProgress(container, progress = 0, animated = true) {
        const animatedClass = animated ? 'progress-animated' : '';
        container.innerHTML = `
            <div class="progress-glass ${animatedClass}">
                <div class="progress-bar-glass" style="width: ${progress}%"></div>
            </div>
        `;
    },

    /**
     * Animate progress bar
     */
    animateProgress(progressBar, targetValue, duration = 1000) {
        const startValue = parseFloat(progressBar.style.width) || 0;
        const startTime = performance.now();

        const animate = (currentTime) => {
            const elapsed = currentTime - startTime;
            const progress = Math.min(elapsed / duration, 1);
            
            const easeOutQuad = progress * (2 - progress);
            const currentValue = startValue + (targetValue - startValue) * easeOutQuad;
            
            progressBar.style.width = `${currentValue}%`;

            if (progress < 1) {
                requestAnimationFrame(animate);
            }
        };

        requestAnimationFrame(animate);
    },

    /**
     * Shake element (for errors)
     */
    shake(element) {
        element.classList.add('shake');
        setTimeout(() => {
            element.classList.remove('shake');
        }, 500);
    },

    /**
     * Bounce element (for attention)
     */
    bounce(element) {
        element.classList.add('bounce');
        setTimeout(() => {
            element.classList.remove('bounce');
        }, 1000);
    },

    /**
     * Flash element (for notifications)
     */
    flash(element) {
        element.classList.add('flash');
        setTimeout(() => {
            element.classList.remove('flash');
        }, 1000);
    },

    /**
     * Pulse element continuously
     */
    pulse(element, duration = 2000) {
        element.classList.add('btn-pulse');
        
        if (duration > 0) {
            setTimeout(() => {
                element.classList.remove('btn-pulse');
            }, duration);
        }
    },

    /**
     * Count up animation for numbers
     */
    countUp(element, target, duration = 1000) {
        const start = parseFloat(element.textContent) || 0;
        const startTime = performance.now();

        const animate = (currentTime) => {
            const elapsed = currentTime - startTime;
            const progress = Math.min(elapsed / duration, 1);
            
            const easeOutQuad = progress * (2 - progress);
            const currentValue = start + (target - start) * easeOutQuad;
            
            element.textContent = Math.round(currentValue);

            if (progress < 1) {
                requestAnimationFrame(animate);
            } else {
                element.textContent = target;
            }
        };

        requestAnimationFrame(animate);
    },

    /**
     * Typewriter effect
     */
    typewriter(element, text, speed = 50) {
        element.textContent = '';
        let index = 0;

        const type = () => {
            if (index < text.length) {
                element.textContent += text.charAt(index);
                index++;
                setTimeout(type, speed);
            }
        };

        type();
    },

    /**
     * Fade in elements sequentially
     */
    fadeInSequence(elements, delay = 100) {
        elements.forEach((element, index) => {
            setTimeout(() => {
                element.classList.add('page-transition-up');
            }, index * delay);
        });
    },

    /**
     * Create confetti effect (for celebrations)
     */
    confetti(container) {
        const colors = ['#6366f1', '#8b5cf6', '#10b981', '#f59e0b', '#ef4444'];
        const confettiCount = 50;

        for (let i = 0; i < confettiCount; i++) {
            const confetti = document.createElement('div');
            confetti.style.cssText = `
                position: absolute;
                width: 10px;
                height: 10px;
                background: ${colors[Math.floor(Math.random() * colors.length)]};
                top: 50%;
                left: 50%;
                opacity: 1;
                transform: translate(-50%, -50%);
                animation: confettiFall ${1 + Math.random() * 2}s ease-out forwards;
            `;
            
            container.appendChild(confetti);

            setTimeout(() => {
                confetti.remove();
            }, 3000);
        }
    },

    /**
     * Add smooth scroll to anchor links
     */
    setupSmoothScroll() {
        document.querySelectorAll('a[href^="#"]').forEach(anchor => {
            anchor.addEventListener('click', function (e) {
                e.preventDefault();
                const target = document.querySelector(this.getAttribute('href'));
                if (target) {
                    target.scrollIntoView({
                        behavior: 'smooth',
                        block: 'start'
                    });
                }
            });
        });
    },

    /**
     * Parallax effect on scroll
     */
    setupParallax(elements, speed = 0.5) {
        window.addEventListener('scroll', () => {
            const scrolled = window.pageYOffset;
            elements.forEach(element => {
                const offset = element.offsetTop;
                const distance = scrolled - offset;
                element.style.transform = `translateY(${distance * speed}px)`;
            });
        });
    }
};

// Add confetti animation to CSS dynamically
const style = document.createElement('style');
style.textContent = `
    @keyframes confettiFall {
        to {
            transform: translate(
                ${Math.random() * 200 - 100}px,
                ${Math.random() * 200 + 100}px
            ) rotate(${Math.random() * 360}deg);
            opacity: 0;
        }
    }
`;
document.head.appendChild(style);

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = Animations;
}
