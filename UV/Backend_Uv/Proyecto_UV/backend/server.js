const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const morgan = require('morgan');
const uvController = require('./src/controllers/uv.controllers'); // Importar controlador

const app = express();
const PORT = 3000;

// Middlewares
app.use(cors({
    origin: [
        'http://localhost:4200', 
        'http://127.0.0.1:4200', 
        'http://192.168.1.45:4200'
    ],
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    credentials: true
}));
app.use(express.json());
app.use(morgan('tiny'));

// Conexión a MongoDB Atlas
mongoose.connect('mongodb+srv://sebastian:1234@proyecto.rr9liz6.mongodb.net/uv_database?retryWrites=true&w=majority&appName=Proyecto')
.then(() => {
    console.log('✅ Conectado a MongoDB Atlas');
    console.log('📊 Base de datos:', mongoose.connection.db.databaseName);
})
.catch(err => {
    console.error('❌ Error de conexión a MongoDB:', err.message);
});

// Rutas principales del API
app.get('/api', (req, res) => {
    res.json({ 
        message: '🌟 API UV funcionando correctamente',
        endpoints: {
            'GET /api/uv': 'Obtener datos UV',
            'POST /api/uv': 'Enviar datos UV'
        },
        timestamp: new Date().toISOString()
    });
});

// ✅ USAR SOLAMENTE EL CONTROLADOR - sin lógica duplicada
app.get('/api/uv', uvController.getData);
app.post('/api/uv', uvController.addData);

// ✅ NUEVA RUTA: Obtener el último dato UV
app.get('/api/uv/latest', async (req, res) => {
    try {
        console.log('📡 GET /api/uv/latest - Consultando último dato UV...');
        const latestData = await UVData.findOne().sort({ timestamp: -1 });
        
        if (!latestData) {
            return res.status(404).json({ 
                error: "No se encontraron datos UV" 
            });
        }
        
        console.log('📊 Último dato UV:', latestData.value);
        res.json(latestData);
    } catch (err) {
        console.error('❌ Error al consultar último dato UV:', err);
        res.status(500).json({ 
            error: "Error al obtener el último dato",
            details: err.message 
        });
    }
});

// ✅ NUEVA RUTA: Filtrar por fecha
app.get('/api/uv/filter', async (req, res) => {
    try {
        const { startDate, endDate } = req.query;
        console.log('📡 GET /api/uv/filter - Filtros:', { startDate, endDate });

        if (!startDate || !endDate) {
            return res.status(400).json({ 
                error: "Se requieren los parámetros startDate y endDate" 
            });
        }

        const start = new Date(startDate);
        const end = new Date(endDate);

        const filteredData = await UVData.find({
            timestamp: {
                $gte: start,
                $lte: end
            }
        }).sort({ timestamp: -1 });

        console.log(`📊 Enviando ${filteredData.length} registros filtrados`);
        res.json(filteredData);
    } catch (err) {
        console.error('❌ Error al filtrar datos UV:', err);
        res.status(500).json({ 
            error: "Error al filtrar datos",
            details: err.message 
        });
    }
});

// Ruta para insertar datos de prueba (usando el controlador)
app.get('/api/test-data', async (req, res) => {
    try {
        const UV = require('./src/models/uv'); // Importar modelo
        const testData = [
            { value: 3.5 },
            { value: 6.2 },
            { value: 8.1 },
            { value: 4.7 },
            { value: 9.3 }
        ];

        const savedData = [];
        for (const data of testData) {
            const uvData = new UV(data);
            await uvData.save();
            savedData.push(uvData);
            console.log(`✅ Dato insertado: ${data.value}`);
        }
        
        console.log('🎉 Datos de prueba insertados correctamente');
        res.json({ 
            message: 'Datos de prueba insertados correctamente',
            count: testData.length,
            data: savedData
        });
    } catch (err) {
        console.error('❌ Error al insertar datos de prueba:', err);
        res.status(500).json({ 
            error: "Error al insertar datos de prueba",
            details: err.message 
        });
    }
});

// Ruta de salud para verificar estado
app.get('/api/health', (req, res) => {
    res.json({
        status: 'OK',
        database: mongoose.connection.readyState === 1 ? 'Connected' : 'Disconnected',
        timestamp: new Date().toISOString()
    });
});

// Iniciar servidor
app.listen(PORT, () => {
    console.log(`✅ Servidor ejecutándose en http://localhost:${PORT}`);
    console.log(`📡 API disponible en http://localhost:${PORT}/api`);
    console.log(`📊 Health check: http://localhost:${PORT}/api/health`);
});