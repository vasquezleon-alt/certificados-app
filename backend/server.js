const express = require('express');
const cors = require('cors');
require('dotenv').config();
const apiRoutes = require('./routes/api');

const app = express();
const PORT = process.env.PORT || 3001;

// Middlewares
app.use(cors());
app.use(express.json());

// Main Rutas
app.use('/api', apiRoutes);

// Iniciar
app.listen(PORT, () => {
    console.log(`Servidor de Certificados corriendo en http://localhost:${PORT}`);
});
