/**
 * PREE AI - Chart.js Configuration and Utilities
 * Provides reusable chart configurations for student, teacher, and parent dashboards
 */

const PREEAICharts = {
    /**
     * Default chart options with dark theme
     */
    defaultOptions: {
        responsive: true,
        maintainAspectRatio: true,
        plugins: {
            legend: {
                display: true,
                position: 'bottom',
                labels: {
                    color: '#e2e8f0',
                    padding: 15,
                    font: {
                        size: 12,
                        family: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto'
                    },
                    usePointStyle: true
                }
            },
            tooltip: {
                backgroundColor: 'rgba(15, 23, 42, 0.95)',
                titleColor: '#e2e8f0',
                bodyColor: '#cbd5e1',
                borderColor: 'rgba(99, 102, 241, 0.3)',
                borderWidth: 1,
                padding: 12,
                cornerRadius: 8,
                displayColors: true,
                callbacks: {
                    label: function(context) {
                        let label = context.dataset.label || '';
                        if (label) {
                            label += ': ';
                        }
                        if (context.parsed.y !== null) {
                            label += context.parsed.y + '%';
                        }
                        return label;
                    }
                }
            }
        },
        scales: {
            y: {
                beginAtZero: true,
                max: 100,
                ticks: {
                    color: '#94a3b8',
                    font: {
                        size: 11
                    },
                    callback: function(value) {
                        return value + '%';
                    }
                },
                grid: {
                    color: 'rgba(148, 163, 184, 0.1)',
                    drawBorder: false
                }
            },
            x: {
                ticks: {
                    color: '#94a3b8',
                    font: {
                        size: 11
                    }
                },
                grid: {
                    color: 'rgba(148, 163, 184, 0.1)',
                    drawBorder: false
                }
            }
        },
        animation: {
            duration: 1000,
            easing: 'easeInOutQuart'
        }
    },

    /**
     * Color schemes for charts
     */
    colors: {
        primary: 'rgba(99, 102, 241, 0.8)',
        primaryLight: 'rgba(99, 102, 241, 0.2)',
        success: 'rgba(16, 185, 129, 0.8)',
        successLight: 'rgba(16, 185, 129, 0.2)',
        warning: 'rgba(245, 158, 11, 0.8)',
        warningLight: 'rgba(245, 158, 11, 0.2)',
        danger: 'rgba(239, 68, 68, 0.8)',
        dangerLight: 'rgba(239, 68, 68, 0.2)',
        info: 'rgba(59, 130, 246, 0.8)',
        infoLight: 'rgba(59, 130, 246, 0.2)',
        gradient: {
            success: ['rgba(16, 185, 129, 0.8)', 'rgba(52, 211, 153, 0.8)'],
            warning: ['rgba(245, 158, 11, 0.8)', 'rgba(251, 191, 36, 0.8)'],
            danger: ['rgba(239, 68, 68, 0.8)', 'rgba(248, 113, 113, 0.8)'],
            primary: ['rgba(99, 102, 241, 0.8)', 'rgba(129, 140, 248, 0.8)']
        }
    },

    /**
     * Create gradient for canvas
     */
    createGradient(ctx, colors, vertical = false) {
        const gradient = vertical 
            ? ctx.createLinearGradient(0, 0, 0, ctx.canvas.height)
            : ctx.createLinearGradient(0, 0, ctx.canvas.width, 0);
        
        gradient.addColorStop(0, colors[0]);
        gradient.addColorStop(1, colors[1]);
        
        return gradient;
    },

    /**
     * Student Mastery Progress Chart (Line Chart)
     * Shows mastery trend over time for multiple subjects
     */
    createMasteryProgressChart(canvasId, data) {
        const canvas = document.getElementById(canvasId);
        if (!canvas) return null;

        const ctx = canvas.getContext('2d');

        // Generate 30 days of data
        const days = 30;
        const labels = [];
        for (let i = days - 1; i >= 0; i--) {
            const date = new Date();
            date.setDate(date.getDate() - i);
            labels.push(date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }));
        }

        // Create datasets for each subject
        const datasets = data.slice(0, 4).map((subject, index) => {
            const colors = [
                this.colors.gradient.success,
                this.colors.gradient.primary,
                this.colors.gradient.warning,
                this.colors.gradient.danger
            ];

            // Generate trend data
            const trendData = [];
            for (let i = 0; i < days; i++) {
                const variance = Math.random() * 10 - 5;
                const value = Math.max(0, Math.min(100, subject.score + variance - (days - i) * 0.3));
                trendData.push(Math.round(value));
            }

            return {
                label: subject.topicName,
                data: trendData,
                borderColor: colors[index][0],
                backgroundColor: colors[index][1],
                borderWidth: 3,
                tension: 0.4,
                fill: false,
                pointRadius: 0,
                pointHoverRadius: 6,
                pointHoverBackgroundColor: colors[index][0],
                pointHoverBorderColor: '#fff',
                pointHoverBorderWidth: 2
            };
        });

        return new Chart(ctx, {
            type: 'line',
            data: {
                labels: labels,
                datasets: datasets
            },
            options: {
                ...this.defaultOptions,
                plugins: {
                    ...this.defaultOptions.plugins,
                    title: {
                        display: false
                    }
                },
                interaction: {
                    mode: 'index',
                    intersect: false
                },
                scales: {
                    ...this.defaultOptions.scales,
                    x: {
                        ...this.defaultOptions.scales.x,
                        ticks: {
                            ...this.defaultOptions.scales.x.ticks,
                            maxRotation: 0,
                            autoSkip: true,
                            maxTicksLimit: 10
                        }
                    }
                }
            }
        });
    },

    /**
     * Exam Readiness Score Chart (Radial/Doughnut Chart)
     * Shows overall exam readiness as a gauge
     */
    createExamReadinessChart(canvasId, score) {
        const canvas = document.getElementById(canvasId);
        if (!canvas) return null;

        const ctx = canvas.getContext('2d');

        // Determine color based on score
        let color, backgroundColor;
        if (score >= 80) {
            color = this.colors.success;
            backgroundColor = this.colors.successLight;
        } else if (score >= 60) {
            color = this.colors.warning;
            backgroundColor = this.colors.warningLight;
        } else {
            color = this.colors.danger;
            backgroundColor = this.colors.dangerLight;
        }

        return new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels: ['Readiness', 'Remaining'],
                datasets: [{
                    data: [score, 100 - score],
                    backgroundColor: [color, 'rgba(148, 163, 184, 0.1)'],
                    borderColor: ['rgba(255, 255, 255, 0.1)', 'rgba(255, 255, 255, 0.05)'],
                    borderWidth: 2,
                    circumference: 180,
                    rotation: 270
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: true,
                cutout: '75%',
                plugins: {
                    legend: {
                        display: false
                    },
                    tooltip: {
                        ...this.defaultOptions.plugins.tooltip,
                        callbacks: {
                            label: function(context) {
                                if (context.dataIndex === 0) {
                                    return 'Exam Readiness: ' + context.parsed + '%';
                                }
                                return null;
                            }
                        }
                    }
                },
                animation: {
                    animateRotate: true,
                    animateScale: true,
                    duration: 1500,
                    easing: 'easeInOutQuart'
                }
            },
            plugins: [{
                id: 'centerText',
                afterDraw: (chart) => {
                    const ctx = chart.ctx;
                    const centerX = (chart.chartArea.left + chart.chartArea.right) / 2;
                    const centerY = (chart.chartArea.top + chart.chartArea.bottom) / 2 + 20;

                    ctx.save();
                    ctx.font = 'bold 32px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto';
                    ctx.fillStyle = '#e2e8f0';
                    ctx.textAlign = 'center';
                    ctx.textBaseline = 'middle';
                    ctx.fillText(score + '%', centerX, centerY);

                    ctx.font = '14px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto';
                    ctx.fillStyle = '#94a3b8';
                    ctx.fillText('Ready', centerX, centerY + 30);
                    ctx.restore();
                }
            }]
        });
    },

    /**
     * Teacher Class Analytics Chart (Bar Chart)
     * Shows mastery distribution across the class
     */
    createClassAnalyticsChart(canvasId, data) {
        const canvas = document.getElementById(canvasId);
        if (!canvas) return null;

        const ctx = canvas.getContext('2d');

        // Sample data: number of students in each mastery range
        const masteryRanges = ['0-20%', '21-40%', '41-60%', '61-80%', '81-100%'];
        const studentCounts = [
            Math.floor(Math.random() * 5) + 1,
            Math.floor(Math.random() * 8) + 2,
            Math.floor(Math.random() * 12) + 5,
            Math.floor(Math.random() * 15) + 8,
            Math.floor(Math.random() * 10) + 5
        ];

        // Color gradient from red to green
        const barColors = [
            this.colors.danger,
            this.colors.warning,
            this.colors.info,
            this.colors.primary,
            this.colors.success
        ];

        return new Chart(ctx, {
            type: 'bar',
            data: {
                labels: masteryRanges,
                datasets: [{
                    label: 'Number of Students',
                    data: studentCounts,
                    backgroundColor: barColors,
                    borderColor: barColors.map(c => c.replace('0.8', '1')),
                    borderWidth: 2,
                    borderRadius: 8,
                    borderSkipped: false
                }]
            },
            options: {
                ...this.defaultOptions,
                scales: {
                    y: {
                        beginAtZero: true,
                        ticks: {
                            color: '#94a3b8',
                            font: {
                                size: 11
                            },
                            stepSize: 5,
                            callback: function(value) {
                                return value;
                            }
                        },
                        grid: {
                            color: 'rgba(148, 163, 184, 0.1)',
                            drawBorder: false
                        },
                        title: {
                            display: true,
                            text: 'Number of Students',
                            color: '#94a3b8',
                            font: {
                                size: 12
                            }
                        }
                    },
                    x: {
                        ticks: {
                            color: '#94a3b8',
                            font: {
                                size: 11
                            }
                        },
                        grid: {
                            display: false
                        },
                        title: {
                            display: true,
                            text: 'Mastery Level Range',
                            color: '#94a3b8',
                            font: {
                                size: 12
                            }
                        }
                    }
                },
                plugins: {
                    ...this.defaultOptions.plugins,
                    legend: {
                        display: false
                    },
                    tooltip: {
                        ...this.defaultOptions.plugins.tooltip,
                        callbacks: {
                            label: function(context) {
                                return context.parsed.y + ' students';
                            }
                        }
                    }
                }
            }
        });
    },

    /**
     * Parent Milestone Progress Chart (Timeline/Line Chart)
     * Shows milestone achievements over time
     */
    createMilestoneProgressChart(canvasId, milestones) {
        const canvas = document.getElementById(canvasId);
        if (!canvas) return null;

        const ctx = canvas.getContext('2d');

        // Generate last 6 months of data
        const months = 6;
        const labels = [];
        const milestoneData = [];

        for (let i = months - 1; i >= 0; i--) {
            const date = new Date();
            date.setMonth(date.getMonth() - i);
            labels.push(date.toLocaleDateString('en-US', { month: 'short', year: '2-digit' }));
            
            // Random milestone count for each month
            milestoneData.push(Math.floor(Math.random() * 8) + 2);
        }

        // Create gradient
        const gradient = this.createGradient(ctx, this.colors.gradient.primary, true);

        return new Chart(ctx, {
            type: 'line',
            data: {
                labels: labels,
                datasets: [{
                    label: 'Milestones Achieved',
                    data: milestoneData,
                    borderColor: this.colors.primary,
                    backgroundColor: gradient,
                    borderWidth: 3,
                    tension: 0.4,
                    fill: true,
                    pointRadius: 5,
                    pointHoverRadius: 8,
                    pointBackgroundColor: this.colors.primary,
                    pointBorderColor: '#fff',
                    pointBorderWidth: 2,
                    pointHoverBackgroundColor: this.colors.primary,
                    pointHoverBorderColor: '#fff',
                    pointHoverBorderWidth: 3
                }]
            },
            options: {
                ...this.defaultOptions,
                scales: {
                    y: {
                        beginAtZero: true,
                        ticks: {
                            color: '#94a3b8',
                            font: {
                                size: 11
                            },
                            stepSize: 2,
                            callback: function(value) {
                                return value;
                            }
                        },
                        grid: {
                            color: 'rgba(148, 163, 184, 0.1)',
                            drawBorder: false
                        },
                        title: {
                            display: true,
                            text: 'Milestones',
                            color: '#94a3b8',
                            font: {
                                size: 12
                            }
                        }
                    },
                    x: {
                        ticks: {
                            color: '#94a3b8',
                            font: {
                                size: 11
                            }
                        },
                        grid: {
                            color: 'rgba(148, 163, 184, 0.1)',
                            drawBorder: false
                        }
                    }
                },
                plugins: {
                    ...this.defaultOptions.plugins,
                    legend: {
                        display: false
                    },
                    tooltip: {
                        ...this.defaultOptions.plugins.tooltip,
                        callbacks: {
                            label: function(context) {
                                return context.parsed.y + ' milestones';
                            }
                        }
                    }
                }
            }
        });
    },

    /**
     * Destroy chart instance
     */
    destroyChart(chart) {
        if (chart && typeof chart.destroy === 'function') {
            chart.destroy();
        }
    },

    /**
     * Update chart data
     */
    updateChartData(chart, newData) {
        if (!chart) return;
        
        chart.data.datasets.forEach((dataset, index) => {
            if (newData[index]) {
                dataset.data = newData[index];
            }
        });
        
        chart.update('active');
    }
};

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = PREEAICharts;
}

