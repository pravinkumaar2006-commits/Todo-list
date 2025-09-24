/**
 * Todo List Application
 * A modern, responsive todo list with full CRUD operations and localStorage persistence
 */

class TodoApp {
    constructor() {
        // Application state
        this.tasks = [];
        this.currentFilter = 'all';
        this.currentEditId = null;
        this.searchQuery = '';
        
        // DOM elements
        this.elements = {
            taskInput: document.getElementById('task-input'),
            addTaskForm: document.getElementById('add-task-form'),
            tasksContainer: document.getElementById('tasks-container'),
            totalTasks: document.getElementById('total-tasks'),
            completedTasks: document.getElementById('completed-tasks'),
            pendingTasks: document.getElementById('pending-tasks'),
            filterButtons: document.querySelectorAll('.filter-btn'),
            searchInput: document.getElementById('search-input'),
            clearCompletedBtn: document.getElementById('clear-completed'),
            emptyState: document.getElementById('empty-state'),
            noResults: document.getElementById('no-results'),
            editModal: document.getElementById('edit-modal'),
            editTaskForm: document.getElementById('edit-task-form'),
            editTaskInput: document.getElementById('edit-task-input'),
            modalClose: document.querySelector('.modal-close'),
            btnCancel: document.querySelector('.btn-cancel')
        };
        
        // Initialize the application
        this.init();
    }
    
    /**
     * Initialize the application
     */
    init() {
        this.loadTasksFromStorage();
        this.bindEvents();
        this.renderTasks();
        this.updateStats();
        
        // Focus the input field on load
        this.elements.taskInput.focus();
    }
    
    /**
     * Bind event listeners
     */
    bindEvents() {
        // Add task form
        this.elements.addTaskForm.addEventListener('submit', this.handleAddTask.bind(this));
        
        // Filter buttons
        this.elements.filterButtons.forEach(btn => {
            btn.addEventListener('click', this.handleFilterChange.bind(this));
        });
        
        // Search input
        this.elements.searchInput.addEventListener('input', this.handleSearch.bind(this));
        
        // Clear completed button
        this.elements.clearCompletedBtn.addEventListener('click', this.handleClearCompleted.bind(this));
        
        // Edit modal events
        this.elements.editTaskForm.addEventListener('submit', this.handleEditSubmit.bind(this));
        this.elements.modalClose.addEventListener('click', this.closeEditModal.bind(this));
        this.elements.btnCancel.addEventListener('click', this.closeEditModal.bind(this));
        this.elements.editModal.addEventListener('click', this.handleModalBackdropClick.bind(this));
        
        // Keyboard shortcuts
        document.addEventListener('keydown', this.handleKeyboardShortcuts.bind(this));
    }
    
    /**
     * Handle keyboard shortcuts
     */
    handleKeyboardShortcuts(e) {
        // Escape key to close modal
        if (e.key === 'Escape' && this.elements.editModal.style.display !== 'none') {
            this.closeEditModal();
        }
        
        // Ctrl/Cmd + Enter to add task quickly
        if ((e.ctrlKey || e.metaKey) && e.key === 'Enter' && document.activeElement === this.elements.taskInput) {
            this.elements.addTaskForm.dispatchEvent(new Event('submit'));
        }
    }
    
    /**
     * Generate unique ID for tasks
     */
    generateId() {
        return Date.now().toString(36) + Math.random().toString(36).substr(2);
    }
    
    /**
     * Format date for display
     */
    formatDate(timestamp) {
        const date = new Date(timestamp);
        const now = new Date();
        const diffInMinutes = Math.floor((now - date) / (1000 * 60));
        
        if (diffInMinutes < 1) return 'Just now';
        if (diffInMinutes < 60) return `${diffInMinutes}m ago`;
        if (diffInMinutes < 1440) return `${Math.floor(diffInMinutes / 60)}h ago`;
        
        return date.toLocaleDateString();
    }
    
