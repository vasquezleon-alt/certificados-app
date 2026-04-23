const db = require('./backend/db');
const bcrypt = require('bcryptjs');

async function fixUsers() {
    try {
        console.log('--- Corrigiendo tabla usuarios ---');
        
        // 1. Asegurar columna rol
        try {
            await db.query('ALTER TABLE usuarios ADD COLUMN rol VARCHAR(20) DEFAULT "admin" AFTER password');
            console.log('Columna "rol" añadida.');
        } catch (e) {
            console.log('La columna "rol" ya existe o la tabla no existe.');
        }

        // 2. Crear operador
        const hash = await bcrypt.hash('user123', 10);
        const [rows] = await db.query('SELECT * FROM usuarios WHERE username = "operador"');
        if (rows.length === 0) {
            await db.query('INSERT INTO usuarios (username, password, rol) VALUES (?, ?, ?)', ['operador', hash, 'user']);
            console.log('Usuario "operador" creado (clave: user123).');
        } else {
            // Asegurar que tenga rol user
            await db.query('UPDATE usuarios SET rol = "user" WHERE username = "operador"');
            console.log('Usuario "operador" actualizado.');
        }

        // 3. Asegurar que admin tenga rol admin
        await db.query('UPDATE usuarios SET rol = "admin" WHERE username = "admin"');
        console.log('Admin actualizado.');

        console.log('--- Listo ---');
        process.exit(0);
    } catch (err) {
        console.error('Error:', err);
        process.exit(1);
    }
}

fixUsers();
