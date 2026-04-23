const express = require('express');
const router = express.Router();

// === RUTAS DE EMERGENCIA (PARA PRUEBAS) ===
router.get('/test-api', (req, res) => res.json({ message: 'API COMPLETAMENTE ACTIVA' }));

router.get('/consultar-recientes', async (req, res) => {
    try {
        const [rows] = await db.query('SELECT c.*, e.nombre_completo, d.nombre_diplomado FROM certificados c LEFT JOIN estudiantes e ON c.estudiante_id = e.id LEFT JOIN diplomados d ON c.diplomado_id = d.id ORDER BY c.creado_en DESC LIMIT 5');
        res.json(rows);
    } catch (e) { res.status(500).json({ error: e.message }); }
});

router.get('/consultar-historial', async (req, res) => {
    try {
        const [rows] = await db.query('SELECT c.*, e.nombre_completo, d.nombre_diplomado FROM certificados c LEFT JOIN estudiantes e ON c.estudiante_id = e.id LEFT JOIN diplomados d ON c.diplomado_id = d.id ORDER BY c.creado_en DESC');
        res.json(rows);
    } catch (e) { res.status(500).json({ error: e.message }); }
});
const db = require('../db');
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const multer = require('multer');
const xlsx = require('xlsx');

// Configuración de multer (memoria para parsear Excel)
const upload = multer({ storage: multer.memoryStorage() });

// Clave secreta (en un entorno real debería estar en process.env)
const JWT_SECRET = process.env.JWT_SECRET || 'super_secreto_certificados_123';

// === MIDDLEWARE DE AUTENTICACIÓN ===
const verificarToken = (req, res, next) => {
    const token = req.headers['authorization'];
    if (!token) return res.status(403).json({ error: 'Se requiere token de autenticación (Inicia sesión)' });

    try {
        const decoded = jwt.verify(token.split(' ')[1], JWT_SECRET);
        req.usuario = decoded;
        next();
    } catch (err) {
        return res.status(401).json({ error: 'Token inválido o expirado' });
    }
};

const verificarAdmin = (req, res, next) => {
    if (req.usuario && req.usuario.rol === 'admin') {
        next();
    } else {
        res.status(403).json({ error: 'Acceso denegado: Se requieren permisos de administrador' });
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

        // Generar Token JWT incluyendo el rol
        const token = jwt.sign({ id: usuario.id, username: usuario.username, rol: usuario.rol }, JWT_SECRET, { expiresIn: '8h' });
        
        res.json({ success: true, token, username: usuario.username, rol: usuario.rol });
    } catch (error) {
        res.status(500).json({ error: 'Error en el servidor al intentar iniciar sesión' });
    }
});

// Test route
router.get('/test-api', (req, res) => res.json({ message: 'API OK' }));

// === RUTAS PRIVADAS (VERIFICAR TOKEN) ===
// (Se movieron aquí para evitar conflictos con rutas parametrizadas)

// (Rutas movidas al inicio)


// Validar certificado por código (Pública)
router.get('/certificados/validar/:codigo', async (req, res) => {
    try {
        const [rows] = await db.query(`
            SELECT c.*, e.nombre_completo, e.numero_documento, d.nombre_diplomado, d.horas
            FROM certificados c
            JOIN estudiantes e ON c.estudiante_id = e.id
            JOIN diplomados d ON c.diplomado_id = d.id
            WHERE c.codigo_verificacion = ?
        `, [req.params.codigo]);

        if (rows.length > 0) {
            res.json(rows[0]);
        } else {
            res.status(404).json({ error: 'Certificado no encontrado [ERROR_X_VALIDACION]' });
        }
    } catch (error) {
        res.status(500).json({ error: 'Error al validar certificado' });
    }
});

