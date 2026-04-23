const express = require('express');
const cors = require('cors');
require('dotenv').config();
const apiRoutes = require('./routes/api');

const app = express();
const PORT = process.env.PORT || 3002;

// Middlewares
app.use(cors());
app.use(express.json());

app.get('/test', (req, res) => res.json({ message: 'SERVIDOR 3002 OK' }));

// Main Rutas
app.use('/api', apiRoutes);

// Iniciar
app.listen(PORT, () => {
    console.log(`Servidor de Certificados corriendo en http://localhost:${PORT}`);
});
