const db = require('./db');

async function migrate() {
    try {
        console.log("Iniciando migración...");
        // 1. Alter estudiantes
        try {
            await db.query("ALTER TABLE estudiantes ADD COLUMN numero_documento VARCHAR(50)");
            console.log("Columna 'numero_documento' agregada a estudiantes.");
        } catch (e) {
            console.log("Aviso: " + e.message); // Probablemente la columna ya existe
        }

        // 2. Alter diplomados
        try {
            await db.query("ALTER TABLE diplomados ADD COLUMN horas INT DEFAULT 120");
            console.log("Columna 'horas' agregada a diplomados.");
        } catch (e) {
            console.log("Aviso: " + e.message);
        }

        console.log("Migración finalizada con éxito.");
        process.exit(0);
    } catch (error) {
        console.error("Error crítico en la migración:", error);
        process.exit(1);
    }
}

migrate();
