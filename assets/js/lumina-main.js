/**
 * Lumina Main Page - Initialization Script
 * This script is called by navigation.js after loading lumina-main.html
 */

// Simple storage using localStorage
const LuminaStorage = {
    get: (key) => JSON.parse(localStorage.getItem(key) || '[]'),
    set: (key, value) => localStorage.setItem(key, JSON.stringify(value)),
    notebooks: () => LuminaStorage.get('lumina_notebooks'),
    sources: (notebookId) => LuminaStorage.get(`lumina_sources_${notebookId}`),
    saveNotebook: (notebook) => {
        const notebooks = LuminaStorage.notebooks();
        const index = notebooks.findIndex(nb => nb.id === notebook.id);
        if (index >= 0) notebooks[index] = notebook;
        else notebooks.push(notebook);
        LuminaStorage.set('lumina_notebooks', notebooks);
    },
    saveSource: (notebookId, source) => {
        const sources = LuminaStorage.sources(notebookId);
        sources.push(source);
        LuminaStorage.set(`lumina_sources_${notebookId}`, sources);
    }
};

let luminaCurrentNotebook = null;

/**
 * Global initialization function called by navigation.js
 */
window.initializeLuminaPage = function() {
    console.log('🚀 Lumina: Starting initialization...');
    console.log('🔵 Lumina: Script is running!');
    
    // Check if critical elements exist
    const createBtn = document.getElementById('createNotebookBtn');
    const notebookSelector = document.getElementById('notebookSelector');
    
    console.log('🔵 Lumina: Create button:', createBtn);
    console.log('🔵 Lumina: Notebook selector:', notebookSelector);
    
    if (!createBtn || !notebookSelector) {
        console.warn('⚠️ Lumina: Critical elements not found, retrying in 50ms...');
        setTimeout(window.initializeLuminaPage, 50);
        return;
    }
    
    console.log('✅ Lumina: Elements found, setting up...');
    loadLuminaNotebooks();
    setupLuminaNavigation();
    setupLuminaEventListeners();
    updateLuminaStats();
    console.log('✅ Lumina: Initialization complete!');
};

// Load notebooks
function loadLuminaNotebooks() {
    const notebooks = LuminaStorage.notebooks();
    const selector = document.getElementById('notebookSelector');
    const grid = document.getElementById('notebooksGrid');
    const emptyState = document.getElementById('emptyState');
    
    if (!selector || !grid || !emptyState) return;
    
    // Update selector
    selector.innerHTML = '<option value="">Select a notebook...</option>' +
        notebooks.map(nb => `<option value="${nb.id}">${nb.name}</option>`).join('');
    
    // Update grid
    if (notebooks.length === 0) {
        grid.innerHTML = '';
        emptyState.style.display = 'block';
    } else {
        emptyState.style.display = 'none';
        grid.innerHTML = notebooks.map(nb => `
            <div class="col-md-6 col-lg-4">
                <div class="notebook-card">
                    <div class="d-flex justify-content-between align-items-start mb-3">
                        <div>
                            <h5>${nb.name}</h5>
                            <small class="text-muted">Created ${new Date(nb.createdAt).toLocaleDateString()}</small>
                        </div>
                        <button class="btn btn-sm btn-outline-danger" onclick="deleteLuminaNotebook('${nb.id}')">
                            <i class="bi bi-trash"></i>
                        </button>
                    </div>
                    <div class="d-flex gap-2 mb-2">
                        <span class="badge bg-primary">${LuminaStorage.sources(nb.id).length} sources</span>
                        <span class="badge bg-success">${nb.queries || 0} queries</span>
                    </div>
                    <button class="btn btn-sm btn-primary w-100" onclick="selectLuminaNotebook('${nb.id}')">
                        <i class="bi bi-folder-open"></i> Open
                    </button>
                </div>
            </div>
        `).join('');
    }
}