/**
 * Professional Graphs for PREE AI Advanced Modules
 * Task 17: Implement Professional Graphs
 */

/**
 * MasteryProgressGraph Component
 * Renders a line chart showing mastery progress over time
 * Requirements: 20.1, 20.5
 */
class MasteryProgressGraph {
    constructor() {
        this.chart = null;
    }

    /**
     * Render mastery progress graph
     * @param {string} canvasElement - Canvas element ID or element
     * @param {string} studentId - Student ID to load data for
     */
    async render(canvasElement, studentId) {
        // Get canvas element
        const canvas = typeof canvasElement === 'string' 
            ? document.getElementById(canvasElement) 
            : canvasElement;
        
        if (!canvas) {
            console.error('Canvas element not found:', canvasElement);
            return null;
        }

        // Load data from Mock API
        const data = await this.loadData(studentId);
        
        if (!data) {
            console.error('Failed to load mastery progress data');
            return null;
        }

        const ctx = canvas.getContext('2d');

        // Destroy existing chart if present
        if (this.chart) {
            this.chart.destroy();
        }

        // Create datasets for each subject
        const datasets = [];
        const colors = [
            PREEAICharts.colors.gradient.success,
            PREEAICharts.colors.gradient.primary,
            PREEAICharts.colors.gradient.warning,
            PREEAICharts.colors.gradient.info
        ];

        // Add overall mastery line
        datasets.push({
            label: 'Overall Mastery',
            data: data.scores,
            borderColor: PREEAICharts.colors.primary,
            backgroundColor: 'rgba(99, 102, 241, 0.1)',
            borderWidth: 3,
            tension: 0.4,
            fill: true,
            pointRadius: 4,
            pointHoverRadius: 7,
            pointBackgroundColor: PREEAICharts.colors.primary,
            pointBorderColor: '#fff',
            pointBorderWidth: 2,
            pointHoverBackgroundColor: PREEAICharts.colors.primary,
            pointHoverBorderColor: '#fff',
            pointHoverBorderWidth: 3
        });

        // Add subject-specific lines if available
        if (data.subjects) {
            Object.keys(data.subjects).forEach((subjectName, index) => {
                const subjectData = data.subjects[subjectName];
                const colorIndex = index % colors.length;
                
                datasets.push({
                    label: subjectName,
                    data: subjectData.scores,
                    borderColor: colors[colorIndex][0],
                    backgroundColor: colors[colorIndex][1],
                    borderWidth: 2,
                    tension: 0.4,
                    fill: false,
                    pointRadius: 3,
                    pointHoverRadius: 6,
                    pointBackgroundColor: colors[colorIndex][0],
                    pointBorderColor: '#fff',
                    pointBorderWidth: 2,
                    pointHoverBackgroundColor: colors[colorIndex][0],
                    pointHoverBorderColor: '#fff',
                    pointHoverBorderWidth: 2
                });
            });
        }

        // Create chart with glassmorphism styling
        this.chart = new Chart(ctx, {
            type: 'line',
            data: {
                labels: data.dates,
                datasets: datasets
            },
            options: this.getGlassmorphismOptions()
        });

        return this.chart;
    }

