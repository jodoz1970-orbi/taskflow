/**
 * 1. Clase Representativa de una Tarea
 */
class Task {
    constructor(id, title, completed = false) {
        this.id = id;
        this.title = title;
        this.completed = completed;
    }
}

/**
 * 2. Servicio de API (Asincronía)
 * Gestiona la comunicación con el servidor externo.
 */
class ApiService {
    constructor() {
        this.baseUrl = 'https://jsonplaceholder.typicode.com/todos';
    }

    async fetchTasks(limit = 5) {
        try {
            const response = await fetch(`${this.baseUrl}?_limit=${limit}`);
            if (!response.ok) {
                throw new Error('Error al cargar las tareas desde el servidor.');
            }
            return await response.json();
        } catch (error) {
            console.error('ApiService (fetchTasks):', error);
            return [];
        }
    }

    async addTask(task) {
        try {
            const response = await fetch(this.baseUrl, {
                method: 'POST',
                body: JSON.stringify(task),
                headers: {
                    'Content-type': 'application/json; charset=UTF-8'
                }
            });
            if (!response.ok) {
                throw new Error('Error al sincronizar la nueva tarea.');
            }
            return await response.json();
        } catch (error) {
            console.error('ApiService (addTask):', error);
        }
    }

    async deleteTask(id) {
        try {
            const response = await fetch(`${this.baseUrl}/${id}`, {
                method: 'DELETE'
            });
            if (!response.ok) {
                throw new Error('Error al eliminar la tarea del servidor.');
            }
            return true;
        } catch (error) {
            console.error('ApiService (deleteTask):', error);
            return false;
        }
    }
}

/**
 * 3. Gestor de Tareas (Lógica de Negocio)
 * Administra el estado de la aplicación.
 */
class TodoManager {
    constructor() {
        this.tasks = [];
        this.api = new ApiService();
    }

    async init() {
        const rawTasks = await this.api.fetchTasks();
        this.tasks = rawTasks.map(t => new Task(t.id, t.title, t.completed));
    }

    addLocalTask(title) {
        const newTask = new Task(Date.now(), title, false);
        this.tasks.push(newTask);
        return newTask;
    }

    removeTask(id) {
        this.tasks = this.tasks.filter(task => task.id !== id);
    }

    toggleTaskStatus(id) {
        const task = this.tasks.find(t => t.id === id);
        if (task) {
            task.completed = !task.completed;
        }
    }

    editTaskTitle(id, newTitle) {
        const task = this.tasks.find(t => t.id === id);
        if (task) {
            task.title = newTitle;
        }
    }
}

/**
 * 4. Gestor de Interfaz (DOM y Eventos)
 * Controla lo que el usuario ve y cómo interactúa.
 */
class UIManager {
    constructor(todoManager) {
        this.manager = todoManager;
        this.listElement = document.getElementById('todo-list');
        this.form = document.getElementById('todo-form');
        this.input = document.getElementById('todo-input');
        this.countText = document.getElementById('task-count');
        this.loader = document.getElementById('loader');

        this.initEvents();
    }

    initEvents() {
        // Evento para añadir tarea
        this.form.addEventListener('submit', (e) => {
            e.preventDefault();
            this.handleAddTask();
        });

        // Delegación de eventos (clics en la lista)
        this.listElement.addEventListener('click', (e) => {
            const itemElement = e.target.closest('.todo-item');
            if (!itemElement) return;

            const id = Number(itemElement.dataset.id);
            const target = e.target;

            // Lógica para botones o checkbox
            if (target.closest('.delete-btn')) {
                this.handleDeleteTask(id);
            } else if (target.closest('.edit-btn')) {
                this.handleEditTask(id);
            } else if (target.type === 'checkbox') {
                this.handleToggleTask(id);
            }
        });
    }

    async handleAddTask() {
        const title = this.input.value.trim();
        if (!title) return;

        this.showLoader(true);
        const newTask = this.manager.addLocalTask(title);
        
        // Sincronización asíncrona (opcional, no bloquea la UI)
        await this.manager.api.addTask(newTask);
        
        this.input.value = '';
        this.render();
        this.showLoader(false);
    }

    async handleDeleteTask(id) {
        this.manager.removeTask(id);
        this.render();
        // Llamada asíncrona a la API
        await this.manager.api.deleteTask(id);
    }

    handleToggleTask(id) {
        this.manager.toggleTaskStatus(id);
        this.render();
    }

    handleEditTask(id) {
        const task = this.manager.tasks.find(t => t.id === id);
        const newTitle = prompt('Edita tu tarea:', task ? task.title : '');
        
        if (newTitle !== null && newTitle.trim() !== '') {
            this.manager.editTaskTitle(id, newTitle.trim());
            this.render();
        }
    }

    showLoader(show) {
        if (this.loader) {
            this.loader.classList.toggle('hidden', !show);
        }
    }

    render() {
        this.listElement.innerHTML = '';
        
        this.manager.tasks.forEach(task => {
            const li = document.createElement('li');
            li.className = `todo-item ${task.completed ? 'completed' : ''}`;
            li.dataset.id = task.id;
            
            li.innerHTML = `
                <div class="task-content">
                    <input type="checkbox" ${task.completed ? 'checked' : ''}>
                    <span>${this.escapeHTML(task.title)}</span>
                </div>
                <div class="actions">
                    <button class="edit-btn" title="Editar"><i class="fas fa-edit"></i></button>
                    <button class="delete-btn" title="Eliminar"><i class="fas fa-trash"></i></button>
                </div>
            `;
            this.listElement.appendChild(li);
        });
        
        this.updateCount();
    }

    updateCount() {
        const pending = this.manager.tasks.filter(t => !t.completed).length;
        this.countText.innerText = `${pending} tarea${pending !== 1 ? 's' : ''} pendiente${pending !== 1 ? 's' : ''}`;
    }

    // Seguridad: Evitar ataques XSS al renderizar texto del usuario
    escapeHTML(str) {
        const div = document.createElement('div');
        div.textContent = str;
        return div.innerHTML;
    }
}

/**
 * Inicialización de la Aplicación
 */
document.addEventListener('DOMContentLoaded', async () => {
    const manager = new TodoManager();
    const ui = new UIManager(manager);

    ui.showLoader(true);
    try {
        await manager.init();
        ui.render();
    } catch (error) {
        console.error('Error al inicializar la aplicación:', error);
    } finally {
        ui.showLoader(false);
    }
});