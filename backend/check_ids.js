const db = require('./db');

async function checkIds() {
    try {
        const [est] = await db.query('SELECT id FROM estudiantes');
        const [dip] = await db.query('SELECT id FROM diplomados');
        console.log('ESTUDIANTES IDS:', est.map(e => e.id));
        console.log('DIPLOMADOS IDS:', dip.map(d => d.id));
        process.exit(0);
    } catch (err) {
        console.error('Error:', err);
        process.exit(1);
    }
}

checkIds();
