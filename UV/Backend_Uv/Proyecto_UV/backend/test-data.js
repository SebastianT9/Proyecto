// Script para insertar datos de prueba
const insertTestData = async () => {
    try {
        // Insertar algunos datos de prueba
        const testData = [
            { value: 3.5 },
            { value: 6.2 },
            { value: 8.1 },
            { value: 4.7 },
            { value: 9.3 }
        ];

        for (const data of testData) {
            const uvData = new UVData(data);
            await uvData.save();
            console.log(`✅ Dato insertado: ${data.value}`);
        }
        
        console.log('🎉 Datos de prueba insertados correctamente');
    } catch (err) {
        console.error('❌ Error al insertar datos de prueba:', err);
    }
};

// Agregar esta ruta para insertar datos de prueba
app.get('/api/test-data', async (req, res) => {
    await insertTestData();
    res.json({ message: 'Datos de prueba insertados' });
});