    /**
     * Load mastery progress data from API
     * @param {string} studentId - Student ID
     */
    async loadData(studentId) {
        try {
            const response = await fetch(`/api/student/dashboard/${studentId}/mastery-progress`);
            if (!response.ok) {
                throw new Error(`HTTP ${response.status}`);
            }
            return await response.json();
        } catch (error) {
            console.error('Error loading mastery progress data:', error);
            
            // Show error toast
            if (typeof UI !== 'undefined' && UI.showToast) {
                UI.showToast('Failed to load mastery progress data', 'error');
            }
            
            return null;
        }
    }

    /**
     * Get glassmorphism chart options
     */
    getGlassmorphismOptions() {
        return {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    display: true,
                    position: 'bottom',
                    labels: {
                        color: '#ffffff',
                        font: { 
                            family: 'Inter, sans-serif',
                            size: 12
                        },
                        padding: 15,
                        usePointStyle: true
                    }
                },
                tooltip: {
                    backgroundColor: 'rgba(0, 0, 0, 0.8)',
                    titleColor: '#ffffff',
                    bodyColor: '#ffffff',
                    borderColor: 'rgba(255, 255, 255, 0.2)',
                    borderWidth: 1,
                    padding: 12,
                    cornerRadius: 8,
                    displayColors: true,
                    callbacks: {
                        label: function(context) {
                            let label = context.dataset.label || '';
                            if (label) {
                                label += ': ';
                            }
                            if (context.parsed.y !== null) {
                                label += context.parsed.y + '%';
                            }
                            return label;
                        }
                    }
                }
            },
            scales: {
                x: {
                    ticks: { 
                        color: '#ffffff',
                        font: { size: 11 }
                    },
                    grid: { 
                        color: 'rgba(255, 255, 255, 0.1)',
                        drawBorder: false
                    }
                },
                y: {
                    ticks: { 
                        color: '#ffffff',
                        font: { size: 11 },
                        callback: function(value) {
                            return value + '%';
                        }
                    },
                    grid: { 
                        color: 'rgba(255, 255, 255, 0.1)',
                        drawBorder: false
                    },
                    min: 0,
                    max: 100
                }
            },
            interaction: {
                mode: 'index',
                intersect: false
            },
            animation: {
                duration: 1000,
                easing: 'easeInOutQuart'
            }
        };
    }

    /**
     * Destroy chart instance
     */
    destroy() {
        if (this.chart) {
            this.chart.destroy();
            this.chart = null;
        }
    }
}