    /**
     * Handle adding a new task
     */
    handleAddTask(e) {
        e.preventDefault();
        
        const taskText = this.elements.taskInput.value.trim();
        if (!taskText) return;
        
        const newTask = {
            id: this.generateId(),
            text: taskText,
            completed: false,
            createdAt: Date.now(),
            completedAt: null
        };
        
        this.tasks.unshift(newTask); // Add to beginning of array
        this.saveTasksToStorage();
        this.renderTasks();
        this.updateStats();
        
        // Clear input and focus
        this.elements.taskInput.value = '';
        this.elements.taskInput.focus();
        
        // Show success feedback
        this.showToast('Task added successfully!', 'success');
    }
    
    /**
     * Handle task completion toggle
     */
    handleToggleComplete(taskId) {
        const task = this.tasks.find(t => t.id === taskId);
        if (!task) return;
        
        task.completed = !task.completed;
        task.completedAt = task.completed ? Date.now() : null;
        
        this.saveTasksToStorage();
        this.renderTasks();
        this.updateStats();
        
        const action = task.completed ? 'completed' : 'unmarked';
        this.showToast(`Task ${action}!`, 'success');
    }
    
    /**
     * Handle task deletion
     */
    handleDeleteTask(taskId) {
        if (!confirm('Are you sure you want to delete this task?')) return;
        
        this.tasks = this.tasks.filter(task => task.id !== taskId);
        this.saveTasksToStorage();
        this.renderTasks();
        this.updateStats();
        
        this.showToast('Task deleted!', 'success');
    }
    
    /**
     * Handle task editing
     */
    handleEditTask(taskId) {
        const task = this.tasks.find(t => t.id === taskId);
        if (!task) return;
        
        this.currentEditId = taskId;
        this.elements.editTaskInput.value = task.text;
        this.showEditModal();
    }
    
    /**
     * Handle edit form submission
     */
    handleEditSubmit(e) {
        e.preventDefault();
        
        const newText = this.elements.editTaskInput.value.trim();
        if (!newText || !this.currentEditId) return;
        
        const task = this.tasks.find(t => t.id === this.currentEditId);
        if (task) {
            task.text = newText;
            this.saveTasksToStorage();
            this.renderTasks();
            this.showToast('Task updated!', 'success');
        }
        
        this.closeEditModal();
    }
    
    /**
     * Handle filter changes
     */
    handleFilterChange(e) {
        const filter = e.target.dataset.filter;
        if (!filter) return;
        
        this.currentFilter = filter;
        
        // Update active button
        this.elements.filterButtons.forEach(btn => btn.classList.remove('active'));
        e.target.classList.add('active');
        
        this.renderTasks();
    }
    
    /**
     * Handle search input
     */
    handleSearch(e) {
        this.searchQuery = e.target.value.trim().toLowerCase();
        this.renderTasks();
    }
    
    /**
     * Handle clear completed tasks
     */
    handleClearCompleted() {
        const completedCount = this.tasks.filter(task => task.completed).length;
        if (completedCount === 0) return;
        
        if (!confirm(`Are you sure you want to delete ${completedCount} completed task${completedCount > 1 ? 's' : ''}?`)) return;
        
        this.tasks = this.tasks.filter(task => !task.completed);
        this.saveTasksToStorage();
        this.renderTasks();
        this.updateStats();
        
        this.showToast(`${completedCount} completed task${completedCount > 1 ? 's' : ''} deleted!`, 'success');
    }
    
    /**
     * Show edit modal
     */
    showEditModal() {
        this.elements.editModal.style.display = 'flex';
        this.elements.editModal.setAttribute('aria-hidden', 'false');
        setTimeout(() => {
            this.elements.editModal.classList.add('show');
            this.elements.editTaskInput.focus();
            this.elements.editTaskInput.select();
        }, 10);
        
        // Prevent body scroll
        document.body.style.overflow = 'hidden';
    }
    
    /**
     * Close edit modal
     */
    closeEditModal() {
        this.elements.editModal.classList.remove('show');
        setTimeout(() => {
            this.elements.editModal.style.display = 'none';
            this.elements.editModal.setAttribute('aria-hidden', 'true');
            this.currentEditId = null;
        }, 300);
        
        // Restore body scroll
        document.body.style.overflow = '';
    }
    
    /**
     * Handle modal backdrop click
     */
    handleModalBackdropClick(e) {
        if (e.target === this.elements.editModal) {
            this.closeEditModal();
        }
    }
    