// Registrar el Usuario Admin Initial (HACK: Ruta pública oculta solo para facilitar tu vida)
router.post('/setup', async (req, res) => {
    try {
        const hashAdmin = await bcrypt.hash('admin123', 10);
        const hashUser = await bcrypt.hash('user123', 10);

        await db.query(`CREATE TABLE IF NOT EXISTS usuarios (
            id INT AUTO_INCREMENT PRIMARY KEY,
            username VARCHAR(50) UNIQUE NOT NULL,
            password VARCHAR(255) NOT NULL,
            rol VARCHAR(20) DEFAULT 'admin',
            creado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )`);

        // Intentar agregar columna rol si no existe (por si ya existe la tabla)
        try {
            await db.query('ALTER TABLE usuarios ADD COLUMN rol VARCHAR(20) DEFAULT "admin" AFTER password');
        } catch(e) {}
        
        // Admin
        const [adminRows] = await db.query('SELECT * FROM usuarios WHERE username = "admin"');
        if(adminRows.length === 0){
            await db.query('INSERT INTO usuarios (username, password, rol) VALUES (?, ?, ?)', ['admin', hashAdmin, 'admin']);
        }

        // Operador (Menos privilegios)
        const [userRows] = await db.query('SELECT * FROM usuarios WHERE username = "operador"');
        if(userRows.length === 0){
            await db.query('INSERT INTO usuarios (username, password, rol) VALUES (?, ?, ?)', ['operador', hashUser, 'user']);
        }

        res.json({ message: 'Setup de roles completado. Cuentas: admin (admin123) y operador (user123)' });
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

// Crear estudiante (Solo Admin)
router.post('/estudiantes', verificarToken, verificarAdmin, async (req, res) => {
    const { nombre_completo, numero_documento } = req.body;
    if (!nombre_completo) return res.status(400).json({ error: 'nombre_completo es requerido' });
    try {
        const [result] = await db.query('INSERT INTO estudiantes (nombre_completo, numero_documento) VALUES (?, ?)', [nombre_completo, numero_documento || null]);
        res.json({ success: true, id: result.insertId });
    } catch (error) {
        res.status(500).json({ error: 'Error al crear estudiante' });
    }
});

// Actualizar estudiante (Solo Admin)
router.put('/estudiantes/:id', verificarToken, verificarAdmin, async (req, res) => {
    const { nombre_completo, numero_documento } = req.body;
    if (!nombre_completo) return res.status(400).json({ error: 'nombre_completo es requerido' });
    try {
        await db.query('UPDATE estudiantes SET nombre_completo = ?, numero_documento = ? WHERE id = ?', [nombre_completo, numero_documento || null, req.params.id]);
        res.json({ success: true });
    } catch (error) {
        res.status(500).json({ error: 'Error al actualizar estudiante' });
    }
});

// Eliminar estudiante (Solo Admin)
router.delete('/estudiantes/:id', verificarToken, verificarAdmin, async (req, res) => {
    try {
        await db.query('DELETE FROM estudiantes WHERE id = ?', [req.params.id]);
        res.json({ success: true });
    } catch (error) {
        res.status(500).json({ error: 'Error al eliminar estudiante. Puede tener certificados asociados.' });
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

// Crear diplomado (Solo Admin)
router.post('/diplomados', verificarToken, verificarAdmin, async (req, res) => {
    const { nombre_diplomado, horas, descripcion, nombre_instructor, cargo_instructor, nombre_jefe, cargo_jefe, firma_instructor, firma_jefe } = req.body;
    if (!nombre_diplomado) return res.status(400).json({ error: 'nombre_diplomado es requerido' });
    try {
        const [result] = await db.query(
            'INSERT INTO diplomados (nombre_diplomado, descripcion, horas, nombre_instructor, cargo_instructor, nombre_jefe, cargo_jefe, firma_instructor, firma_jefe) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
            [nombre_diplomado, descripcion || '', horas || 120, nombre_instructor || null, cargo_instructor || null, nombre_jefe || null, cargo_jefe || null, firma_instructor || null, firma_jefe || null]
        );
        res.json({ success: true, id: result.insertId });
    } catch (error) {
        res.status(500).json({ error: 'Error al crear diplomado' });
    }
});

// Actualizar diplomado (Solo Admin)
router.put('/diplomados/:id', verificarToken, verificarAdmin, async (req, res) => {
    const { nombre_diplomado, horas, descripcion, nombre_instructor, cargo_instructor, nombre_jefe, cargo_jefe, firma_instructor, firma_jefe } = req.body;
    if (!nombre_diplomado) return res.status(400).json({ error: 'nombre_diplomado es requerido' });
    try {
        await db.query(
            'UPDATE diplomados SET nombre_diplomado=?, horas=?, descripcion=?, nombre_instructor=?, cargo_instructor=?, nombre_jefe=?, cargo_jefe=?, firma_instructor=?, firma_jefe=? WHERE id=?',
            [nombre_diplomado, horas || 120, descripcion || '', nombre_instructor || null, cargo_instructor || null, nombre_jefe || null, cargo_jefe || null, firma_instructor || null, firma_jefe || null, req.params.id]
        );
        res.json({ success: true });
    } catch (error) {
        res.status(500).json({ error: 'Error al actualizar diplomado' });
    }
});

// Eliminar diplomado (Solo Admin)
router.delete('/diplomados/:id', verificarToken, verificarAdmin, async (req, res) => {
    try {
        await db.query('DELETE FROM diplomados WHERE id = ?', [req.params.id]);
        res.json({ success: true });
    } catch (error) {
        res.status(500).json({ error: 'Error al eliminar diplomado. Puede tener certificados asociados.' });
    }
});

// ===== INSTRUCTORES =====

// Obtener todos los instructores
router.get('/instructores', verificarToken, async (req, res) => {
    try {
        const [rows] = await db.query('SELECT * FROM instructores ORDER BY creado_en DESC');
        res.json(rows);
    } catch (error) {
        res.status(500).json({ error: 'Error al obtener instructores' });
    }
});

// Crear nuevo instructor
router.post('/instructores', verificarToken, async (req, res) => {
    const { nombre_completo, numero_documento, especialidad, email } = req.body;
    if (!nombre_completo) return res.status(400).json({ error: 'nombre_completo es requerido' });
    try {
        const [result] = await db.query(
            'INSERT INTO instructores (nombre_completo, numero_documento, especialidad, email) VALUES (?, ?, ?, ?)',
            [nombre_completo, numero_documento || null, especialidad || null, email || null]
        );
        res.json({ success: true, id: result.insertId });
    } catch (error) {
        res.status(500).json({ error: 'Error al crear instructor' });
    }
});

// Actualizar instructor
router.put('/instructores/:id', verificarToken, async (req, res) => {
    const { nombre_completo, numero_documento, especialidad, email } = req.body;
    if (!nombre_completo) return res.status(400).json({ error: 'nombre_completo es requerido' });
    try {
        await db.query(
            'UPDATE instructores SET nombre_completo = ?, numero_documento = ?, especialidad = ?, email = ? WHERE id = ?',
            [nombre_completo, numero_documento || null, especialidad || null, email || null, req.params.id]
        );
        res.json({ success: true });
    } catch (error) {
        res.status(500).json({ error: 'Error al actualizar instructor' });
    }
});

// Eliminar instructor
router.delete('/instructores/:id', verificarToken, async (req, res) => {
    try {
        await db.query('DELETE FROM instructores WHERE id = ?', [req.params.id]);
        res.json({ success: true });
    } catch (error) {
        res.status(500).json({ error: 'Error al eliminar instructor' });
    }
});

// Carga masiva de instructores desde Excel
router.post('/instructores/bulk', verificarToken, upload.single('file'), async (req, res) => {
    try {
        if (!req.file) return res.status(400).json({ error: 'No se subió ningún archivo' });

        const workbook = xlsx.read(req.file.buffer, { type: 'buffer' });
        const sheet = workbook.Sheets[workbook.SheetNames[0]];
        const data = xlsx.utils.sheet_to_json(sheet);

        let insertados = 0;
        let ignorados = 0;

        for (const row of data) {
            const nombre = row.nombre_completo || row.Nombre || row.nombre;
            const documento = row.numero_documento || row.documento || row.Documento || null;
            const especialidad = row.especialidad || row.Especialidad || null;
            const email = row.email || row.Email || row.correo || null;

            if (nombre && typeof nombre === 'string' && nombre.trim() !== '') {
                await db.query(
                    'INSERT INTO instructores (nombre_completo, numero_documento, especialidad, email) VALUES (?, ?, ?, ?)',
                    [nombre.trim(), documento, especialidad, email]
                );
                insertados++;
            } else {
                ignorados++;
            }
        }

        res.json({ success: true, insertados, ignorados });
    } catch (error) {
        console.error('Error in instructor bulk upload:', error);
        res.status(500).json({ error: 'Error al procesar el archivo Excel' });
    }
});

// (Ruta duplicada eliminada)

// Guardar un nuevo certificado generado
router.post('/certificados', verificarToken, async (req, res) => {
    const { estudiante_id, diplomado_id, fecha_emision, fecha_inicio, fecha_fin } = req.body;
    const codigo_verificacion = crypto.randomBytes(6).toString('hex').toUpperCase();
    try {
        const [result] = await db.query(
            'INSERT INTO certificados (estudiante_id, diplomado_id, fecha_emision, fecha_inicio, fecha_fin, codigo_verificacion) VALUES (?, ?, ?, ?, ?, ?)',
            [estudiante_id, diplomado_id, fecha_emision, fecha_inicio || null, fecha_fin || null, codigo_verificacion]
        );
        res.json({ success: true, id: result.insertId, codigo_verificacion });
    } catch (error) {
        res.status(500).json({ error: 'Error al guardar el certificado' });
    }
});

// Carga masiva de certificados desde Excel (Solo Admin)
router.post('/certificados/bulk', verificarToken, verificarAdmin, upload.single('file'), async (req, res) => {
    try {
        if (!req.file) return res.status(400).json({ error: 'No se subió ningún archivo' });

        const workbook = xlsx.read(req.file.buffer, { type: 'buffer' });
        const sheet = workbook.Sheets[workbook.SheetNames[0]];
        const data = xlsx.utils.sheet_to_json(sheet);

        let generados = 0;
        const { diplomado_id: forcedDipId } = req.body;

        for (const row of data) {
            try {
                const nombre = (row.nombre_completo || row.Nombre || '').toString().trim();
                const documento = (row.numero_documento || row.documento || '').toString().trim() || null;
                const nombre_diplomado = (row.nombre_diplomado || row.diplomado || '').toString().trim();
                const horas = parseInt(row.horas) || 120;
                const descripcion = (row.descripcion || '').toString().trim() || '';
                const nombre_instructor = (row.nombre_instructor || row.instructor || '').toString().trim() || null;
                const cargo_instructor = (row.cargo_instructor || '').toString().trim() || null;
                const nombre_jefe = (row.nombre_jefe || row.jefe || '').toString().trim() || null;
                const cargo_jefe = (row.cargo_jefe || '').toString().trim() || null;
                const fecha = row.fecha_emision ? new Date(row.fecha_emision).toISOString().split('T')[0] : new Date().toISOString().split('T')[0];

                if (!nombre || (!nombre_diplomado && !forcedDipId)) { errores.push(`Fila vacía o sin datos suficientes`); continue; }

                // Upsert estudiante
                let [[estExisting]] = await db.query('SELECT id FROM estudiantes WHERE nombre_completo = ? LIMIT 1', [nombre]);
                let estudiante_id;
                if (estExisting) {
                    estudiante_id = estExisting.id;
                    if (documento) await db.query('UPDATE estudiantes SET numero_documento=? WHERE id=?', [documento, estudiante_id]);
                } else {
                    const [r] = await db.query('INSERT INTO estudiantes (nombre_completo, numero_documento) VALUES (?,?)', [nombre, documento]);
                    estudiante_id = r.insertId;
                }

                // Upsert diplomado
                let diplomado_id;
                if (forcedDipId) {
                    diplomado_id = forcedDipId;
                } else {
                    let [[dipExisting]] = await db.query('SELECT id FROM diplomados WHERE nombre_diplomado = ? LIMIT 1', [nombre_diplomado]);
                    if (dipExisting) {
                        diplomado_id = dipExisting.id;
                        await db.query('UPDATE diplomados SET horas=?,nombre_instructor=?,cargo_instructor=?,nombre_jefe=?,cargo_jefe=? WHERE id=?',
                            [horas, nombre_instructor, cargo_instructor, nombre_jefe, cargo_jefe, diplomado_id]);
                    } else {
                        const [r] = await db.query(
                            'INSERT INTO diplomados (nombre_diplomado, descripcion, horas, nombre_instructor, cargo_instructor, nombre_jefe, cargo_jefe) VALUES (?,?,?,?,?,?,?)',
                            [nombre_diplomado, descripcion, horas, nombre_instructor, cargo_instructor, nombre_jefe, cargo_jefe]
                        );
                        diplomado_id = r.insertId;
                    }
                }

                // Insertar certificado
                const codigo = crypto.randomBytes(6).toString('hex').toUpperCase();
                const f_inicio = row.fecha_inicio ? new Date(row.fecha_inicio).toISOString().split('T')[0] : null;
                const f_fin = row.fecha_fin ? new Date(row.fecha_fin).toISOString().split('T')[0] : null;

                await db.query(
                    'INSERT INTO certificados (estudiante_id, diplomado_id, fecha_emision, fecha_inicio, fecha_fin, codigo_verificacion) VALUES (?,?,?,?,?,?)',
                    [estudiante_id, diplomado_id, fecha, f_inicio, f_fin, codigo]
                );
                generados++;
            } catch(rowErr) {
                errores.push(rowErr.message);
            }
        }

        res.json({ success: true, generados, errores });
    } catch (error) {
        console.error('Error in cert bulk upload:', error);
        res.status(500).json({ error: 'Error al procesar el archivo Excel' });
    }
});

// Obtener estadísticas para el dashboard
router.get('/stats', verificarToken, async (req, res) => {
    try {
        const [[{ total_certificados }]] = await db.query('SELECT COUNT(*) as total_certificados FROM certificados');
        const [[{ total_estudiantes }]] = await db.query('SELECT COUNT(*) as total_estudiantes FROM estudiantes');
        const [[{ total_diplomados }]] = await db.query('SELECT COUNT(*) as total_diplomados FROM diplomados');
        
        res.json({
            certificados: total_certificados,
            estudiantes: total_estudiantes,
            programas: total_diplomados
        });
    } catch (error) {
        console.error('Error fetching stats:', error);
        res.status(500).json({ error: 'Error al obtener estadísticas' });
    }
});

// Carga masiva de estudiantes desde Excel
router.post('/estudiantes/bulk', verificarToken, upload.single('file'), async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ error: 'No se subió ningún archivo' });
        }
        
        const workbook = xlsx.read(req.file.buffer, { type: 'buffer' });
        const sheetName = workbook.SheetNames[0];
        const sheet = workbook.Sheets[sheetName];
        const data = xlsx.utils.sheet_to_json(sheet);
        
        let insertados = 0;
        let ignorados = 0;
        
        for (const row of data) {
            // Se asume que la columna en el excel se llama 'nombre_completo' y opcionalmente 'numero_documento'
            const nombre = row.nombre_completo || row.Nombre || row.nombre;
            const documento = row.numero_documento || row.documento || row.Documento || null;
            
            if (nombre && typeof nombre === 'string' && nombre.trim() !== '') {
                await db.query('INSERT INTO estudiantes (nombre_completo, numero_documento) VALUES (?, ?)', [nombre.trim(), documento]);
                insertados++;
            } else {
                ignorados++;
            }
        }
        
        res.json({ success: true, insertados, ignorados });
    } catch (error) {
        console.error('Error in bulk upload:', error);
        res.status(500).json({ error: 'Error al procesar el archivo Excel' });
    }
});

module.exports = router;
