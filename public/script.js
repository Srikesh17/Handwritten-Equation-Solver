const CONFIG = {
    API_URL: "http://localhost:3000/process-image",
    SOLVE_URL: "http://localhost:3000/solve-equation",
    STORAGE_KEY: "equation_solver_chats",
    MAX_RECENT_CHATS: 10
};

class AppState {
    constructor() {
        this.currentChatId = null;
        this.chats = this.loadChats();
        this.theme = localStorage.getItem('theme') || 'light';
    }

    loadChats() {
        try {
            const stored = localStorage.getItem(CONFIG.STORAGE_KEY);
            return stored ? JSON.parse(stored) : [];
        } catch (error) {
            console.error('Error loading chats:', error);
            return [];
        }
    }

    saveChats() {
        try {
            localStorage.setItem(CONFIG.STORAGE_KEY, JSON.stringify(this.chats));
        } catch (error) {
            console.error('Error saving chats:', error);
        }
    }

    createNewChat() {
        const chat = {
            id: Date.now().toString(),
            title: 'New Chat',
            messages: [],
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        };
        this.chats.unshift(chat);
        this.currentChatId = chat.id;
        this.saveChats();
        return chat;
    }

    getCurrentChat() {
        return this.chats.find(chat => chat.id === this.currentChatId);
    }

    addMessage(role, content) {
        const chat = this.getCurrentChat();
        if (!chat) return;

        const message = {
            id: Date.now().toString(),
            role,
            content,
            timestamp: new Date().toISOString()
        };

        chat.messages.push(message);
        chat.updatedAt = new Date().toISOString();

        if (chat.messages.length === 1 && role === 'user') {
            chat.title = content.length > 50 ? content.substring(0, 50) + '...' : content;
        }

        this.saveChats();
        return message;
    }

    deleteChat(chatId) {
        this.chats = this.chats.filter(chat => chat.id !== chatId);
        if (this.currentChatId === chatId) {
            this.currentChatId = null;
        }
        this.saveChats();
    }

    renameChat(chatId, newTitle) {
        const chat = this.chats.find(c => c.id === chatId);
        if (chat) {
            chat.title = newTitle;
            this.saveChats();
        }
    }

    clearAllChats() {
        this.chats = [];
        this.currentChatId = null;
        this.saveChats();
    }

    switchChat(chatId) {
        this.currentChatId = chatId;
    }
}

class UIManager {
    constructor(state) {
        this.state = state;
        this.elements = {
            sidebar: document.getElementById('sidebar'),
            sidebarToggle: document.getElementById('sidebarToggleMobile'),
            sidebarToggleBtn: document.getElementById('sidebarToggle'),
            newChatBtn: document.getElementById('newChatBtn'),
            clearHistoryBtn: document.getElementById('clearHistoryBtn'),
            recentChats: document.getElementById('recentChats'),
            olderChats: document.getElementById('olderChats'),
            themeToggle: document.getElementById('themeToggle'),
            themeIcon: document.getElementById('themeIcon'),
            welcomeScreen: document.getElementById('welcomeScreen'),
            messagesArea: document.getElementById('messagesArea'),
            chatContainer: document.getElementById('chatContainer'),
            fileInput: document.getElementById('fileInput'),
            processBtn: document.getElementById('processBtn'),
            equationInput: document.getElementById('equationInput'),
            clearInputBtn: document.getElementById('clearInputBtn'),
            sendBtn: document.getElementById('sendBtn'),
            exportBtn: document.getElementById('exportBtn'),
            toast: document.getElementById('toast'),
            toastMessage: document.getElementById('toastMessage'),
            contextMenu: document.getElementById('contextMenu')
        };
        this.initEventListeners();
        this.applyTheme();
    }

