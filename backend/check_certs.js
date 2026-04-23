const db = require('./db');

async function checkCerts() {
    try {
        const [rows] = await db.query('SELECT * FROM certificados');
        console.log('CERTIFICADOS EN DB:', rows.length, rows);
        process.exit(0);
    } catch (err) {
        console.error('Error:', err);
        process.exit(1);
    }
}

checkCerts();
