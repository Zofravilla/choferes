const express = require('express');
const cors = require('cors');
const supabase = require('./db.js');

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

// Get all drivers (for the main database grid)
app.get('/api/choferes', async (req, res) => {
    const { data, error } = await supabase
        .from('choferes')
        .select('*');

    if (error) {
        return res.status(500).json({ error: error.message });
    }
    res.json(data);
});

// Get a single driver by DNI (for the ABM form)
app.get('/api/choferes/:dni', async (req, res) => {
    const dni = req.params.dni;
    const { data, error } = await supabase
        .from('choferes')
        .select('*')
        .eq('DNI', dni)
        .single();

    if (error && error.code !== 'PGRST116') { // PGRST116 is code for "no rows returned"
        return res.status(500).json({ error: error.message });
    }

    if (data) {
        res.json({ exists: true, data: data });
    } else {
        res.json({ exists: false });
    }
});

// Create or update a driver (Guardar)
app.post('/api/choferes', async (req, res) => {
    const data = req.body;
    
    // We expect DNI to be passed and it's mandatory
    if (!data.DNI) {
        return res.status(400).json({ error: "DNI is required" });
    }

    const { error } = await supabase
        .from('choferes')
        .upsert({
            DNI: data.DNI,
            NOMBRE: data.NOMBRE || null,
            PAT_TRACTOR: data.PAT_TRACTOR || null,
            PAT_SEMI: data.PAT_SEMI || null,
            TECNICA_CAMION: data.TECNICA_CAMION || null,
            TECNICA_BATEA: data.TECNICA_BATEA || null,
            SEG_TRACTOR: data.SEG_TRACTOR || null,
            SEG_BATEA: data.SEG_BATEA || null,
            SEG_VIDA: data.SEG_VIDA || null,
            ART: data.ART || null,
            FORM_931: data.FORM_931 || null,
            LIC_COND: data.LIC_COND || null,
            TELEFONO: data.TELEFONO || null,
            CN_REP: data.CN_REP || null,
            CARGA_SODA: data.CARGA_SODA || false,
            VENC_RNPQ: data.VENC_RNPQ || null
        });

    if (error) {
        res.status(500).json({ error: error.message });
    } else {
        res.json({ success: true });
    }
});

// Delete a driver
app.delete('/api/choferes/:dni', async (req, res) => {
    const dni = req.params.dni;
    const { error } = await supabase
        .from('choferes')
        .delete()
        .eq('DNI', dni);

    if (error) {
        res.status(500).json({ error: error.message });
    } else {
        res.json({ success: true });
    }
});

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});