    /**
     * Filter tasks based on current filter and search query
     */
    getFilteredTasks() {
        let filtered = [...this.tasks];
        
        // Apply status filter
        switch (this.currentFilter) {
            case 'pending':
                filtered = filtered.filter(task => !task.completed);
                break;
            case 'completed':
                filtered = filtered.filter(task => task.completed);
                break;
            // 'all' shows all tasks
        }
        
        // Apply search filter
        if (this.searchQuery) {
            filtered = filtered.filter(task =>
                task.text.toLowerCase().includes(this.searchQuery)
            );
        }
        
        return filtered;
    }
    
    /**
     * Render all tasks
     */
    renderTasks() {
        const filteredTasks = this.getFilteredTasks();
        
        // Clear container
        this.elements.tasksContainer.innerHTML = '';
        
        // Show appropriate state
        if (this.tasks.length === 0) {
            this.showEmptyState();
        } else if (filteredTasks.length === 0) {
            this.showNoResults();
        } else {
            this.hideEmptyStates();
            filteredTasks.forEach(task => {
                const taskElement = this.createTaskElement(task);
                this.elements.tasksContainer.appendChild(taskElement);
            });
        }
        
        // Show/hide clear completed button
        const hasCompletedTasks = this.tasks.some(task => task.completed);
        this.elements.clearCompletedBtn.style.display = hasCompletedTasks ? 'block' : 'none';
    }
    
