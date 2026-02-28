/**
 * Lumina Module - RAG Notebook Dashboard
 * Provides notebook management, source upload, RAG chat, and learning tools
 */

const Lumina = (function() {
    'use strict';
    
    // ==================== Utility Functions ====================
    
    /**
     * Generate unique ID
     */
    function generateId() {
        return 'lum-' + Date.now() + '-' + Math.random().toString(36).substr(2, 9);
    }
    
    /**
     * Delay utility for simulating async operations
     */
    function delay(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }
    
    /**
     * Format date for display
     */
    function formatDate(timestamp) {
        const date = new Date(timestamp);
        return date.toLocaleDateString('en-US', { 
            year: 'numeric', 
            month: 'short', 
            day: 'numeric' 
        });
    }
    
    /**
     * Format time saved in hours
     */
    function formatTimeSaved(minutes) {
        if (minutes < 60) {
            return minutes + ' min';
        }
        const hours = Math.floor(minutes / 60);
        const mins = minutes % 60;
        return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`;
    }
    
    // ==================== NotebookManager Component ====================
    
    class NotebookManager {
        constructor() {
            this.notebooks = [];
            this.filteredNotebooks = [];
        }
        
        async loadNotebooks() {
            // Load from Mock API
            if (typeof MockAPI !== 'undefined') {
                this.notebooks = await MockAPI.get('/lumina/notebooks') || [];
            } else {
                this.notebooks = [];
            }
            this.filteredNotebooks = [...this.notebooks];
            return this.notebooks;
        }
        
        async createNotebook(name) {
            const notebook = {
                id: generateId(),
                name: name,
                createdAt: Date.now(),
                updatedAt: Date.now(),
                sources: [],
                statistics: {
                    totalSources: 0,
                    totalQueries: 0,
                    studyTimeSaved: 0
                }
            };
            
            if (typeof MockAPI !== 'undefined') {
                await MockAPI.post('/lumina/notebooks', notebook);
            }
            
            this.notebooks.push(notebook);
            this.filteredNotebooks = [...this.notebooks];
            return notebook;
        }
        
        async renameNotebook(id, newName) {
            const notebook = this.notebooks.find(nb => nb.id === id);
            if (notebook) {
                notebook.name = newName;
                notebook.updatedAt = Date.now();
                
                if (typeof MockAPI !== 'undefined') {
                    await MockAPI.patch(`/lumina/notebooks/${id}`, { name: newName });
                }
            }
        }
        
        async deleteNotebook(id) {
            if (typeof MockAPI !== 'undefined') {
                await MockAPI.delete(`/lumina/notebooks/${id}`);
            }
            
            this.notebooks = this.notebooks.filter(nb => nb.id !== id);
            this.filteredNotebooks = this.filteredNotebooks.filter(nb => nb.id !== id);
        }
        
        searchNotebooks(query) {
            const lowerQuery = query.toLowerCase();
            this.filteredNotebooks = this.notebooks.filter(nb => 
                nb.name.toLowerCase().includes(lowerQuery)
            );
            return this.filteredNotebooks;
        }
        
        getNotebook(id) {
            return this.notebooks.find(nb => nb.id === id);
        }
        
        render(containerElement) {
            if (!containerElement) return;
            
            if (this.filteredNotebooks.length === 0) {
                containerElement.innerHTML = `
                    <div class="col-12">
                        <div class="text-center text-muted py-5">
                            <i class="bi bi-journal-text" style="font-size: 3rem; opacity: 0.3;"></i>
                            <p class="mt-3">No notebooks found</p>
                        </div>
                    </div>
                `;
                return;
            }
            
            containerElement.innerHTML = this.filteredNotebooks.map(notebook => `
                <div class="col-md-6 col-lg-4">
                    <div class="notebook-card" data-notebook-id="${notebook.id}">
                        <div class="notebook-card-header">
                            <div>
                                <div class="notebook-card-title">${notebook.name}</div>
                                <div class="notebook-card-meta">Created ${formatDate(notebook.createdAt)}</div>
                            </div>
                            <div class="notebook-card-actions">
                                <button class="btn btn-sm btn-outline-primary rename-notebook-btn" 
                                        data-notebook-id="${notebook.id}"
                                        title="Rename">
                                    <i class="bi bi-pencil"></i>
                                </button>
                                <button class="btn btn-sm btn-outline-danger delete-notebook-btn" 
                                        data-notebook-id="${notebook.id}"
                                        title="Delete">
                                    <i class="bi bi-trash"></i>
                                </button>
                            </div>
                        </div>
                        <div class="notebook-card-stats">
                            <div class="notebook-stat">
                                <i class="bi bi-file-earmark-text"></i>
                                <span>${notebook.sources?.length || 0} sources</span>
                            </div>
                            <div class="notebook-stat">
                                <i class="bi bi-chat-left-quote"></i>
                                <span>${notebook.statistics?.totalQueries || 0} queries</span>
                            </div>
                        </div>
                        <div class="notebook-card-footer mt-3 pt-3" style="border-top: 1px solid var(--glass-border);">
                            <div class="d-flex gap-2">
                                <button class="btn btn-sm btn-primary flex-fill upload-sources-btn" 
                                        data-notebook-id="${notebook.id}">
                                    <i class="bi bi-upload me-1"></i> Upload
                                </button>
                                <button class="btn btn-sm btn-success flex-fill ask-questions-btn" 
                                        data-notebook-id="${notebook.id}">
                                    <i class="bi bi-chat-dots me-1"></i> Chat
                                </button>
                                <button class="btn btn-sm btn-outline-secondary view-notebook-btn" 
                                        data-notebook-id="${notebook.id}"
                                        title="View Details">
                                    <i class="bi bi-arrow-right"></i>
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            `).join('');
        }
    }
    
    // ==================== SourceUploader Component ====================
    
    class SourceUploader {
        constructor(notebookId) {
            this.notebookId = notebookId;
            this.supportedTypes = ['pdf', 'docx', 'txt', 'url', 'youtube', 'audio', 'video'];
            this.sources = [];
            this.statusChangeCallbacks = [];
        }
        
        async uploadSource(file, type) {
            const source = {
                id: generateId(),
                notebookId: this.notebookId,
                name: file.name || file.url || 'Untitled',
                type: type,
                status: 'Uploaded',
                uploadedAt: Date.now(),
                size: file.size || 0,
                metadata: {}
            };
            
            if (typeof MockAPI !== 'undefined') {
                await MockAPI.post(`/lumina/notebooks/${this.notebookId}/sources`, source);
            }
            
            this.sources.push(source);
            this.simulateProcessing(source.id);
            return source;
        }
        
        async simulateProcessing(sourceId) {
            // Uploaded -> Processing (1s) -> Indexed (2s) -> Ready (1s)
            await delay(1000);
            await this.updateStatus(sourceId, 'Processing');
            
            await delay(2000);
            await this.updateStatus(sourceId, 'Indexed');
            
            await delay(1000);
            await this.updateStatus(sourceId, 'Ready');
        }
        
        async updateStatus(sourceId, status) {
            const source = this.sources.find(s => s.id === sourceId);
            if (source) {
                source.status = status;
                
                if (typeof MockAPI !== 'undefined') {
                    await MockAPI.patch(`/lumina/sources/${sourceId}`, { status });
                }
                
                // Notify callbacks
                this.statusChangeCallbacks.forEach(callback => callback(sourceId, status));
            }
        }
        
        onStatusChange(callback) {
            this.statusChangeCallbacks.push(callback);
        }
        
        async deleteSource(sourceId) {
            if (typeof MockAPI !== 'undefined') {
                await MockAPI.delete(`/lumina/sources/${sourceId}`);
            }
            
            this.sources = this.sources.filter(s => s.id !== sourceId);
        }
        
        getSourceIcon(type) {
            const icons = {
                'pdf': 'bi-file-pdf',
                'docx': 'bi-file-word',
                'txt': 'bi-file-text',
                'url': 'bi-link-45deg',
                'youtube': 'bi-youtube',
                'audio': 'bi-music-note',
                'video': 'bi-camera-video'
            };
            return icons[type] || 'bi-file-earmark';
        }
        
        render(containerElement) {
            if (!containerElement) return;
            
            if (this.sources.length === 0) {
                containerElement.innerHTML = `
                    <div class="text-center text-muted py-5">
                        <i class="bi bi-cloud-upload" style="font-size: 3rem; opacity: 0.3;"></i>
                        <p class="mt-3">No sources uploaded yet</p>
                    </div>
                `;
                return;
            }
            
            containerElement.innerHTML = this.sources.map(source => `
                <div class="source-upload-item" data-source-id="${source.id}">
                    <div class="source-upload-info">
                        <div class="source-upload-icon">
                            <i class="bi ${this.getSourceIcon(source.type)}"></i>
                        </div>
                        <div class="source-upload-details">
                            <div class="source-upload-name">${source.name}</div>
                            <div class="source-upload-meta">
                                ${source.type.toUpperCase()} • ${formatDate(source.uploadedAt)}
                            </div>
                        </div>
                    </div>
                    <div class="source-upload-progress">
                        <div class="source-status ${source.status.toLowerCase()}">${source.status}</div>
                    </div>
                    <button class="btn btn-sm btn-outline-danger delete-source-btn" 
                            data-source-id="${source.id}">
                        <i class="bi bi-trash"></i>
                    </button>
                </div>
            `).join('');
        }
    }
    
    // ==================== RAGChatInterface Component ====================
    
    class RAGChatInterface {
        constructor(notebookId) {
            this.notebookId = notebookId;
            this.conversation = [];
        }
        
        async askQuestion(question) {
            if (typeof MockAPI !== 'undefined') {
                const response = await MockAPI.post(`/lumina/notebooks/${this.notebookId}/chat`, {
                    question: question
                });
                
                this.conversation.push({ question, response });
                return response;
            }
            
            // Fallback mock response
            const mockResponse = {
                answer: "This is a mock answer with citations [1][2].",
                citations: [
                    {
                        id: 1,
                        sourceId: 'src-001',
                        docName: 'Sample Document.pdf',
                        page: 5,
                        snippet: 'This is a snippet from the document...',
                        fullText: 'This is the full text context from the document that contains the cited information.',
                        confidence: 0.95
                    },
                    {
                        id: 2,
                        sourceId: 'src-001',
                        docName: 'Sample Document.pdf',
                        page: 7,
                        snippet: 'Another relevant snippet...',
                        fullText: 'Another section of text that provides supporting evidence for the answer.',
                        confidence: 0.87
                    }
                ]
            };
            
            this.conversation.push({ question, response: mockResponse });
            return mockResponse;
        }
        
        renderCitation(citation) {
            return `
                <div class="citation-full-text">
                    <div class="mb-3">
                        <strong>Document:</strong> ${citation.docName}<br>
                        <strong>Page:</strong> ${citation.page}<br>
                        <strong>Confidence:</strong> ${Math.round(citation.confidence * 100)}%
                    </div>
                    <div>
                        ${citation.fullText.replace(citation.snippet, `<span class="citation-highlight">${citation.snippet}</span>`)}
                    </div>
                </div>
            `;
        }
        
        formatAnswerWithCitations(answer) {
            // Replace [1][2][3] with clickable citation links
            return answer.replace(/\[(\d+)\]/g, (match, num) => {
                return `<a href="#" class="citation-link" data-citation-id="${num}">[${num}]</a>`;
            });
        }
        
        render(messagesContainer, evidenceContainer) {
            if (!messagesContainer) return;
            
            if (this.conversation.length === 0) {
                messagesContainer.innerHTML = `
                    <div class="text-center text-muted py-5" id="emptyState">
                        <i class="bi bi-chat-dots" style="font-size: 3rem; opacity: 0.3;"></i>
                        <p class="mt-3">Ask a question about your sources</p>
                    </div>
                `;
                return;
            }
            
            messagesContainer.innerHTML = this.conversation.map(conv => `
                <div class="chat-message">
                    <div class="chat-message-question">
                        <div class="chat-message-label">Question</div>
                        <div class="chat-message-text">${conv.question}</div>
                    </div>
                    <div class="chat-message-answer">
                        <div class="chat-message-label">Answer</div>
                        <div class="chat-message-text">${this.formatAnswerWithCitations(conv.response.answer)}</div>
                    </div>
                </div>
            `).join('');
            
            // Render evidence panel for last response
            if (evidenceContainer && this.conversation.length > 0) {
                const lastResponse = this.conversation[this.conversation.length - 1].response;
                this.renderEvidencePanel(lastResponse.citations, evidenceContainer);
            }
        }
        
        renderEvidencePanel(citations, container) {
            if (!container || !citations || citations.length === 0) {
                container.innerHTML = `
                    <div class="text-center text-muted py-4">
                        <i class="bi bi-file-text" style="font-size: 2rem; opacity: 0.3;"></i>
                        <p class="mt-2 small">Citations will appear here</p>
                    </div>
                `;
                return;
            }
            
            container.innerHTML = citations.map(citation => `
                <div class="evidence-item" data-citation-id="${citation.id}">
                    <div class="mb-2">
                        <span class="evidence-number">${citation.id}</span>
                        <span class="evidence-doc">${citation.docName}</span>
                    </div>
                    <div class="evidence-page">Page ${citation.page}</div>
                    <div class="evidence-snippet">${citation.snippet}</div>
                    <div class="evidence-confidence">
                        Confidence: ${Math.round(citation.confidence * 100)}%
                    </div>
                </div>
            `).join('');
        }
    }
    
    // ==================== LearningToolsGenerator Component ====================
    
    class LearningToolsGenerator {
        constructor(notebookId) {
            this.notebookId = notebookId;
            this.tools = ['summary', 'studyGuide', 'flashcards', 'quiz', 'timeline', 'mindMap', 'examNotes'];
            this.currentTool = null;
            this.currentContent = null;
        }
        
        async generateTool(toolType) {
            if (typeof MockAPI !== 'undefined') {
                const result = await MockAPI.post(`/lumina/notebooks/${this.notebookId}/generate`, {
                    tool: toolType
                });
                return result;
            }
            
            // Fallback mock data
            return this.getMockToolData(toolType);
        }
        
        getMockToolData(toolType) {
            const mockData = {
                summary: {
                    type: 'summary',
                    content: 'This is a comprehensive summary of all indexed sources. It covers the main topics, key concepts, and important details from your study materials. The summary synthesizes information from multiple documents to provide a cohesive overview of the subject matter. Key themes include fundamental principles, practical applications, and important considerations for further study.'
                },
                studyGuide: {
                    type: 'studyGuide',
                    sections: [
                        {
                            title: 'Key Concepts',
                            items: [
                                'Fundamental principles and theories',
                                'Core methodologies and approaches',
                                'Essential terminology and definitions'
                            ]
                        },
                        {
                            title: 'Important Definitions',
                            items: [
                                'Primary term: A foundational concept in the field',
                                'Secondary term: An application of the primary concept',
                                'Advanced term: A complex integration of multiple concepts'
                            ]
                        },
                        {
                            title: 'Practice Applications',
                            items: [
                                'Real-world scenario 1',
                                'Case study example 2',
                                'Problem-solving approach 3'
                            ]
                        }
                    ]
                },
                flashcards: {
                    type: 'flashcards',
                    cards: [
                        { 
                            question: 'What is the main concept discussed in the materials?', 
                            answer: 'The main concept is the foundational principle that underlies all subsequent topics and applications.', 
                            difficulty: 'medium' 
                        },
                        { 
                            question: 'Define the key term from chapter 1', 
                            answer: 'The key term refers to the specific methodology used to approach problems in this domain.', 
                            difficulty: 'easy' 
                        },
                        { 
                            question: 'How do you apply the advanced technique?', 
                            answer: 'The advanced technique is applied by first analyzing the context, then selecting appropriate tools, and finally implementing the solution systematically.', 
                            difficulty: 'hard' 
                        },
                        { 
                            question: 'What are the three main categories?', 
                            answer: 'The three main categories are: theoretical foundations, practical applications, and advanced extensions.', 
                            difficulty: 'medium' 
                        }
                    ]
                },
                quiz: {
                    type: 'quiz',
                    questions: [
                        {
                            question: 'What is the correct definition of the primary concept?',
                            options: [
                                'A simple approach to solving problems',
                                'A comprehensive framework for understanding the domain',
                                'A specific tool used in limited contexts',
                                'An outdated methodology'
                            ],
                            correctAnswer: 1,
                            explanation: 'Option B is correct because the primary concept provides a comprehensive framework that encompasses multiple aspects of the domain.'
                        },
                        {
                            question: 'Which of the following is NOT a key principle?',
                            options: [
                                'Systematic analysis',
                                'Random guessing',
                                'Evidence-based reasoning',
                                'Iterative refinement'
                            ],
                            correctAnswer: 1,
                            explanation: 'Random guessing is not a key principle. All other options represent fundamental approaches in the methodology.'
                        },
                        {
                            question: 'What is the best approach for complex problems?',
                            options: [
                                'Ignore the complexity',
                                'Break down into smaller parts',
                                'Use only one method',
                                'Avoid documentation'
                            ],
                            correctAnswer: 1,
                            explanation: 'Breaking down complex problems into smaller, manageable parts is the recommended approach for effective problem-solving.'
                        }
                    ]
                },
                timeline: {
                    type: 'timeline',
                    events: [
                        { date: '2024-01-15', content: 'Introduction to fundamental concepts and historical context' },
                        { date: '2024-02-01', content: 'Development of core methodologies and theoretical frameworks' },
                        { date: '2024-02-20', content: 'Application of principles to real-world scenarios' },
                        { date: '2024-03-10', content: 'Advanced techniques and modern innovations' },
                        { date: '2024-03-25', content: 'Integration and synthesis of all concepts' }
                    ]
                },
                mindMap: {
                    type: 'mindMap',
                    content: `
                        <div class="text-center">
                            <div class="mb-4">
                                <div class="badge bg-primary fs-5 p-3">Central Concept</div>
                            </div>
                            <div class="row g-3">
                                <div class="col-md-4">
                                    <div class="badge bg-secondary p-2 mb-2">Branch 1: Foundations</div>
                                    <div class="small">→ Sub-topic A</div>
                                    <div class="small">→ Sub-topic B</div>
                                </div>
                                <div class="col-md-4">
                                    <div class="badge bg-secondary p-2 mb-2">Branch 2: Applications</div>
                                    <div class="small">→ Use case 1</div>
                                    <div class="small">→ Use case 2</div>
                                </div>
                                <div class="col-md-4">
                                    <div class="badge bg-secondary p-2 mb-2">Branch 3: Advanced</div>
                                    <div class="small">→ Technique X</div>
                                    <div class="small">→ Technique Y</div>
                                </div>
                            </div>
                        </div>
                    `
                },
                examNotes: {
                    type: 'examNotes',
                    content: `
                        <h6 class="text-primary mb-3">Essential Points for Exam</h6>
                        <ul class="list-unstyled">
                            <li class="mb-2">✓ <strong>Key Concept 1:</strong> Remember the fundamental principle and its applications</li>
                            <li class="mb-2">✓ <strong>Key Concept 2:</strong> Understand the relationship between theory and practice</li>
                            <li class="mb-2">✓ <strong>Key Concept 3:</strong> Be able to analyze and solve problems systematically</li>
                            <li class="mb-2">✓ <strong>Important Formula:</strong> X = Y + Z (where X represents the outcome)</li>
                            <li class="mb-2">✓ <strong>Common Mistakes:</strong> Avoid confusing similar terms; always check assumptions</li>
                            <li class="mb-2">✓ <strong>Exam Tips:</strong> Read questions carefully, manage time effectively, show your work</li>
                        </ul>
                    `
                }
            };
            
            return mockData[toolType] || { type: toolType, content: 'Generated content' };
        }
        
        async generateAudioOverview() {
            if (typeof MockAPI !== 'undefined') {
                const podcast = await MockAPI.post(`/lumina/notebooks/${this.notebookId}/audio`);
                return podcast;
            }
            
            return {
                script: `Host 1: Welcome to the Lumina Learning Podcast! Today we're diving into your study materials.
                
Host 2: That's right! We've analyzed all your sources and we're here to give you a comprehensive overview.

Host 1: Let's start with the fundamental concepts. The core idea here is really fascinating...

Host 2: Absolutely! And what's interesting is how it connects to practical applications.

Host 1: Exactly. Students often struggle with this, but once you understand the framework, everything clicks.

Host 2: We should also mention the key terminology that will be essential for your exam.

Host 1: Great point! Let's break those down one by one...

[Podcast continues with detailed discussion of study materials]`,
                audioUrl: 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=',
                duration: 600
            };
        }
        
        async generateVideoOverview() {
            if (typeof MockAPI !== 'undefined') {
                const video = await MockAPI.post(`/lumina/notebooks/${this.notebookId}/video`);
                return video;
            }
            
            return {
                slides: [
                    'Introduction to Key Concepts',
                    'Fundamental Principles',
                    'Practical Applications',
                    'Advanced Techniques',
                    'Summary and Review'
                ],
                videoUrl: 'data:video/mp4;base64,AAAAIGZ0eXBpc29tAAACAGlzb21pc28yYXZjMW1wNDEAAAAIZnJlZQAAAAhtZGF0AA==',
                frameCount: 20
            };
        }
        
        render(containerElement, titleElement, currentToolType, currentToolData) {
            if (!containerElement) return;
            
            this.currentTool = currentToolType;
            this.currentContent = currentToolData;
            
            // Update title
            if (titleElement) {
                const titles = {
                    summary: 'Summary',
                    studyGuide: 'Study Guide',
                    flashcards: 'Flashcards',
                    quiz: 'Quiz',
                    timeline: 'Timeline',
                    mindMap: 'Mind Map',
                    examNotes: 'Exam Notes',
                    audio: 'Audio Overview',
                    video: 'Video Overview'
                };
                titleElement.textContent = titles[currentToolType] || 'Generated Content';
            }
            
            // Render based on tool type
            switch (currentToolType) {
                case 'summary':
                    containerElement.innerHTML = this.renderSummary(currentToolData);
                    break;
                case 'studyGuide':
                    containerElement.innerHTML = this.renderStudyGuide(currentToolData);
                    break;
                case 'flashcards':
                    containerElement.innerHTML = this.renderFlashcards(currentToolData);
                    this.attachFlashcardHandlers();
                    break;
                case 'quiz':
                    containerElement.innerHTML = this.renderQuiz(currentToolData);
                    break;
                case 'timeline':
                    containerElement.innerHTML = this.renderTimeline(currentToolData);
                    break;
                case 'mindMap':
                    containerElement.innerHTML = this.renderMindMap(currentToolData);
                    break;
                case 'examNotes':
                    containerElement.innerHTML = this.renderExamNotes(currentToolData);
                    break;
                case 'audio':
                    containerElement.innerHTML = this.renderAudioPlayer(currentToolData);
                    break;
                case 'video':
                    containerElement.innerHTML = this.renderVideoPlayer(currentToolData);
                    break;
                default:
                    containerElement.innerHTML = '<p>Unknown tool type</p>';
            }
        }
        
        renderSummary(data) {
            return `<div class="generated-summary">${data.content}</div>`;
        }
        
        renderStudyGuide(data) {
            return data.sections.map(section => `
                <div class="study-guide-section">
                    <h6>${section.title}</h6>
                    <ul>
                        ${section.items.map(item => `<li>${item}</li>`).join('')}
                    </ul>
                </div>
            `).join('');
        }
        
        renderFlashcards(data) {
            return data.cards.map((card, index) => `
                <div class="flashcard" data-card-index="${index}">
                    <div class="flashcard-front">
                        <div class="flashcard-label">Question</div>
                        <div class="flashcard-content">${card.question}</div>
                        <div class="text-muted small mt-2">Click to reveal answer</div>
                    </div>
                    <div class="flashcard-back">
                        <div class="flashcard-label">Answer</div>
                        <div class="flashcard-content">${card.answer}</div>
                        <div class="text-muted small mt-2">Difficulty: ${card.difficulty}</div>
                    </div>
                </div>
            `).join('');
        }
        
        renderQuiz(data) {
            return data.questions.map((q, qIndex) => `
                <div class="quiz-question">
                    <div class="quiz-question-text">${qIndex + 1}. ${q.question}</div>
                    <div class="quiz-options">
                        ${q.options.map((option, oIndex) => `
                            <div class="quiz-option" data-question="${qIndex}" data-option="${oIndex}">
                                ${String.fromCharCode(65 + oIndex)}. ${option}
                            </div>
                        `).join('')}
                    </div>
                    <div class="quiz-explanation mt-3" style="display: none;">
                        <div class="alert alert-info">
                            <strong>Explanation:</strong> ${q.explanation}
                        </div>
                    </div>
                </div>
            `).join('');
        }
        
        renderTimeline(data) {
            return data.events.map(event => `
                <div class="timeline-item">
                    <div class="timeline-marker"></div>
                    <div class="timeline-date">${event.date}</div>
                    <div class="timeline-content">${event.content}</div>
                </div>
            `).join('');
        }
        
        renderMindMap(data) {
            return data.content;
        }
        
        renderExamNotes(data) {
            return data.content;
        }
        
        renderAudioPlayer(data) {
            return `
                <div class="media-player">
                    <h6 class="mb-3">AI-Generated Podcast</h6>
                    <div class="mb-3">
                        <audio controls>
                            <source src="${data.audioUrl}" type="audio/wav">
                            Your browser does not support the audio element.
                        </audio>
                    </div>
                    <div class="text-muted small">Duration: ${Math.floor(data.duration / 60)} minutes</div>
                    <div class="media-controls">
                        <button class="btn btn-sm btn-outline-primary" onclick="this.previousElementSibling.querySelector('audio').play()">
                            <i class="bi bi-play-fill"></i> Play
                        </button>
                        <button class="btn btn-sm btn-outline-primary" onclick="this.previousElementSibling.previousElementSibling.querySelector('audio').pause()">
                            <i class="bi bi-pause-fill"></i> Pause
                        </button>
                        <button class="btn btn-sm btn-outline-primary" id="downloadAudioBtn">
                            <i class="bi bi-download"></i> Download
                        </button>
                    </div>
                    <div class="mt-4">
                        <h6>Podcast Script</h6>
                        <div class="text-start" style="white-space: pre-line; max-height: 300px; overflow-y: auto;">
                            ${data.script}
                        </div>
                    </div>
                </div>
            `;
        }
        
        renderVideoPlayer(data) {
            return `
                <div class="media-player">
                    <h6 class="mb-3">Slide-Based Video Overview</h6>
                    <div class="mb-3">
                        <video controls width="600">
                            <source src="${data.videoUrl}" type="video/mp4">
                            Your browser does not support the video element.
                        </video>
                    </div>
                    <div class="text-muted small">Total Frames: ${data.frameCount}</div>
                    <div class="media-controls">
                        <button class="btn btn-sm btn-outline-primary" onclick="this.previousElementSibling.querySelector('video').play()">
                            <i class="bi bi-play-fill"></i> Play
                        </button>
                        <button class="btn btn-sm btn-outline-primary" onclick="this.previousElementSibling.previousElementSibling.querySelector('video').pause()">
                            <i class="bi bi-pause-fill"></i> Pause
                        </button>
                        <button class="btn btn-sm btn-outline-primary" id="downloadVideoBtn">
                            <i class="bi bi-download"></i> Download
                        </button>
                    </div>
                    <div class="mt-4">
                        <h6>Slides</h6>
                        <div class="d-flex flex-wrap gap-2">
                            ${data.slides.map((slide, index) => `
                                <div class="badge bg-secondary p-2">${index + 1}. ${slide}</div>
                            `).join('')}
                        </div>
                    </div>
                </div>
            `;
        }
        
        attachFlashcardHandlers() {
            setTimeout(() => {
                const flashcards = document.querySelectorAll('.flashcard');
                flashcards.forEach(card => {
                    card.addEventListener('click', () => {
                        card.classList.toggle('flipped');
                    });
                });
            }, 100);
        }
    }
    
    // ==================== LuminaExporter Component ====================
    
    class LuminaExporter {
        /**
         * Export content as PDF using browser print API
         * @param {string} content - HTML content to export
         * @param {string} filename - Name for the PDF file
         */
        async exportAsPDF(content, filename) {
            try {
                // Use browser print API
                const printWindow = window.open('', '_blank');
                printWindow.document.write(`
                    <html>
                    <head>
                        <title>${filename}</title>
                        <style>
                            body { 
                                font-family: Arial, sans-serif; 
                                padding: 20px; 
                                max-width: 800px;
                                margin: 0 auto;
                            }
                            h1, h2, h3, h4, h5, h6 { color: #6366f1; }
                            .flashcard, .quiz-question, .timeline-item { 
                                page-break-inside: avoid; 
                                margin-bottom: 20px;
                            }
                            @media print {
                                body { padding: 10px; }
                            }
                        </style>
                    </head>
                    <body>
                        <h1>${filename}</h1>
                        ${content}
                    </body>
                    </html>
                `);
                printWindow.document.close();
                printWindow.print();
                
                // Show success notification
                this.showSuccessNotification('PDF export initiated successfully');
                
            } catch (error) {
                console.error('PDF export error:', error);
                this.showErrorNotification('Failed to export PDF');
                throw error;
            }
        }
        
        /**
         * Export flashcards in CSV or Anki format
         * @param {Array} flashcards - Array of flashcard objects
         * @param {string} format - Export format ('csv' or 'anki')
         */
        async exportFlashcards(flashcards, format) {
            try {
                let content;
                let filename;
                let mimeType = 'text/plain';
                
                if (format === 'csv') {
                    // CSV format with proper escaping
                    content = 'Question,Answer,Difficulty\n' + flashcards.map(fc => {
                        const question = `"${(fc.question || '').replace(/"/g, '""')}"`;
                        const answer = `"${(fc.answer || '').replace(/"/g, '""')}"`;
                        const difficulty = fc.difficulty || 'medium';
                        return `${question},${answer},${difficulty}`;
                    }).join('\n');
                    filename = 'flashcards.csv';
                    mimeType = 'text/csv';
                } else if (format === 'anki') {
                    // Anki format (tab-separated)
                    content = flashcards.map(fc => 
                        `${fc.question}\t${fc.answer}`
                    ).join('\n');
                    filename = 'flashcards.txt';
                }
                
                this.downloadFile(content, filename, mimeType);
                
                // Show success notification
                this.showSuccessNotification(`Flashcards exported as ${format.toUpperCase()}`);
                
            } catch (error) {
                console.error('Flashcard export error:', error);
                this.showErrorNotification('Failed to export flashcards');
                throw error;
            }
        }
        
        /**
         * Download audio file
         * @param {string} audioUrl - URL or data URL of the audio
         * @param {string} filename - Name for the downloaded file
         */
        async downloadAudio(audioUrl, filename = 'lumina-audio-overview.wav') {
            try {
                const a = document.createElement('a');
                a.href = audioUrl;
                a.download = filename;
                document.body.appendChild(a);
                a.click();
                document.body.removeChild(a);
                
                // Show success notification
                this.showSuccessNotification('Audio downloaded successfully');
                
            } catch (error) {
                console.error('Audio download error:', error);
                this.showErrorNotification('Failed to download audio');
                throw error;
            }
        }
        
        /**
         * Download video file
         * @param {string} videoUrl - URL or data URL of the video
         * @param {string} filename - Name for the downloaded file
         */
        async downloadVideo(videoUrl, filename = 'lumina-video-overview.mp4') {
            try {
                const a = document.createElement('a');
                a.href = videoUrl;
                a.download = filename;
                document.body.appendChild(a);
                a.click();
                document.body.removeChild(a);
                
                // Show success notification
                this.showSuccessNotification('Video downloaded successfully');
                
            } catch (error) {
                console.error('Video download error:', error);
                this.showErrorNotification('Failed to download video');
                throw error;
            }
        }
        
        /**
         * Generic file download helper
         * @param {string} content - File content
         * @param {string} filename - Name for the downloaded file
         * @param {string} mimeType - MIME type of the file
         */
        downloadFile(content, filename, mimeType = 'text/plain') {
            const blob = new Blob([content], { type: mimeType });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = filename;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
        }
        
        /**
         * Show success notification
         * @param {string} message - Success message to display
         */
        showSuccessNotification(message) {
            if (typeof Toast !== 'undefined') {
                Toast.show(message, 'success');
            } else {
                console.log('Success:', message);
            }
        }
        
        /**
         * Show error notification
         * @param {string} message - Error message to display
         */
        showErrorNotification(message) {
            if (typeof Toast !== 'undefined') {
                Toast.show(message, 'error');
            } else {
                console.error('Error:', message);
            }
        }
    }
    
    // ==================== LuminaStatistics Component ====================
    
    class LuminaStatistics {
        async loadStats() {
            if (typeof MockAPI !== 'undefined') {
                return await MockAPI.get('/lumina/statistics');
            }
            
            return {
                sourcesIndexed: 0,
                totalNotebooks: 0,
                queriesAsked: 0,
                studyTimeSaved: 0
            };
        }
        
        render(containerIds) {
            this.loadStats().then(stats => {
                if (containerIds.sourcesIndexed) {
                    document.getElementById(containerIds.sourcesIndexed).textContent = stats.sourcesIndexed;
                }
                if (containerIds.totalNotebooks) {
                    document.getElementById(containerIds.totalNotebooks).textContent = stats.totalNotebooks;
                }
                if (containerIds.queriesAsked) {
                    document.getElementById(containerIds.queriesAsked).textContent = stats.queriesAsked;
                }
                if (containerIds.studyTimeSaved) {
                    document.getElementById(containerIds.studyTimeSaved).textContent = formatTimeSaved(stats.studyTimeSaved);
                }
            });
        }
    }
    
    // ==================== TeacherNotebookManager Component ====================
    
    class TeacherNotebookManager {
        constructor(teacherId) {
            this.teacherId = teacherId;
            this.sharedNotebooks = [];
        }
        
        async loadSharedNotebooks() {
            // Load shared notebooks from Mock API
            if (typeof MockAPI !== 'undefined') {
                this.sharedNotebooks = await MockAPI.get(`/lumina/teachers/${this.teacherId}/shared-notebooks`) || [];
            } else {
                this.sharedNotebooks = [];
            }
            return this.sharedNotebooks;
        }
        
        async shareNotebook(notebookId, classId) {
            const shareData = {
                notebookId: notebookId,
                teacherId: this.teacherId,
                classId: classId,
                sharedAt: Date.now()
            };
            
            if (typeof MockAPI !== 'undefined') {
                await MockAPI.post('/lumina/shared-notebooks', shareData);
            }
            
            return shareData;
        }
        
        async unshareNotebook(notebookId, classId) {
            if (typeof MockAPI !== 'undefined') {
                await MockAPI.delete(`/lumina/shared-notebooks/${notebookId}/${classId}`);
            }
        }
        
        render(containerId) {
            const container = document.getElementById(containerId);
            if (!container) return;
            
            this.loadSharedNotebooks().then(notebooks => {
                if (notebooks.length === 0) {
                    container.innerHTML = `
                        <div class="glass-card p-5 text-center">
                            <i class="bi bi-folder-x" style="font-size: 3rem; color: var(--text-secondary);"></i>
                            <h5 class="mt-3 mb-2">No Shared Notebooks</h5>
                            <p class="text-secondary">Share notebooks with your class to help students learn.</p>
                        </div>
                    `;
                    return;
                }
                
                let html = '<div class="row g-4">';
                notebooks.forEach(notebook => {
                    html += `
                        <div class="col-md-6 col-lg-4">
                            <div class="glass-card p-4">
                                <div class="d-flex justify-content-between align-items-start mb-3">
                                    <div>
                                        <h6 class="mb-1">${notebook.name}</h6>
                                        <small class="text-secondary">Shared ${formatDate(notebook.sharedAt)}</small>
                                    </div>
                                    <div class="dropdown">
                                        <button class="btn btn-link text-white p-0" data-bs-toggle="dropdown">
                                            <i class="bi bi-three-dots-vertical"></i>
                                        </button>
                                        <ul class="dropdown-menu dropdown-menu-end dropdown-menu-glass">
                                            <li><a class="dropdown-item-glass" href="#" onclick="Lumina.viewSharedNotebook('${notebook.id}')">
                                                <i class="bi bi-eye me-2"></i>View
                                            </a></li>
                                            <li><a class="dropdown-item-glass" href="#" onclick="Lumina.unshareNotebook('${notebook.id}', '${notebook.classId}')">
                                                <i class="bi bi-x-circle me-2"></i>Unshare
                                            </a></li>
                                        </ul>
                                    </div>
                                </div>
                                <div class="d-flex gap-3 text-secondary small">
                                    <span><i class="bi bi-file-earmark me-1"></i>${notebook.sourceCount || 0} sources</span>
                                    <span><i class="bi bi-people me-1"></i>${notebook.studentCount || 0} students</span>
                                </div>
                            </div>
                        </div>
                    `;
                });
                html += '</div>';
                container.innerHTML = html;
            });
        }
    }
    
    // ==================== Public API ====================
    
    return {
        // Utility functions
        generateId,
        delay,
        formatDate,
        formatTimeSaved,
        
        // Component classes
        NotebookManager,
        SourceUploader,
        RAGChatInterface,
        LearningToolsGenerator,
        LuminaExporter,
        LuminaStatistics,
        TeacherNotebookManager,
        
        // Initialization functions (to be implemented in task 4)
        initDashboard: function() {
            console.log('Lumina Dashboard initialized');
        },
        
        initNotebookView: function() {
            console.log('Lumina Notebook View initialized');
            
            // Get notebook ID and student ID from URL parameters
            const urlParams = new URLSearchParams(window.location.search);
            const notebookId = urlParams.get('notebook_id');
            const studentId = urlParams.get('student_id') || localStorage.getItem('studentId');
            const status = urlParams.get('status');
            
            // Show status message if present
            if (status === 'success') {
                if (typeof UI !== 'undefined' && UI.showToast) {
                    UI.showToast('Notebook created successfully!', 'success');
                }
            } else if (status === 'error') {
                const message = urlParams.get('message') || 'An error occurred';
                if (typeof UI !== 'undefined' && UI.showToast) {
                    UI.showToast(message, 'error');
                }
            }
            
            // Load notebooks data from JS endpoint if student ID is available
            if (studentId) {
                // Load notebooks list using script tag
                const script = document.createElement('script');
                script.src = `/api/lumina/notebooks/${studentId}.js`;
                script.onload = () => {
                    // Check if window.__LUMINA_NOTEBOOKS is available
                    if (window.__LUMINA_NOTEBOOKS) {
                        this.renderNotebooksList(window.__LUMINA_NOTEBOOKS);
                    }
                };
                script.onerror = () => {
                    console.error('Failed to load notebooks data');
                };
                document.head.appendChild(script);
            }
            
            // If specific notebook ID is provided, load that notebook's details
            if (notebookId && window.__LUMINA_NOTEBOOKS) {
                const notebook = window.__LUMINA_NOTEBOOKS.find(nb => nb.id == notebookId);
                if (notebook) {
                    this.displayNotebookDetails(notebook);
                }
            }
        },
        
        renderNotebooksList: function(notebooks) {
            // This function can be used to display notebooks in a list view
            console.log('Loaded notebooks:', notebooks);
            
            // Update notebook title if we're viewing a specific notebook
            const urlParams = new URLSearchParams(window.location.search);
            const notebookId = urlParams.get('notebook_id');
            
            if (notebookId && notebooks) {
                const notebook = notebooks.find(nb => nb.id == notebookId);
                if (notebook) {
                    this.displayNotebookDetails(notebook);
                }
            }
        },
        
        displayNotebookDetails: function(notebook) {
            // Update notebook title
            const titleElement = document.getElementById('notebookTitle');
            if (titleElement) {
                titleElement.textContent = notebook.name;
            }
            
            // Update source count
            const sourceCountElement = document.getElementById('notebookSourceCount');
            if (sourceCountElement) {
                sourceCountElement.textContent = notebook.source_count || 0;
            }
            
            // Update query count (placeholder for now)
            const queryCountElement = document.getElementById('notebookQueryCount');
            if (queryCountElement) {
                queryCountElement.textContent = 0; // Will be updated when query history is implemented
            }
            
            // Update created date
            const createdDateElement = document.getElementById('notebookCreatedDate');
            if (createdDateElement && notebook.created_at) {
                const date = new Date(notebook.created_at);
                createdDateElement.textContent = date.toLocaleDateString('en-US', { 
                    year: 'numeric', 
                    month: 'short', 
                    day: 'numeric' 
                });
            }
            
            // Update sources list (placeholder for now)
            const sourcesListElement = document.getElementById('sourcesList');
            if (sourcesListElement) {
                if (notebook.source_count === 0) {
                    sourcesListElement.innerHTML = `
                        <div class="text-center text-muted py-5">
                            <i class="bi bi-file-earmark-text" style="font-size: 3rem; opacity: 0.3;"></i>
                            <p class="mt-3">No sources uploaded yet</p>
                            <button class="btn btn-primary mt-2" onclick="Navigation.navigateTo('lumina-upload')">
                                <i class="bi bi-plus-circle me-1"></i> Upload First Source
                            </button>
                        </div>
                    `;
                } else {
                    sourcesListElement.innerHTML = `
                        <div class="text-center text-muted py-3">
                            <p>Loading sources...</p>
                        </div>
                    `;
                }
            }
        },
        
        initUploadInterface: function(notebookId) {
            console.log('Lumina Upload Interface initialized');
            
            // Get notebook ID from URL or localStorage
            const urlParams = new URLSearchParams(window.location.search);
            const currentNotebookId = notebookId || urlParams.get('notebookId') || localStorage.getItem('currentNotebookId');
            
            if (!currentNotebookId) {
                console.warn('No notebook ID provided');
                return;
            }
            
            // Initialize SourceUploader
            const uploader = new this.SourceUploader(currentNotebookId);
            
            // Load existing sources from Mock API
            if (typeof MockAPI !== 'undefined') {
                MockAPI.get(`/lumina/notebooks/${currentNotebookId}/sources`).then(sources => {
                    if (sources && sources.length > 0) {
                        uploader.sources = sources;
                        uploader.render(document.getElementById('uploadedSourcesList'));
                        attachDeleteHandlers();
                    }
                });
            }
            
            // Handle status changes
            uploader.onStatusChange((sourceId, status) => {
                uploader.render(document.getElementById('uploadedSourcesList'));
                attachDeleteHandlers();
            });
            
            // Upload type card handlers
            const uploadTypeCards = document.querySelectorAll('.upload-type-card');
            uploadTypeCards.forEach(card => {
                card.addEventListener('click', () => {
                    const type = card.dataset.type;
                    handleUploadType(type);
                });
            });
            
            // File input handlers
            const fileInputs = {
                pdf: document.getElementById('pdfInput'),
                docx: document.getElementById('docxInput'),
                txt: document.getElementById('txtInput'),
                audio: document.getElementById('audioInput'),
                video: document.getElementById('videoInput')
            };
            
            Object.keys(fileInputs).forEach(type => {
                const input = fileInputs[type];
                if (input) {
                    input.addEventListener('change', (e) => {
                        const file = e.target.files[0];
                        if (file) {
                            handleFileUpload(file, type);
                        }
                        // Reset input
                        input.value = '';
                    });
                }
            });
            
            // URL/YouTube modal handlers
            const urlModal = document.getElementById('urlInputModal');
            const urlInput = document.getElementById('urlInput');
            const urlSubmitBtn = document.getElementById('urlSubmitBtn');
            let currentUrlType = 'url';
            
            if (urlSubmitBtn) {
                urlSubmitBtn.addEventListener('click', () => {
                    const url = urlInput.value.trim();
                    if (url) {
                        handleUrlUpload(url, currentUrlType);
                        urlInput.value = '';
                        // Close modal
                        const modalInstance = bootstrap.Modal.getInstance(urlModal);
                        if (modalInstance) {
                            modalInstance.hide();
                        }
                    }
                });
            }
            
            // Handle upload type selection
            function handleUploadType(type) {
                if (type === 'url' || type === 'youtube') {
                    currentUrlType = type;
                    const modalTitle = document.getElementById('urlInputModalTitle');
                    if (modalTitle) {
                        modalTitle.textContent = type === 'youtube' ? 'Enter YouTube URL' : 'Enter URL';
                    }
                    if (urlInput) {
                        urlInput.placeholder = type === 'youtube' ? 'https://youtube.com/watch?v=...' : 'https://example.com';
                    }
                    // Show modal
                    const modalInstance = new bootstrap.Modal(urlModal);
                    modalInstance.show();
                } else {
                    // Trigger file input
                    const input = fileInputs[type];
                    if (input) {
                        input.click();
                    }
                }
            }
            
            // Handle file upload
            async function handleFileUpload(file, type) {
                try {
                    await uploader.uploadSource(file, type);
                    uploader.render(document.getElementById('uploadedSourcesList'));
                    attachDeleteHandlers();
                    
                    // Show success toast
                    if (typeof Toast !== 'undefined') {
                        Toast.show('Source uploaded successfully', 'success');
                    }
                } catch (error) {
                    console.error('Upload error:', error);
                    if (typeof Toast !== 'undefined') {
                        Toast.show('Failed to upload source', 'error');
                    }
                }
            }
            
            // Handle URL upload
            async function handleUrlUpload(url, type) {
                try {
                    const fileObj = { url: url, name: url };
                    await uploader.uploadSource(fileObj, type);
                    uploader.render(document.getElementById('uploadedSourcesList'));
                    attachDeleteHandlers();
                    
                    // Show success toast
                    if (typeof Toast !== 'undefined') {
                        Toast.show('Source uploaded successfully', 'success');
                    }
                } catch (error) {
                    console.error('Upload error:', error);
                    if (typeof Toast !== 'undefined') {
                        Toast.show('Failed to upload source', 'error');
                    }
                }
            }
            
            // Attach delete handlers to source items
            function attachDeleteHandlers() {
                const deleteButtons = document.querySelectorAll('.delete-source-btn');
                deleteButtons.forEach(btn => {
                    btn.addEventListener('click', async () => {
                        const sourceId = btn.dataset.sourceId;
                        if (confirm('Are you sure you want to delete this source?')) {
                            try {
                                await uploader.deleteSource(sourceId);
                                uploader.render(document.getElementById('uploadedSourcesList'));
                                attachDeleteHandlers();
                                
                                if (typeof Toast !== 'undefined') {
                                    Toast.show('Source deleted successfully', 'success');
                                }
                            } catch (error) {
                                console.error('Delete error:', error);
                                if (typeof Toast !== 'undefined') {
                                    Toast.show('Failed to delete source', 'error');
                                }
                            }
                        }
                    });
                });
            }
        },
        
        initChatInterface: function(notebookId) {
            console.log('Lumina Chat Interface initialized');
            
            // Get notebook ID from URL or localStorage
            const urlParams = new URLSearchParams(window.location.search);
            const currentNotebookId = notebookId || urlParams.get('notebookId') || localStorage.getItem('currentNotebookId');
            
            if (!currentNotebookId) {
                console.warn('No notebook ID provided');
                // Show message to upload sources first
                const messagesContainer = document.getElementById('chatMessages');
                if (messagesContainer) {
                    messagesContainer.innerHTML = `
                        <div class="text-center text-muted py-5">
                            <i class="bi bi-exclamation-triangle" style="font-size: 3rem; opacity: 0.3;"></i>
                            <p class="mt-3">Please select a notebook first</p>
                            <button class="btn btn-primary mt-2" onclick="Navigation.navigateTo('lumina-dashboard')">
                                Go to Lumina Dashboard
                            </button>
                        </div>
                    `;
                }
                return;
            }
            
            // Check if notebook has sources
            if (typeof MockAPI !== 'undefined') {
                MockAPI.get(`/lumina/notebooks/${currentNotebookId}/sources`).then(sources => {
                    if (!sources || sources.length === 0) {
                        // Show message to upload sources first
                        const messagesContainer = document.getElementById('chatMessages');
                        if (messagesContainer) {
                            messagesContainer.innerHTML = `
                                <div class="text-center text-muted py-5">
                                    <i class="bi bi-cloud-upload" style="font-size: 3rem; opacity: 0.3;"></i>
                                    <p class="mt-3">No sources indexed yet. Please upload sources first.</p>
                                    <button class="btn btn-primary mt-2" onclick="Navigation.navigateTo('lumina-upload', '?notebookId=${currentNotebookId}')">
                                        Upload Sources
                                    </button>
                                </div>
                            `;
                        }
                        // Disable chat input
                        const chatInput = document.getElementById('chatInput');
                        const sendBtn = document.getElementById('sendQuestionBtn');
                        if (chatInput) chatInput.disabled = true;
                        if (sendBtn) sendBtn.disabled = true;
                        return;
                    }
                });
            }
            
            // Initialize RAGChatInterface
            const chatInterface = new this.RAGChatInterface(currentNotebookId);
            
            // Get DOM elements
            const chatInput = document.getElementById('chatInput');
            const sendBtn = document.getElementById('sendQuestionBtn');
            const messagesContainer = document.getElementById('chatMessages');
            const evidencePanel = document.getElementById('evidencePanel');
            const citationModal = document.getElementById('citationModal');
            const citationModalBody = document.getElementById('citationModalBody');
            
            // Handle send question
            async function handleSendQuestion() {
                const question = chatInput.value.trim();
                if (!question) return;
                
                // Disable input while processing
                chatInput.disabled = true;
                sendBtn.disabled = true;
                
                try {
                    // Ask question
                    const response = await chatInterface.askQuestion(question);
                    
                    // Clear input
                    chatInput.value = '';
                    
                    // Render conversation
                    chatInterface.render(messagesContainer, evidencePanel);
                    
                    // Attach citation click handlers
                    attachCitationHandlers(response.citations);
                    
                    // Scroll to bottom
                    messagesContainer.scrollTop = messagesContainer.scrollHeight;
                    
                } catch (error) {
                    console.error('Error asking question:', error);
                    if (typeof Toast !== 'undefined') {
                        Toast.show('Failed to get answer', 'error');
                    }
                } finally {
                    // Re-enable input
                    chatInput.disabled = false;
                    sendBtn.disabled = false;
                    chatInput.focus();
                }
            }
            
            // Send button click handler
            if (sendBtn) {
                sendBtn.addEventListener('click', handleSendQuestion);
            }
            
            // Enter key handler (Shift+Enter for new line, Enter to send)
            if (chatInput) {
                chatInput.addEventListener('keydown', (e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault();
                        handleSendQuestion();
                    }
                });
            }
            
            // Attach citation click handlers
            function attachCitationHandlers(citations) {
                const citationLinks = document.querySelectorAll('.citation-link');
                citationLinks.forEach(link => {
                    link.addEventListener('click', (e) => {
                        e.preventDefault();
                        const citationId = parseInt(link.dataset.citationId);
                        const citation = citations.find(c => c.id === citationId);
                        
                        if (citation) {
                            // Render citation in modal
                            citationModalBody.innerHTML = chatInterface.renderCitation(citation);
                            
                            // Show modal
                            const modalInstance = new bootstrap.Modal(citationModal);
                            modalInstance.show();
                        }
                    });
                });
            }
        },
        
        initLearningTools: function() {
            console.log('Lumina Learning Tools initialized');
            
            // Get notebook ID from URL or localStorage
            const urlParams = new URLSearchParams(window.location.search);
            const currentNotebookId = urlParams.get('notebookId') || localStorage.getItem('currentNotebookId');
            
            if (!currentNotebookId) {
                console.warn('No notebook ID provided');
                // Show message to select notebook first
                const contentContainer = document.getElementById('generatedContentContainer');
                if (contentContainer) {
                    contentContainer.style.display = 'block';
                    document.getElementById('generatedContent').innerHTML = `
                        <div class="text-center text-muted py-5">
                            <i class="bi bi-exclamation-triangle" style="font-size: 3rem; opacity: 0.3;"></i>
                            <p class="mt-3">Please select a notebook first</p>
                            <button class="btn btn-primary mt-2" onclick="Navigation.navigateTo('lumina-dashboard')">
                                Go to Lumina Dashboard
                            </button>
                        </div>
                    `;
                }
                return;
            }
            
            // Initialize LearningToolsGenerator
            const toolsGenerator = new this.LearningToolsGenerator(currentNotebookId);
            const exporter = new this.LuminaExporter();
            
            // Get DOM elements
            const contentContainer = document.getElementById('generatedContentContainer');
            const contentTitle = document.getElementById('generatedContentTitle');
            const contentDiv = document.getElementById('generatedContent');
            const exportPdfBtn = document.getElementById('exportPdfBtn');
            const exportFlashcardsBtn = document.getElementById('exportFlashcardsBtn');
            const generateAudioBtn = document.getElementById('generateAudioBtn');
            const generateVideoBtn = document.getElementById('generateVideoBtn');
            
            // Tool button handlers
            const toolButtons = document.querySelectorAll('[data-tool]');
            toolButtons.forEach(btn => {
                btn.addEventListener('click', async () => {
                    const toolType = btn.dataset.tool;
                    
                    // Show loading state
                    contentContainer.style.display = 'block';
                    contentDiv.innerHTML = `
                        <div class="text-center py-5">
                            <div class="spinner-border text-primary" role="status">
                                <span class="visually-hidden">Loading...</span>
                            </div>
                            <p class="mt-3">Generating ${toolType}...</p>
                        </div>
                    `;
                    
                    try {
                        // Generate tool
                        const result = await toolsGenerator.generateTool(toolType);
                        
                        // Render result
                        toolsGenerator.render(contentDiv, contentTitle, toolType, result);
                        
                        // Show/hide export buttons based on tool type
                        exportPdfBtn.style.display = 'inline-block';
                        exportFlashcardsBtn.style.display = toolType === 'flashcards' ? 'inline-block' : 'none';
                        
                        // Show success toast
                        if (typeof Toast !== 'undefined') {
                            Toast.show(`${toolType} generated successfully`, 'success');
                        }
                        
                    } catch (error) {
                        console.error('Error generating tool:', error);
                        contentDiv.innerHTML = `
                            <div class="alert alert-danger">
                                Failed to generate ${toolType}. Please try again.
                            </div>
                        `;
                        if (typeof Toast !== 'undefined') {
                            Toast.show('Failed to generate tool', 'error');
                        }
                    }
                });
            });
            
            // Audio generation handler
            if (generateAudioBtn) {
                generateAudioBtn.addEventListener('click', async () => {
                    // Show loading state
                    contentContainer.style.display = 'block';
                    contentDiv.innerHTML = `
                        <div class="text-center py-5">
                            <div class="spinner-border text-primary" role="status">
                                <span class="visually-hidden">Loading...</span>
                            </div>
                            <p class="mt-3">Generating audio overview...</p>
                        </div>
                    `;
                    
                    try {
                        // Generate audio
                        const result = await toolsGenerator.generateAudioOverview();
                        
                        // Render audio player
                        toolsGenerator.render(contentDiv, contentTitle, 'audio', result);
                        
                        // Hide export buttons for audio
                        exportPdfBtn.style.display = 'none';
                        exportFlashcardsBtn.style.display = 'none';
                        
                        // Attach download handler
                        setTimeout(() => {
                            const downloadBtn = document.getElementById('downloadAudioBtn');
                            if (downloadBtn) {
                                downloadBtn.addEventListener('click', () => {
                                    exporter.downloadAudio(result.audioUrl, 'lumina-audio-overview.wav');
                                });
                            }
                        }, 100);
                        
                        // Show success toast
                        if (typeof Toast !== 'undefined') {
                            Toast.show('Audio overview generated successfully', 'success');
                        }
                        
                    } catch (error) {
                        console.error('Error generating audio:', error);
                        contentDiv.innerHTML = `
                            <div class="alert alert-danger">
                                Failed to generate audio overview. Please try again.
                            </div>
                        `;
                        if (typeof Toast !== 'undefined') {
                            Toast.show('Failed to generate audio', 'error');
                        }
                    }
                });
            }
            
            // Video generation handler
            if (generateVideoBtn) {
                generateVideoBtn.addEventListener('click', async () => {
                    // Show loading state
                    contentContainer.style.display = 'block';
                    contentDiv.innerHTML = `
                        <div class="text-center py-5">
                            <div class="spinner-border text-primary" role="status">
                                <span class="visually-hidden">Loading...</span>
                            </div>
                            <p class="mt-3">Generating video overview...</p>
                        </div>
                    `;
                    
                    try {
                        // Generate video
                        const result = await toolsGenerator.generateVideoOverview();
                        
                        // Render video player
                        toolsGenerator.render(contentDiv, contentTitle, 'video', result);
                        
                        // Hide export buttons for video
                        exportPdfBtn.style.display = 'none';
                        exportFlashcardsBtn.style.display = 'none';
                        
                        // Attach download handler
                        setTimeout(() => {
                            const downloadBtn = document.getElementById('downloadVideoBtn');
                            if (downloadBtn) {
                                downloadBtn.addEventListener('click', () => {
                                    exporter.downloadVideo(result.videoUrl, 'lumina-video-overview.mp4');
                                });
                            }
                        }, 100);
                        
                        // Show success toast
                        if (typeof Toast !== 'undefined') {
                            Toast.show('Video overview generated successfully', 'success');
                        }
                        
                    } catch (error) {
                        console.error('Error generating video:', error);
                        contentDiv.innerHTML = `
                            <div class="alert alert-danger">
                                Failed to generate video overview. Please try again.
                            </div>
                        `;
                        if (typeof Toast !== 'undefined') {
                            Toast.show('Failed to generate video', 'error');
                        }
                    }
                });
            }
            
            // Export PDF handler
            if (exportPdfBtn) {
                exportPdfBtn.addEventListener('click', async () => {
                    try {
                        const content = contentDiv.innerHTML;
                        const filename = `lumina-${toolsGenerator.currentTool}`;
                        await exporter.exportAsPDF(content, filename);
                        
                        if (typeof Toast !== 'undefined') {
                            Toast.show('Export successful', 'success');
                        }
                    } catch (error) {
                        console.error('Export error:', error);
                        if (typeof Toast !== 'undefined') {
                            Toast.show('Failed to export PDF', 'error');
                        }
                    }
                });
            }
            
            // Export flashcards handler
            if (exportFlashcardsBtn) {
                exportFlashcardsBtn.addEventListener('click', () => {
                    // Show modal
                    const modal = document.getElementById('flashcardExportModal');
                    if (modal) {
                        const modalInstance = new bootstrap.Modal(modal);
                        modalInstance.show();
                    }
                });
            }
            
            // Flashcard export format handlers
            const formatButtons = document.querySelectorAll('[data-format]');
            formatButtons.forEach(btn => {
                btn.addEventListener('click', async () => {
                    const format = btn.dataset.format;
                    
                    try {
                        if (toolsGenerator.currentContent && toolsGenerator.currentContent.cards) {
                            await exporter.exportFlashcards(toolsGenerator.currentContent.cards, format);
                            
                            // Close modal
                            const modal = document.getElementById('flashcardExportModal');
                            const modalInstance = bootstrap.Modal.getInstance(modal);
                            if (modalInstance) {
                                modalInstance.hide();
                            }
                            
                            if (typeof Toast !== 'undefined') {
                                Toast.show(`Flashcards exported as ${format.toUpperCase()}`, 'success');
                            }
                        }
                    } catch (error) {
                        console.error('Export error:', error);
                        if (typeof Toast !== 'undefined') {
                            Toast.show('Failed to export flashcards', 'error');
                        }
                    }
                });
            });
        },
        
        // Teacher-specific helper methods
        viewSharedNotebook: function(notebookId) {
            // Navigate to notebook view
            localStorage.setItem('currentNotebookId', notebookId);
            if (typeof Navigation !== 'undefined') {
                Navigation.navigateTo('lumina-notebook');
            }
        },
        
        unshareNotebook: async function(notebookId, classId) {
            if (confirm('Are you sure you want to unshare this notebook?')) {
                try {
                    const teacherId = 'demo-teacher-001'; // Get from current user
                    const manager = new this.TeacherNotebookManager(teacherId);
                    await manager.unshareNotebook(notebookId, classId);
                    
                    // Refresh the view
                    manager.render('sharedNotebooksContainer');
                    
                    if (typeof Toast !== 'undefined') {
                        Toast.show('Notebook unshared successfully', 'success');
                    }
                } catch (error) {
                    console.error('Error unsharing notebook:', error);
                    if (typeof Toast !== 'undefined') {
                        Toast.show('Failed to unshare notebook', 'error');
                    }
                }
            }
        }
    };
})();