/**
 * AttendancePerformanceGraph Component
 * Renders a scatter plot showing attendance vs performance correlation
 * Requirements: 20.3, 20.5
 */
class AttendancePerformanceGraph {
    constructor() {
        this.chart = null;
    }

    /**
     * Render attendance vs performance scatter plot
     * @param {string} canvasElement - Canvas element ID or element
     * @param {string} studentId - Student ID to load data for
     */
    async render(canvasElement, studentId) {
        // Get canvas element
        const canvas = typeof canvasElement === 'string' 
            ? document.getElementById(canvasElement) 
            : canvasElement;
        
        if (!canvas) {
            console.error('Canvas element not found:', canvasElement);
            return null;
        }

        // Load data from Mock API
        const data = await this.loadData(studentId);
        
        if (!data) {
            console.error('Failed to load attendance-performance data');
            return null;
        }

        const ctx = canvas.getContext('2d');

        // Destroy existing chart if present
        if (this.chart) {
            this.chart.destroy();
        }

        // Create chart with glassmorphism styling
        this.chart = new Chart(ctx, {
            type: 'scatter',
            data: {
                datasets: [{
                    label: 'Attendance vs Performance',
                    data: data.points,
                    backgroundColor: 'rgba(153, 102, 255, 0.6)',
                    borderColor: 'rgba(153, 102, 255, 1)',
                    pointRadius: 6,
                    pointHoverRadius: 9,
                    pointBorderColor: '#fff',
                    pointBorderWidth: 2,
                    pointHoverBorderWidth: 3
                }]
            },
            options: this.getGlassmorphismOptions()
        });

        return this.chart;
    }

