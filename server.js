require('dotenv').config();
const path = require('path');
const express = require('express');
const cors = require('cors');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.static(path.join(__dirname, 'public')));

app.get('/health', (_, res) => res.json({ ok: true, app: 'Generador Banner Lista 3 V5' }));

app.listen(PORT, () => {
  console.log(`Generador Banner Lista 3 V5 activo en http://localhost:${PORT}`);
});
