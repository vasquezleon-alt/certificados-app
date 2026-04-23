const db = require('./db');

async function checkUsers() {
    try {
        const [rows] = await db.query('SELECT username, rol FROM usuarios');
        console.log('USUARIOS EN DB:', rows);
        process.exit(0);
    } catch (err) {
        console.error('Error:', err);
        process.exit(1);
    }
}

checkUsers();
