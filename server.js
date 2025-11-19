 const express = require('express');
const fs = require('fs');
const path = require('path');
const app = express();
const PORT = 3000;

// Middleware para procesar el cuerpo de las peticiones en formato JSON
app.use(express.json());

// Ruta al archivo JSON
const TASKS_FILE = path.join(__dirname, 'tasks.json');

// --- Funciones de Utilidad para Leer/Escribir en el archivo ---

// Función para leer las tareas del archivo JSON de forma síncrona
const readTasks = () => {
    try {
        const data = fs.readFileSync(TASKS_FILE, 'utf8');
        return JSON.parse(data);
    } catch (error) {
        // Si el archivo no existe o está vacío, devuelve un array vacío
        if (error.code === 'ENOENT' || error.message.includes('Unexpected end of JSON input')) {
             console.log("Archivo tasks.json no encontrado o vacío. Inicializando con lista vacía.");
             return [];
        }
        console.error("Error al leer tareas:", error);
        return [];
    }
};

// Función para escribir las tareas en el archivo JSON
const writeTasks = (tasks) => {
    try {
        fs.writeFileSync(TASKS_FILE, JSON.stringify(tasks, null, 2), 'utf8');
    } catch (error) {
        console.error("Error al escribir tareas:", error);
    }
};


// -----------------------------------------------------------
// 1. Obtener una lista de tareas (GET /tasks)
// -----------------------------------------------------------
app.get('/tasks', (req, res) => {
    const tasks = readTasks();
    // Devuelve el JSON de tareas
    res.json(tasks);
});

// -----------------------------------------------------------
// 2. Obtener una tarea por nombre (GET /tasks/name/:taskName)
// -----------------------------------------------------------
app.get('/tasks/name/:taskName', (req, res) => {
    const taskName = req.params.taskName.toLowerCase();
    const tasks = readTasks();
    
    // Busca la tarea por nombre (insensible a mayúsculas/minúsculas)
    const task = tasks.find(t => t.name.toLowerCase() === taskName);

    if (task) {
        return res.json(task);
    }
    // Devuelve un error 404 si no se encuentra
    res.status(404).json({ error: "Tarea no encontrada" });
});

// -----------------------------------------------------------
// 3. Obtener listado tareas pendientes (GET /tasks/pending)
// -----------------------------------------------------------
app.get('/tasks/pending', (req, res) => {
    const tasks = readTasks();
    // Filtra donde 'done' es false
    const pendingTasks = tasks.filter(t => !t.done);
    res.json(pendingTasks);
});

// -----------------------------------------------------------
// 4. Obtener listado tareas completadas (GET /tasks/completed)
// -----------------------------------------------------------
app.get('/tasks/completed', (req, res) => {
    const tasks = readTasks();
    // Filtra donde 'done' es true
    const completedTasks = tasks.filter(t => t.done);
    res.json(completedTasks);
});

// -----------------------------------------------------------
// 5. Agregar una nueva tarea (POST /tasks)
// -----------------------------------------------------------
app.post('/tasks', (req, res) => {
    const tasks = readTasks();
    const { name, description } = req.body;

    if (!name) {
        return res.status(400).json({ error: "Datos inválidos, se requiere 'name'." });
    }

    // Calcula el nuevo ID (usa el ID más alto + 1 o 1 si la lista está vacía)
    const newId = tasks.length > 0 ? Math.max(...tasks.map(t => t.id)) + 1 : 1;

    const newTask = {
        id: newId,
        name: name,
        description: description || "", // Si no hay descripción, es cadena vacía
        done: false // Por defecto, la nueva tarea está pendiente
    };

    tasks.push(newTask);
    writeTasks(tasks); // Guarda la lista actualizada
    
    // Devuelve la nueva tarea y código 201 (Creado)
    res.status(201).json(newTask);
});

// -----------------------------------------------------------
// 6. Actualizar una tarea existente (PUT /tasks/:id)
// -----------------------------------------------------------
app.put('/tasks/:id', (req, res) => {
    const taskId = parseInt(req.params.id);
    const tasks = readTasks();
    const taskIndex = tasks.findIndex(t => t.id === taskId);

    if (taskIndex === -1) {
        return res.status(404).json({ error: "Tarea no encontrada" });
    }

    const { name, description, done } = req.body;
    
    // Si no se envía un cuerpo JSON, da error
    if (!req.body || Object.keys(req.body).length === 0) {
        return res.status(400).json({ error: "Datos de actualización inválidos." });
    }

    // Actualiza los campos existentes
    tasks[taskIndex] = {
        ...tasks[taskIndex], // Mantiene los campos que no se envían
        name: name !== undefined ? name : tasks[taskIndex].name,
        description: description !== undefined ? description : tasks[taskIndex].description,
        done: done !== undefined ? done : tasks[taskIndex].done
    };

    writeTasks(tasks);
    res.json(tasks[taskIndex]);
});

// -----------------------------------------------------------
// 7. Actualizar el estado de una tarea (PATCH /tasks/:id/status)
// -----------------------------------------------------------
app.patch('/tasks/:id/status', (req, res) => {
    const taskId = parseInt(req.params.id);
    const tasks = readTasks();
    const taskIndex = tasks.findIndex(t => t.id === taskId);

    if (taskIndex === -1) {
        return res.status(404).json({ error: "Tarea no encontrada" });
    }

    const { done } = req.body;

    // Se asegura de que 'done' esté presente y sea un booleano
    if (done === undefined || typeof done !== 'boolean') {
        return res.status(400).json({ error: "Datos inválidos, se requiere 'done' (booleano)." });
    }
    
    // Actualiza solo el campo 'done'
    tasks[taskIndex].done = done;

    writeTasks(tasks);
    res.json(tasks[taskIndex]);
});

// -----------------------------------------------------------
// 8. Eliminar una tarea especifica (DELETE /tasks/:id)
// -----------------------------------------------------------
app.delete('/tasks/:id', (req, res) => {
    const taskId = parseInt(req.params.id);
    const tasks = readTasks();
    const initialLength = tasks.length;
    
    // Filtra para excluir la tarea con el ID coincidente
    const updatedTasks = tasks.filter(t => t.id !== taskId);

    if (updatedTasks.length < initialLength) {
        writeTasks(updatedTasks); // Guarda la lista sin la tarea eliminada
        // Código 200 con mensaje de éxito
        return res.json({ message: `Tarea con ID ${taskId} eliminada.` });
    }
    
    // Si no se encontró y eliminó, devuelve un error 404
    res.status(404).json({ error: "Tarea no encontrada" });
});


// Inicia el servidor
app.listen(PORT, () => {
    console.log(`🚀 Servidor Node.js corriendo en http://localhost:${PORT}`);
});
