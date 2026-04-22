-- Instrucciones para montar la base de datos en XAMPP:
-- 1. Abre XAMPP Control Panel y asegúrate de que Apache y MySQL estén en "Start" (estén en verde).
-- 2. Haz clic en el botón "Admin" al lado de MySQL, esto abrirá phpMyAdmin en tu navegador.
-- 3. Ve a la pestaña "SQL" en phpMyAdmin.
-- 4. Copia todo este código y pégalo en el cuadro de texto.
-- 5. Haz clic en "Continuar" abajo a la derecha.

-- Crear la base de datos
CREATE DATABASE IF NOT EXISTS certificados_db;
USE certificados_db;

-- Crear tabla de estudiantes (opcional, pero útil)
CREATE TABLE IF NOT EXISTS estudiantes (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nombre_completo VARCHAR(255) NOT NULL,
    creado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Crear tabla de diplomados
CREATE TABLE IF NOT EXISTS diplomados (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nombre_diplomado VARCHAR(255) NOT NULL,
    descripcion TEXT,
    creado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Crear tabla de certificados emitidos
CREATE TABLE IF NOT EXISTS certificados (
    id INT AUTO_INCREMENT PRIMARY KEY,
    estudiante_id INT,
    diplomado_id INT,
    fecha_emision DATE NOT NULL,
    codigo_verificacion VARCHAR(50) UNIQUE NOT NULL,
    creado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (estudiante_id) REFERENCES estudiantes(id) ON DELETE CASCADE,
    FOREIGN KEY (diplomado_id) REFERENCES diplomados(id) ON DELETE CASCADE
);

-- Insertar datos de ejemplo
INSERT INTO estudiantes (nombre_completo) VALUES ('Vanesa Gonzalez'), ('Juan Perez');
INSERT INTO diplomados (nombre_diplomado) VALUES ('Diplomado en Desarrollo Web'), ('Diplomado en Marketing Digital');