    initEventListeners() {
        this.elements.sidebarToggle?.addEventListener('click', () => this.toggleSidebar());
        this.elements.sidebarToggleBtn?.addEventListener('click', () => this.toggleSidebar());
        this.elements.newChatBtn.addEventListener('click', () => this.handleNewChat());
        this.elements.clearHistoryBtn.addEventListener('click', () => this.handleClearHistory());
        this.elements.themeToggle.addEventListener('click', () => this.toggleTheme());

        this.elements.processBtn.addEventListener('click', () => this.handleProcessImage());
        this.elements.clearInputBtn.addEventListener('click', () => this.clearInput());
        this.elements.sendBtn.addEventListener('click', () => this.handleSend());
        this.elements.equationInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                this.handleSend();
            }
        });

        this.elements.exportBtn.addEventListener('click', () => this.exportCurrentChat());

        document.addEventListener('click', (e) => {
            if (!e.target.closest('.context-menu')) {
                this.hideContextMenu();
            }
        });

        document.addEventListener('click', (e) => {
            if (window.innerWidth <= 768 &&
                !e.target.closest('.sidebar') &&
                !e.target.closest('.sidebar-toggle')) {
                this.closeSidebar();
            }
        });
    }

    toggleSidebar() {
        this.elements.sidebar.classList.toggle('open');
    }

    closeSidebar() {
        this.elements.sidebar.classList.remove('open');
    }

    toggleTheme() {
        this.state.theme = this.state.theme === 'light' ? 'dark' : 'light';
        localStorage.setItem('theme', this.state.theme);
        this.applyTheme();
    }

    applyTheme() {
        document.documentElement.setAttribute('data-theme', this.state.theme);
        const icon = this.state.theme === 'light' ? 'fa-moon' : 'fa-sun';
        this.elements.themeIcon.className = `fas ${icon}`;
    }

    handleNewChat() {
        this.state.createNewChat();
        this.renderChatHistory();
        this.showWelcomeScreen();
        this.clearInput();
        if (window.innerWidth <= 768) {
            this.closeSidebar();
        }
    }

    handleClearHistory() {
        if (confirm('Are you sure you want to clear all chat history? This action cannot be undone.')) {
            this.state.clearAllChats();
            this.renderChatHistory();
            this.showWelcomeScreen();
            this.showToast('Chat history cleared');
        }
    }

    showWelcomeScreen() {
        this.elements.welcomeScreen.classList.remove('hidden');
        this.elements.messagesArea.innerHTML = '';
    }

    hideWelcomeScreen() {
        this.elements.welcomeScreen.classList.add('hidden');
    }

    renderChatHistory() {
        const now = new Date();
        const oneDayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);

        const recentChats = this.state.chats.filter(chat =>
            new Date(chat.updatedAt) >= oneDayAgo
        );
        const olderChats = this.state.chats.filter(chat =>
            new Date(chat.updatedAt) < oneDayAgo
        );

        this.elements.recentChats.innerHTML = recentChats.length
            ? recentChats.map(chat => this.createChatItem(chat)).join('')
            : '<div style="padding: 12px; color: var(--text-tertiary); font-size: 13px;">No recent chats</div>';

        this.elements.olderChats.innerHTML = olderChats.length
            ? olderChats.map(chat => this.createChatItem(chat)).join('')
            : '<div style="padding: 12px; color: var(--text-tertiary); font-size: 13px;">No older chats</div>';

        document.querySelectorAll('.chat-item').forEach(item => {
            item.addEventListener('click', (e) => {
                if (!e.target.closest('.chat-item-menu')) {
                    this.handleChatSelect(item.dataset.chatId);
                }
            });
        });

        document.querySelectorAll('.chat-item-menu').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                this.showContextMenu(e, btn.dataset.chatId);
            });
        });
    }

    createChatItem(chat) {
        const isActive = chat.id === this.state.currentChatId;
        const date = this.formatDate(chat.updatedAt);

        return `
            <div class="chat-item ${isActive ? 'active' : ''}" data-chat-id="${chat.id}">
                <i class="fas fa-calculator chat-item-icon"></i>
                <div class="chat-item-content">
                    <div class="chat-item-title">${this.escapeHtml(chat.title)}</div>
                    <div class="chat-item-date">${date}</div>
                </div>
                <button class="chat-item-menu" data-chat-id="${chat.id}">
                    <i class="fas fa-ellipsis-v"></i>
                </button>
            </div>
        `;
    }

    formatDate(dateString) {
        const date = new Date(dateString);
        const now = new Date();
        const diffMs = now - date;
        const diffMins = Math.floor(diffMs / 60000);
        const diffHours = Math.floor(diffMs / 3600000);
        const diffDays = Math.floor(diffMs / 86400000);

        if (diffMins < 1) return 'Just now';
        if (diffMins < 60) return `${diffMins}m ago`;
        if (diffHours < 24) return `${diffHours}h ago`;
        if (diffDays < 7) return `${diffDays}d ago`;

        return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    }

    handleChatSelect(chatId) {
        this.state.switchChat(chatId);
        this.renderChatHistory();
        this.renderMessages();
        if (window.innerWidth <= 768) {
            this.closeSidebar();
        }
    }

    showContextMenu(event, chatId) {
        const menu = this.elements.contextMenu;
        menu.classList.remove('hidden');
        menu.style.left = `${event.clientX}px`;
        menu.style.top = `${event.clientY}px`;

        const newMenu = menu.cloneNode(true);
        menu.parentNode.replaceChild(newMenu, menu);
        this.elements.contextMenu = newMenu;

        newMenu.querySelectorAll('.context-menu-item').forEach(item => {
            item.addEventListener('click', () => {
                const action = item.dataset.action;
                if (action === 'rename') {
                    this.handleRenameChat(chatId);
                } else if (action === 'delete') {
                    this.handleDeleteChat(chatId);
                }
                this.hideContextMenu();
            });
        });
    }

    hideContextMenu() {
        this.elements.contextMenu.classList.add('hidden');
    }

    handleRenameChat(chatId) {
        const chat = this.state.chats.find(c => c.id === chatId);
        if (!chat) return;

        const newTitle = prompt('Enter new title:', chat.title);
        if (newTitle && newTitle.trim()) {
            this.state.renameChat(chatId, newTitle.trim());
            this.renderChatHistory();
            this.showToast('Chat renamed');
        }
    }

    handleDeleteChat(chatId) {
        if (confirm('Are you sure you want to delete this chat?')) {
            this.state.deleteChat(chatId);
            this.renderChatHistory();
            if (this.state.currentChatId === null) {
                this.showWelcomeScreen();
            }
            this.showToast('Chat deleted');
        }
    }

    renderMessages() {
        const chat = this.state.getCurrentChat();
        if (!chat) {
            this.showWelcomeScreen();
            return;
        }

        this.hideWelcomeScreen();
        this.elements.messagesArea.innerHTML = chat.messages.map(msg =>
            this.createMessage(msg)
        ).join('');

        this.scrollToBottom();
        this.renderLatex(this.elements.messagesArea);
    }

    createMessage(message) {
        const isUser = message.role === 'user';
        const avatar = isUser ? 'U' : 'AI';
        const role = isUser ? 'You' : 'Assistant';
        const timestamp = new Date(message.timestamp).toLocaleTimeString('en-US', {
            hour: 'numeric',
            minute: '2-digit'
        });

        return `
            <div class="message ${message.role}">
                <div class="message-wrapper">
                    <div class="message-avatar-container">
                        <div class="message-avatar ${message.role}">${avatar}</div>
                    </div>
                    <div class="message-bubble-container">
                        <div class="message-header">
                            <span class="message-role">${role}</span>
                            <span class="message-time">${timestamp}</span>
                        </div>
                        <div class="message-bubble">
                            <div class="message-text">
                                ${this.formatMessageContent(message.content)}
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        `;
    }

    formatMessageContent(content) {
        let formatted = this.escapeHtml(content);
        // Bold
        formatted = formatted.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
        // Double newline -> Paragraph
        formatted = formatted.replace(/\n\s*\n/g, '<br><br>');
        // Single newline -> Line break
        formatted = formatted.replace(/\n/g, '<br>');
        return formatted;
    }

    renderLatex(element) {
        if (window.renderMathInElement) {
            try {
                window.renderMathInElement(element, {
                    delimiters: [
                        { left: '$$', right: '$$', display: true },
                        { left: '$', right: '$', display: false },
                        { left: '\\[', right: '\\]', display: true },
                        { left: '\\(', right: '\\)', display: false }
                    ],
                    throwOnError: false
                });
            } catch (error) {
                console.error('LaTeX rendering error:', error);
            }
        }
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    addTypingIndicator() {
        const typingHtml = `
            <div class="message assistant" id="typingIndicator">
                <div class="message-wrapper">
                    <div class="message-avatar-container">
                        <div class="message-avatar assistant">AI</div>
                    </div>
                    <div class="message-bubble-container">
                        <div class="message-header">
                            <span class="message-role">Assistant</span>
                        </div>
                        <div class="message-bubble typing-bubble">
                            <div class="typing-indicator">
                                <div class="typing-dot"></div>
                                <div class="typing-dot"></div>
                                <div class="typing-dot"></div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        `;
        this.elements.messagesArea.insertAdjacentHTML('beforeend', typingHtml);
        this.scrollToBottom();
    }

    removeTypingIndicator() {
        const indicator = document.getElementById('typingIndicator');
        if (indicator) indicator.remove();
    }

    scrollToBottom() {
        this.elements.chatContainer.scrollTop = this.elements.chatContainer.scrollHeight;
    }

    clearInput() {
        this.elements.equationInput.value = '';
    }

    async handleProcessImage() {
        if (!this.elements.fileInput.files[0]) {
            this.showToast('Please select an image first', 'error');
            return;
        }

        const file = this.elements.fileInput.files[0];
        console.log("Uploading file:", file.name, file.size, file.type);

        this.elements.processBtn.disabled = true;
        this.elements.processBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Processing...';

        const formData = new FormData();
        formData.append('image', file);

        try {
            console.log("Sending request to:", CONFIG.API_URL);
            const response = await fetch(CONFIG.API_URL, {
                method: 'POST',
                body: formData
            });

            console.log("Response status:", response.status);
            console.log("Response headers:", [...response.headers.entries()]);

            const text = await response.text();
            console.log("Raw response body:", text);

            if (!response.ok) {
                let errorMsg = `Server error: ${response.status}`;
                try {
                    const errorData = JSON.parse(text);
                    errorMsg = errorData.error || errorMsg;
                } catch (e) {
                    console.error("Could not parse error response JSON", e);
                }
                throw new Error(errorMsg);
            }

            let data;
            try {
                data = JSON.parse(text);
            } catch (e) {
                console.error("JSON parse error:", e);
                throw new Error("Invalid JSON response from server");
            }

            console.log("Parsed data:", data);

            if (data.equation && data.equation.trim()) {
                if (this.elements.equationInput) {
                    this.elements.equationInput.value = data.equation;
                    this.showToast('Image processed successfully!');
                } else {
                    console.error("CRITICAL: equationInput element not found in DOM");
                    throw new Error("UI Error: Input field missing");
                }
            } else {
                throw new Error('No equation extracted from image');
            }

        } catch (error) {
            console.error('Process error:', error);
            this.showToast(error.message || 'Failed to extract equation from image', 'error');
        } finally {
            this.elements.processBtn.disabled = false;
            this.elements.processBtn.innerHTML = '<i class="fas fa-upload"></i> Upload & Process';
        }
    }

    async handleSend() {
        const equation = this.elements.equationInput.value.trim();

        if (!equation) {
            this.showToast('Please enter an equation first', 'error');
            return;
        }

        if (!this.state.currentChatId) {
            this.state.createNewChat();
            this.renderChatHistory();
        }

        this.elements.sendBtn.disabled = true;
        this.elements.equationInput.disabled = true;

        try {
            this.state.addMessage('user', equation);
            this.renderMessages();
            this.renderChatHistory();

            this.clearInput();
            this.addTypingIndicator();

            await this.solveEquation(equation);
            this.removeTypingIndicator();

        } catch (error) {
            this.removeTypingIndicator();
            console.error('Solution error:', error);

            let errorMessage = '❌ Sorry, I encountered an error solving this equation.';
            if (error.message.includes('timeout')) {
                errorMessage += '\n\n**The request timed out.** Please try again.';
            } else if (error.message.includes('Connection failed')) {
                errorMessage += '\n\n**Connection failed.** Please check your server.';
            } else {
                errorMessage += '\n\nPlease try again.';
            }

            this.state.addMessage('assistant', errorMessage);
            this.renderMessages();
        } finally {
            this.elements.sendBtn.disabled = false;
            this.elements.equationInput.disabled = false;
            this.elements.equationInput.focus();
        }
    }

    async solveEquation(equation) {
        return new Promise((resolve, reject) => {
            const eventSource = new EventSource(
                `${CONFIG.SOLVE_URL}?equation=${encodeURIComponent(equation)}`
            );

            let solutionContent = '';
            let messageId = null;
            let hasReceivedData = false;
            let errorOccurred = false;

            const timeout = setTimeout(() => {
                if (!hasReceivedData && !errorOccurred) {
                    eventSource.close();
                    reject(new Error('Request timeout'));
                }
            }, 60000);

            eventSource.onmessage = (event) => {
                try {
                    hasReceivedData = true;

                    if (event.data === '[DONE]') {
                        clearTimeout(timeout);
                        eventSource.close();

                        if (messageId) {
                            this.state.saveChats();
                        }

                        resolve();
                        return;
                    }

                    solutionContent += event.data;

                    if (!messageId) {
                        const message = this.state.addMessage('assistant', solutionContent);
                        messageId = message.id;
                        this.renderMessages();
                    } else {
                        const chat = this.state.getCurrentChat();
                        if (chat) {
                            const message = chat.messages.find(m => m.id === messageId);
                            if (message) {
                                message.content = solutionContent;

                                const msgElement = this.elements.messagesArea.lastElementChild;
                                if (msgElement && msgElement.classList.contains('assistant')) {
                                    const contentEl = msgElement.querySelector('.message-text');
                                    if (contentEl) {
                                        contentEl.innerHTML = this.formatMessageContent(solutionContent);
                                        this.renderLatex(contentEl);
                                    }
                                }
                            }
                        }
                    }

                    this.scrollToBottom();
                } catch (error) {
                    console.error('Error processing message:', error);
                }
            };

            eventSource.onerror = (error) => {
                clearTimeout(timeout);
                errorOccurred = true;
                eventSource.close();

                if (!hasReceivedData) {
                    reject(new Error('Connection failed - no data received'));
                } else if (!solutionContent) {
                    reject(new Error('No solution generated'));
                } else {
                    resolve();
                }
            };

            window.addEventListener('beforeunload', () => {
                clearTimeout(timeout);
                eventSource.close();
            }, { once: true });
        });
    }

    exportCurrentChat() {
        const chat = this.state.getCurrentChat();
        if (!chat || chat.messages.length === 0) {
            this.showToast('No chat to export', 'error');
            return;
        }

        let content = `${chat.title}\n`;
        content += `Created: ${new Date(chat.createdAt).toLocaleString()}\n\n`;
        content += '='.repeat(50) + '\n\n';

        chat.messages.forEach(msg => {
            content += `${msg.role.toUpperCase()}:\n`;
            content += `${msg.content}\n\n`;
        });

        const blob = new Blob([content], { type: 'text/plain' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${chat.title.replace(/[^a-z0-9]/gi, '_')}.txt`;
        a.click();
        URL.revokeObjectURL(url);

        this.showToast('Chat exported successfully');
    }

    showToast(message, type = 'success') {
        this.elements.toastMessage.textContent = message;
        this.elements.toast.classList.remove('hidden', 'error');
        if (type === 'error') {
            this.elements.toast.classList.add('error');
        }

        setTimeout(() => {
            this.elements.toast.classList.add('hidden');
        }, 3000);
    }
}

const state = new AppState();
const ui = new UIManager(state);

ui.renderChatHistory();
if (state.currentChatId) {
    ui.renderMessages();
} else {
    ui.showWelcomeScreen();
}