const UV = require('../models/uv');

const uvController = {};

// Método POST: Guardar datos del sensor UV
uvController.addData = async (req, res) => {
    try {
        const { value } = req.body;
        
        // Validación
        if (value === undefined || value === null) {
            return res.status(400).json({ 
                error: "Se requiere el campo 'value'" 
            });
        }

        const newData = new UV({ value });
        await newData.save();
        
        console.log("✅ Datos UV guardados:", newData);
        res.status(200).json({ 
            status: 'Datos UV guardados', 
            data: newData 
        });
    } catch (err) {
        console.error("❌ Error al guardar datos UV:", err);
        res.status(500).json({ 
            error: "Error interno del servidor",
            details: err.message 
        });
    }
};

// Método GET: Obtener todos los datos UV
uvController.getData = async (req, res) => {
    try {
        console.log('📡 Consultando datos UV...');
        const data = await UV.find().sort({ timestamp: -1 }).limit(100);
        console.log(`📊 Enviando ${data.length} registros UV`);
        res.status(200).json(data);
    } catch (err) {
        console.error('❌ Error al consultar datos UV:', err);
        res.status(500).json({ 
            error: "Error al obtener datos",
            details: err.message 
        });
    }
};

module.exports = uvController;