// Select notebook
window.selectLuminaNotebook = (id) => {
    const notebooks = LuminaStorage.notebooks();
    luminaCurrentNotebook = notebooks.find(nb => nb.id === id);
    const selector = document.getElementById('notebookSelector');
    if (selector) selector.value = id;
    updateLuminaViewStates();
    alert(`Opened: ${luminaCurrentNotebook.name}`);
};

// Delete notebook
window.deleteLuminaNotebook = (id) => {
    const notebooks = LuminaStorage.notebooks();
    const notebook = notebooks.find(nb => nb.id === id);
    if (!confirm(`Delete "${notebook.name}"?`)) return;
    
    LuminaStorage.set('lumina_notebooks', notebooks.filter(nb => nb.id !== id));
    localStorage.removeItem(`lumina_sources_${id}`);
    loadLuminaNotebooks();
    updateLuminaStats();
    if (luminaCurrentNotebook?.id === id) luminaCurrentNotebook = null;
    updateLuminaViewStates();
};

// Setup navigation
function setupLuminaNavigation() {
    document.querySelectorAll('.lumina-nav-item[data-view]').forEach(item => {
        item.addEventListener('click', () => {
            const view = item.dataset.view;
            
            // Update active nav
            document.querySelectorAll('.lumina-nav-item').forEach(i => i.classList.remove('active'));
            item.classList.add('active');
            
            // Show view
            document.querySelectorAll('.view-section').forEach(v => v.classList.remove('active'));
            const viewElement = document.getElementById(view + 'View');
            if (viewElement) viewElement.classList.add('active');
            
            updateLuminaViewStates();
        });
    });
    
    // Mobile toggle
    const sidebarToggle = document.getElementById('sidebarToggle');
    if (sidebarToggle) {
        sidebarToggle.addEventListener('click', () => {
            const sidebar = document.getElementById('luminaSidebar');
            if (sidebar) sidebar.classList.toggle('mobile-open');
        });
    }
}

// Update view states based on selected notebook
function updateLuminaViewStates() {
    const hasNotebook = luminaCurrentNotebook !== null;
    const hasSources = hasNotebook && LuminaStorage.sources(luminaCurrentNotebook.id).length > 0;
    
    // Upload view
    const uploadAlert = document.getElementById('uploadNotebookAlert');
    const uploadContent = document.getElementById('uploadContent');
    if (uploadAlert) uploadAlert.style.display = hasNotebook ? 'none' : 'block';
    if (uploadContent) uploadContent.style.display = hasNotebook ? 'block' : 'none';
    
    // Chat view
    const chatAlert = document.getElementById('chatNotebookAlert');
    const chatContent = document.getElementById('chatContent');
    if (chatAlert) chatAlert.style.display = hasSources ? 'none' : 'block';
    if (chatContent) chatContent.style.display = hasSources ? 'block' : 'none';
    
    // Tools view
    const toolsAlert = document.getElementById('toolsNotebookAlert');
    const toolsContent = document.getElementById('toolsContent');
    if (toolsAlert) toolsAlert.style.display = hasSources ? 'none' : 'block';
    if (toolsContent) toolsContent.style.display = hasSources ? 'block' : 'none';
    
    if (hasNotebook) loadLuminaSources();
}

// Load sources
function loadLuminaSources() {
    if (!luminaCurrentNotebook) return;
    const sources = LuminaStorage.sources(luminaCurrentNotebook.id);
    const list = document.getElementById('sourcesList');
    
    if (!list) return;
    
    if (sources.length === 0) {
        list.innerHTML = '<p class="text-muted">No sources uploaded yet</p>';
    } else {
        list.innerHTML = sources.map(src => `
            <div class="glass-card p-3 mb-2">
                <div class="d-flex justify-content-between align-items-center">
                    <div>
                        <i class="bi bi-file-earmark-text text-primary"></i>
                        <strong class="ms-2">${src.name}</strong>
                        <span class="badge bg-success ms-2">${src.type}</span>
                    </div>
                    <small class="text-muted">${new Date(src.uploadedAt).toLocaleDateString()}</small>
                </div>
            </div>
        `).join('');
    }
}

