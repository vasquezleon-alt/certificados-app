const express = require('express');
const router = express.Router();
const db = require('../db');
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

// Clave secreta (en un entorno real debería estar en process.env)
const JWT_SECRET = process.env.JWT_SECRET || 'super_secreto_certificados_123';

// === MIDDLEWARE DE AUTENTICACIÓN ===
const verificarToken = (req, res, next) => {
    const token = req.headers['authorization'];
    if (!token) return res.status(403).json({ error: 'Se requiere token de autenticación (Inicia sesión)' });

    try {
        // El token viene como "Bearer <token>"
        const decoded = jwt.verify(token.split(' ')[1], JWT_SECRET);
        req.usuario = decoded;
        next();
    } catch (err) {
        return res.status(401).json({ error: 'Token inválido o expirado' });
    }
};

// === RUTAS PÚBLICAS ===
// Login
router.post('/login', async (req, res) => {
    const { username, password } = req.body;
    try {
        const [rows] = await db.query('SELECT * FROM usuarios WHERE username = ?', [username]);
        if (rows.length === 0) return res.status(401).json({ error: 'Usuario o contraseña incorrectos' });

        const usuario = rows[0];
        const esValida = await bcrypt.compare(password, usuario.password);
        
        if (!esValida) return res.status(401).json({ error: 'Usuario o contraseña incorrectos' });

        // Generar Token JWT
        const token = jwt.sign({ id: usuario.id, username: usuario.username }, JWT_SECRET, { expiresIn: '8h' });
        
        res.json({ success: true, token, username: usuario.username });
    } catch (error) {
        res.status(500).json({ error: 'Error en el servidor al intentar iniciar sesión' });
    }
});

// Validar certificado por código (Pública)
router.get('/certificados/:codigo', async (req, res) => {
    try {
        const [rows] = await db.query(`
            SELECT c.*, e.nombre_completo, d.nombre_diplomado
            FROM certificados c
            JOIN estudiantes e ON c.estudiante_id = e.id
            JOIN diplomados d ON c.diplomado_id = d.id
            WHERE c.codigo_verificacion = ?
        `, [req.params.codigo]);

        if (rows.length > 0) {
            res.json(rows[0]);
        } else {
            res.status(404).json({ error: 'Certificado no encontrado' });
        }
    } catch (error) {
        res.status(500).json({ error: 'Error al validar certificado' });
    }
});

// Registrar el Usuario Admin Initial (HACK: Ruta pública oculta solo para facilitar tu vida)
router.post('/setup', async (req, res) => {
    try {
        const hash = await bcrypt.hash('admin123', 10);
        await db.query(`CREATE TABLE IF NOT EXISTS usuarios (
            id INT AUTO_INCREMENT PRIMARY KEY,
            username VARCHAR(50) UNIQUE NOT NULL,
            password VARCHAR(255) NOT NULL,
            creado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )`);
        
        // Verificar si existe
        const [rows] = await db.query('SELECT * FROM usuarios WHERE username = "admin"');
        if(rows.length === 0){
            await db.query('INSERT INTO usuarios (username, password) VALUES (?, ?)', ['admin', hash]);
            return res.json({ message: 'Usuario admin creado exitosamente (CLAVE: admin123)' });
        }
        res.json({ message: 'El usuario admin ya existe.' });
    } catch (error) {
        res.status(500).json({ error: 'Error al hacer el setup: ' + error.message });
    }
});


// === RUTAS PROTEGIDAS (Requieren Token) ===

// Obtener todos los estudiantes
router.get('/estudiantes', verificarToken, async (req, res) => {
    try {
        const [rows] = await db.query('SELECT * FROM estudiantes');
        res.json(rows);
    } catch (error) {
        res.status(500).json({ error: 'Error al obtener estudiantes' });
    }
});

// Crear nuevo estudiante
router.post('/estudiantes', verificarToken, async (req, res) => {
    const { nombre_completo } = req.body;
    try {
        const [result] = await db.query('INSERT INTO estudiantes (nombre_completo) VALUES (?)', [nombre_completo]);
        res.json({ success: true, id: result.insertId });
    } catch (error) {
        res.status(500).json({ error: 'Error al crear estudiante' });
    }
});

// Obtener todos los diplomados
router.get('/diplomados', verificarToken, async (req, res) => {
    try {
        const [rows] = await db.query('SELECT * FROM diplomados');
        res.json(rows);
    } catch (error) {
        res.status(500).json({ error: 'Error al obtener diplomados' });
    }
});

// Crear nuevo diplomado
router.post('/diplomados', verificarToken, async (req, res) => {
    const { nombre_diplomado } = req.body;
    try {
        const [result] = await db.query('INSERT INTO diplomados (nombre_diplomado, descripcion) VALUES (?, ?)', [nombre_diplomado, 'Cargado desde el panel']);
        res.json({ success: true, id: result.insertId });
    } catch (error) {
        res.status(500).json({ error: 'Error al crear diplomado' });
    }
});

// Guardar un nuevo certificado generado
router.post('/certificados', verificarToken, async (req, res) => {
    const { estudiante_id, diplomado_id, fecha_emision } = req.body;
    
    // Generar un código único
    const codigo_verificacion = crypto.randomBytes(6).toString('hex').toUpperCase();

    try {
        const [result] = await db.query(
            'INSERT INTO certificados (estudiante_id, diplomado_id, fecha_emision, codigo_verificacion) VALUES (?, ?, ?, ?)',
            [estudiante_id, diplomado_id, fecha_emision, codigo_verificacion]
        );
        res.json({ success: true, id: result.insertId, codigo_verificacion });
    } catch (error) {
        res.status(500).json({ error: 'Error al guardar el certificado' });
    }
});

module.exports = router;
