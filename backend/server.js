const express = require('express');
const cors = require('cors');
const path = require('path');
const medicoesRoutes = require('./routes/medicoes');

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

// Servir frontend em produção
app.use(express.static(path.join(__dirname, '../frontend/dist')));

// Rotas da API
app.use('/api/medicoes', medicoesRoutes);

// Fallback para SPA
app.get('*', (req, res) => {
  if (!req.path.startsWith('/api')) {
    res.sendFile(path.join(__dirname, '../frontend/dist/index.html'));
  }
});

app.listen(PORT, () => {
  console.log(`Servidor rodando em http://localhost:${PORT}`);
});