// Setup event listeners
function setupLuminaEventListeners() {
    console.log('🔧 Lumina: Setting up event listeners...');
    
    // Create notebook button
    const createBtn = document.getElementById('createNotebookBtn');
    if (createBtn) {
        createBtn.addEventListener('click', () => {
            console.log('🎯 CREATE NOTEBOOK BUTTON CLICKED!');
            const name = prompt('Enter notebook name:');
            console.log('📝 User entered name:', name);
            if (!name || !name.trim()) return;
            
            const notebook = {
                id: 'nb-' + Date.now(),
                name: name.trim(),
                createdAt: Date.now(),
                queries: 0
            };
            
            console.log('💾 Saving notebook:', notebook);
            LuminaStorage.saveNotebook(notebook);
            loadLuminaNotebooks();
            updateLuminaStats();
            alert(`Notebook "${notebook.name}" created!`);
            console.log('✅ Notebook created successfully!');
        });
        console.log('✅ Lumina: Create button listener attached');
    } else {
        console.error('❌ Lumina: Create button not found!');
    }
    
    // Notebook selector
    const notebookSelector = document.getElementById('notebookSelector');
    if (notebookSelector) {
        notebookSelector.addEventListener('change', (e) => {
            if (e.target.value) window.selectLuminaNotebook(e.target.value);
        });
    }
    
    // Upload zones
    document.querySelectorAll('.upload-zone').forEach(zone => {
        zone.addEventListener('click', () => {
            const type = zone.dataset.type;
            if (type === 'pdf') {
                const pdfInput = document.getElementById('pdfInput');
                if (pdfInput) pdfInput.click();
            } else {
                const url = prompt(`Enter ${type.toUpperCase()} URL:`);
                if (url && url.trim()) {
                    uploadLuminaSource({ name: url, url: url }, type);
                }
            }
        });
    });
    
    const pdfInput = document.getElementById('pdfInput');
    if (pdfInput) {
        pdfInput.addEventListener('change', (e) => {
            const file = e.target.files[0];
            if (file) uploadLuminaSource(file, 'pdf');
        });
    }
    
    // Chat
    const sendChatBtn = document.getElementById('sendChatBtn');
    const chatInput = document.getElementById('chatInput');
    if (sendChatBtn) {
        sendChatBtn.addEventListener('click', sendLuminaMessage);
    }
    if (chatInput) {
        chatInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') sendLuminaMessage();
        });
    }
    
    // Tools
    document.querySelectorAll('.tool-card').forEach(card => {
        card.addEventListener('click', () => {
            generateLuminaTool(card.dataset.tool);
        });
    });
}

// Upload source
async function uploadLuminaSource(file, type) {
    if (!luminaCurrentNotebook) return;
    
    try {
        // Show loader
        if (typeof showLoader === 'function') {
            showLoader('Uploading document...');
        }
        
        // Create FormData for file upload
        const formData = new FormData();
        formData.append('file', file);
        formData.append('notebook_id', luminaCurrentNotebook.id);
        formData.append('type', type);
        
        // Upload to real API
        const response = await fetch('/api/lumina/upload', {
            method: 'POST',
            body: formData
        });
        
        if (!response.ok) {
            throw new Error(`HTTP ${response.status}`);
        }
        
        const result = await response.json();
        
        // Save source to local storage
        const source = {
            id: result.source_id || 'src-' + Date.now(),
            name: file.name || file.url,
            type: type,
            uploadedAt: Date.now()
        };
        
        LuminaStorage.saveSource(luminaCurrentNotebook.id, source);
        loadLuminaSources();
        updateLuminaStats();
        
        // Hide loader and show success
        if (typeof hideLoader === 'function') {
            hideLoader();
        }
        if (typeof UI !== 'undefined' && UI.showToast) {
            UI.showToast(`Source "${source.name}" uploaded successfully!`, 'success');
        } else {
            alert(`Source "${source.name}" uploaded!`);
        }
    } catch (error) {
        console.error('Failed to upload source:', error);
        if (typeof hideLoader === 'function') {
            hideLoader();
        }
        if (typeof UI !== 'undefined' && UI.showToast) {
            UI.showToast('Failed to upload document. Please try again.', 'error');
        } else {
            alert('Failed to upload document. Please try again.');
        }
    }
}