    /**
     * Create a task element
     */
    createTaskElement(task) {
        const taskItem = document.createElement('div');
        taskItem.className = `task-item ${task.completed ? 'completed' : ''}`;
        taskItem.setAttribute('data-task-id', task.id);
        
        taskItem.innerHTML = `
            <div class="task-checkbox ${task.completed ? 'completed' : ''}" 
                 role="checkbox" 
                 aria-checked="${task.completed}"
                 tabindex="0"
                 aria-label="Mark task as ${task.completed ? 'incomplete' : 'complete'}">
            </div>
            <div class="task-text">${this.escapeHtml(task.text)}</div>
            <div class="task-metadata">${this.formatDate(task.createdAt)}</div>
            <div class="task-actions">
                <button class="task-btn edit-btn" aria-label="Edit task">
                    <span>✏️</span> Edit
                </button>
                <button class="task-btn delete-btn" aria-label="Delete task">
                    <span>🗑️</span> Delete
                </button>
            </div>
        `;
        
        // Bind events
        const checkbox = taskItem.querySelector('.task-checkbox');
        const editBtn = taskItem.querySelector('.edit-btn');
        const deleteBtn = taskItem.querySelector('.delete-btn');
        
        checkbox.addEventListener('click', () => this.handleToggleComplete(task.id));
        checkbox.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                this.handleToggleComplete(task.id);
            }
        });
        
        editBtn.addEventListener('click', () => this.handleEditTask(task.id));
        deleteBtn.addEventListener('click', () => this.handleDeleteTask(task.id));
        
        return taskItem;
    }
    
    /**
     * Escape HTML to prevent XSS
     */
    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
    
    /**
     * Show empty state
     */
    showEmptyState() {
        this.elements.emptyState.style.display = 'block';
        this.elements.noResults.style.display = 'none';
    }
    
    /**
     * Show no results state
     */
    showNoResults() {
        this.elements.emptyState.style.display = 'none';
        this.elements.noResults.style.display = 'block';
    }
    
    /**
     * Hide empty states
     */
    hideEmptyStates() {
        this.elements.emptyState.style.display = 'none';
        this.elements.noResults.style.display = 'none';
    }
    
    /**
     * Update statistics
     */
    updateStats() {
        const total = this.tasks.length;
        const completed = this.tasks.filter(task => task.completed).length;
        const pending = total - completed;
        
        this.elements.totalTasks.textContent = total;
        this.elements.completedTasks.textContent = completed;
        this.elements.pendingTasks.textContent = pending;
    }
    
    /**
     * Save tasks to localStorage
     */
    saveTasksToStorage() {
        try {
            localStorage.setItem('todoApp_tasks', JSON.stringify(this.tasks));
        } catch (error) {
            console.error('Failed to save tasks to localStorage:', error);
            this.showToast('Failed to save tasks. Please check your storage settings.', 'error');
        }
    }
    
    /**
     * Load tasks from localStorage
     */
    loadTasksFromStorage() {
        try {
            const storedTasks = localStorage.getItem('todoApp_tasks');
            if (storedTasks) {
                this.tasks = JSON.parse(storedTasks);
                
                // Validate task structure
                this.tasks = this.tasks.filter(task => 
                    task && 
                    typeof task.id === 'string' && 
                    typeof task.text === 'string' &&
                    typeof task.completed === 'boolean'
                );
            }
        } catch (error) {
            console.error('Failed to load tasks from localStorage:', error);
            this.tasks = [];
            this.showToast('Failed to load saved tasks. Starting fresh.', 'warning');
        }
    }
    
    /**
     * Show toast notification
     */
    showToast(message, type = 'info') {
        // Remove any existing toast
        const existingToast = document.querySelector('.toast');
        if (existingToast) {
            existingToast.remove();
        }
        
        const toast = document.createElement('div');
        toast.className = `toast toast-${type}`;
        toast.textContent = message;
        
        // Add styles for toast
        Object.assign(toast.style, {
            position: 'fixed',
            top: '20px',
            right: '20px',
            padding: '12px 20px',
            borderRadius: '8px',
            color: 'white',
            fontWeight: '500',
            fontSize: '14px',
            zIndex: '10000',
            opacity: '0',
            transform: 'translateX(100%)',
            transition: 'all 0.3s ease-in-out',
            maxWidth: '300px',
            wordWrap: 'break-word'
        });
        
        // Set background color based on type
        const colors = {
            success: '#00d084',
            error: '#ff3b30',
            warning: '#ff9500',
            info: '#4a9eff'
        };
        toast.style.backgroundColor = colors[type] || colors.info;
        
        document.body.appendChild(toast);
        
        // Animate in
        setTimeout(() => {
            toast.style.opacity = '1';
            toast.style.transform = 'translateX(0)';
        }, 10);
        
        // Auto remove after 3 seconds
        setTimeout(() => {
            toast.style.opacity = '0';
            toast.style.transform = 'translateX(100%)';
            setTimeout(() => {
                if (document.body.contains(toast)) {
                    document.body.removeChild(toast);
                }
            }, 300);
        }, 3000);
    }
    
    /**
     * Export tasks as JSON
     */
    exportTasks() {
        const dataStr = JSON.stringify(this.tasks, null, 2);
        const dataBlob = new Blob([dataStr], { type: 'application/json' });
        
        const link = document.createElement('a');
        link.href = URL.createObjectURL(dataBlob);
        link.download = `todo-tasks-${new Date().toISOString().split('T')[0]}.json`;
        link.click();
        
        this.showToast('Tasks exported successfully!', 'success');
    }
    
    /**
     * Import tasks from JSON file
     */
    importTasks(file) {
        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const importedTasks = JSON.parse(e.target.result);
                
                if (Array.isArray(importedTasks)) {
                    // Validate and merge tasks
                    const validTasks = importedTasks.filter(task =>
                        task &&
                        typeof task.text === 'string' &&
                        typeof task.completed === 'boolean'
                    );
                    
                    // Add unique IDs if missing
                    validTasks.forEach(task => {
                        if (!task.id) task.id = this.generateId();
                        if (!task.createdAt) task.createdAt = Date.now();
                    });
                    
                    this.tasks = [...validTasks, ...this.tasks];
                    this.saveTasksToStorage();
                    this.renderTasks();
                    this.updateStats();
                    
                    this.showToast(`Imported ${validTasks.length} tasks!`, 'success');
                } else {
                    throw new Error('Invalid file format');
                }
            } catch (error) {
                console.error('Import failed:', error);
                this.showToast('Failed to import tasks. Please check the file format.', 'error');
            }
        };
        
        reader.readAsText(file);
    }
}

// Initialize the application when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.todoApp = new TodoApp();
});

// Export for potential external use
if (typeof module !== 'undefined' && module.exports) {
    module.exports = TodoApp;
}