    /**
     * Load attendance-performance data from API
     * @param {string} studentId - Student ID
     */
    async loadData(studentId) {
        try {
            const response = await fetch(`/api/student/dashboard/${studentId}/attendance-performance`);
            if (!response.ok) {
                throw new Error(`HTTP ${response.status}`);
            }
            return await response.json();
        } catch (error) {
            console.error('Error loading attendance-performance data:', error);
            
            // Show error toast
            if (typeof UI !== 'undefined' && UI.showToast) {
                UI.showToast('Failed to load attendance data', 'error');
            }
            
            return null;
        }
    }

    /**
     * Get glassmorphism chart options
     */
    getGlassmorphismOptions() {
        return {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    display: true,
                    position: 'bottom',
                    labels: {
                        color: '#ffffff',
                        font: { 
                            family: 'Inter, sans-serif',
                            size: 12
                        },
                        padding: 15,
                        usePointStyle: true
                    }
                },
                tooltip: {
                    backgroundColor: 'rgba(0, 0, 0, 0.8)',
                    titleColor: '#ffffff',
                    bodyColor: '#ffffff',
                    borderColor: 'rgba(255, 255, 255, 0.2)',
                    borderWidth: 1,
                    padding: 12,
                    cornerRadius: 8,
                    displayColors: true,
                    callbacks: {
                        label: function(context) {
                            const point = context.raw;
                            return [
                                `Attendance: ${point.x}%`,
                                `Performance: ${point.y}%`,
                                `Date: ${point.label || 'N/A'}`
                            ];
                        }
                    }
                }
            },
            scales: {
                x: {
                    title: { 
                        display: true, 
                        text: 'Attendance %', 
                        color: '#ffffff',
                        font: { 
                            family: 'Inter, sans-serif',
                            size: 13
                        }
                    },
                    ticks: { 
                        color: '#ffffff',
                        font: { size: 11 },
                        callback: function(value) {
                            return value + '%';
                        }
                    },
                    grid: { 
                        color: 'rgba(255, 255, 255, 0.1)',
                        drawBorder: false
                    },
                    min: 0,
                    max: 100
                },
                y: {
                    title: { 
                        display: true, 
                        text: 'Performance %', 
                        color: '#ffffff',
                        font: { 
                            family: 'Inter, sans-serif',
                            size: 13
                        }
                    },
                    ticks: { 
                        color: '#ffffff',
                        font: { size: 11 },
                        callback: function(value) {
                            return value + '%';
                        }
                    },
                    grid: { 
                        color: 'rgba(255, 255, 255, 0.1)',
                        drawBorder: false
                    },
                    min: 0,
                    max: 100
                }
            },
            animation: {
                duration: 1000,
                easing: 'easeInOutQuart'
            }
        };
    }

    /**
     * Destroy chart instance
     */
    destroy() {
        if (this.chart) {
            this.chart.destroy();
            this.chart = null;
        }
    }
}

// Export components
if (typeof window !== 'undefined') {
    window.MasteryProgressGraph = MasteryProgressGraph;
    window.AttendancePerformanceGraph = AttendancePerformanceGraph;
}