// Send chat message
async function sendLuminaMessage() {
    const input = document.getElementById('chatInput');
    const messages = document.getElementById('chatMessages');
    
    if (!input || !messages) return;
    
    const message = input.value.trim();
    if (!message) return;
    
    // Add user message to chat
    messages.innerHTML += `
        <div class="chat-message user">
            <strong>You:</strong> ${message}
        </div>
    `;
    
    input.value = '';
    messages.scrollTop = messages.scrollHeight;
    
    try {
        // Show loading indicator
        const loadingDiv = document.createElement('div');
        loadingDiv.className = 'chat-message assistant loading';
        loadingDiv.innerHTML = '<strong>Lumina:</strong> <span class="typing-indicator">Thinking...</span>';
        messages.appendChild(loadingDiv);
        messages.scrollTop = messages.scrollHeight;
        
        // Query real RAG service
        const response = await fetch('/api/lumina/query', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                query: message,
                notebook_id: luminaCurrentNotebook ? luminaCurrentNotebook.id : null
            })
        });
        
        if (!response.ok) {
            throw new Error(`HTTP ${response.status}`);
        }
        
        const result = await response.json();
        
        // Remove loading indicator
        messages.removeChild(loadingDiv);
        
        // Add AI response to chat
        messages.innerHTML += `
            <div class="chat-message assistant">
                <strong>Lumina:</strong> ${result.answer}
                ${result.citations ? `<div class="citations"><small>Sources: ${result.citations.join(', ')}</small></div>` : ''}
            </div>
        `;
        
        messages.scrollTop = messages.scrollHeight;
        
        // Update query count
        if (luminaCurrentNotebook) {
            luminaCurrentNotebook.queries = (luminaCurrentNotebook.queries || 0) + 1;
            LuminaStorage.saveNotebook(luminaCurrentNotebook);
            updateLuminaStats();
        }
    } catch (error) {
        console.error('Failed to query Lumina:', error);
        
        // Remove loading indicator if it exists
        const loadingDiv = messages.querySelector('.loading');
        if (loadingDiv) {
            messages.removeChild(loadingDiv);
        }
        
        // Show error message
        messages.innerHTML += `
            <div class="chat-message assistant error">
                <strong>Lumina:</strong> Sorry, I encountered an error processing your query. Please try again.
            </div>
        `;
        
        messages.scrollTop = messages.scrollHeight;
        
        if (typeof UI !== 'undefined' && UI.showToast) {
            UI.showToast('Failed to get response from Lumina', 'error');
        }
    }
}

// Generate tool
function generateLuminaTool(tool) {
    const content = document.getElementById('generatedContent');
    const title = document.getElementById('generatedTitle');
    const body = document.getElementById('generatedBody');
    
    if (!content || !title || !body) return;
    
    title.textContent = tool.charAt(0).toUpperCase() + tool.slice(1);
    body.innerHTML = `<p>Generated ${tool} content would appear here. This is a mock implementation.</p>`;
    content.style.display = 'block';
}

// Update stats
function updateLuminaStats() {
    const notebooks = LuminaStorage.notebooks();
    let totalSources = 0;
    let totalQueries = 0;
    
    notebooks.forEach(nb => {
        totalSources += LuminaStorage.sources(nb.id).length;
        totalQueries += nb.queries || 0;
    });
    
    const statNotebooks = document.getElementById('statNotebooks');
    const statSources = document.getElementById('statSources');
    const statQueries = document.getElementById('statQueries');
    const statTimeSaved = document.getElementById('statTimeSaved');
    
    if (statNotebooks) statNotebooks.textContent = notebooks.length;
    if (statSources) statSources.textContent = totalSources;
    if (statQueries) statQueries.textContent = totalQueries;
    if (statTimeSaved) statTimeSaved.textContent = Math.floor(totalQueries * 0.25) + 'h';
}
