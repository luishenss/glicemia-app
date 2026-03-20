const express = require('express');
const router = express.Router();
const { getDb } = require('../database');

const isPg = !!process.env.DATABASE_URL;

// Helper para placeholders: SQLite usa ?, PostgreSQL usa $1, $2...
function ph(index) {
  return isPg ? `$${index}` : '?';
}

// Listar medições com filtros opcionais
router.get('/', async (req, res) => {
  const db = await getDb();
  const { data_inicio, data_fim, momento } = req.query;

  let sql = 'SELECT * FROM medicoes WHERE 1=1';
  const params = [];
  let i = 1;

  if (data_inicio) {
    sql += ` AND data_hora >= ${ph(i++)}`;
    params.push(data_inicio);
  }
  if (data_fim) {
    sql += ` AND data_hora <= ${ph(i++)}`;
    params.push(data_fim + 'T23:59:59');
  }
  if (momento) {
    sql += ` AND momento = ${ph(i++)}`;
    params.push(momento);
  }

  sql += ' ORDER BY data_hora DESC';

  const medicoes = await db.all(sql, params);
  res.json(medicoes);
});

// Estatísticas por período
router.get('/estatisticas', async (req, res) => {
  const db = await getDb();
  const { data_inicio, data_fim } = req.query;

  let sql = 'SELECT valor FROM medicoes WHERE 1=1';
  const params = [];
  let i = 1;

  if (data_inicio) {
    sql += ` AND data_hora >= ${ph(i++)}`;
    params.push(data_inicio);
  }
  if (data_fim) {
    sql += ` AND data_hora <= ${ph(i++)}`;
    params.push(data_fim + 'T23:59:59');
  }

  const rows = await db.all(sql, params);
  const valores = rows.map((r) => r.valor);

  if (valores.length === 0) {
    return res.json({
      total: 0, media: 0, minimo: 0, maximo: 0,
      tempo_no_alvo: 0, tempo_abaixo: 0, tempo_acima: 0, desvio_padrao: 0,
    });
  }

  const total = valores.length;
  const media = valores.reduce((a, b) => a + b, 0) / total;
  const minimo = Math.min(...valores);
  const maximo = Math.max(...valores);
  const no_alvo = valores.filter((v) => v >= 70 && v <= 180).length;
  const abaixo = valores.filter((v) => v < 70).length;
  const acima = valores.filter((v) => v > 180).length;
  const variancia = valores.reduce((acc, v) => acc + (v - media) ** 2, 0) / total;
  const desvio_padrao = Math.sqrt(variancia);

  res.json({
    total,
    media: Math.round(media),
    minimo,
    maximo,
    tempo_no_alvo: Math.round((no_alvo / total) * 100),
    tempo_abaixo: Math.round((abaixo / total) * 100),
    tempo_acima: Math.round((acima / total) * 100),
    desvio_padrao: Math.round(desvio_padrao),
  });
});

// Criar medição
router.post('/', async (req, res) => {
  const db = await getDb();
  const { valor, momento, data_hora } = req.body;

  if (!valor || !momento || !data_hora) {
    return res.status(400).json({ erro: 'Campos obrigatórios: valor, momento, data_hora' });
  }

  if (valor < 10 || valor > 600) {
    return res.status(400).json({ erro: 'Valor de glicemia deve estar entre 10 e 600 mg/dL' });
  }

  const momentos_validos = ['jejum', 'pre-refeicao', 'pos-refeicao', 'madrugada', 'outro'];
  if (!momentos_validos.includes(momento)) {
    return res.status(400).json({ erro: 'Momento inválido' });
  }

  if (isPg) {
    const result = await db.get(
      'INSERT INTO medicoes (valor, momento, data_hora) VALUES ($1, $2, $3) RETURNING *',
      [valor, momento, data_hora]
    );
    return res.status(201).json(result);
  } else {
    await db.run('INSERT INTO medicoes (valor, momento, data_hora) VALUES (?, ?, ?)', [valor, momento, data_hora]);
    const medicao = await db.get('SELECT * FROM medicoes WHERE id = last_insert_rowid()');
    return res.status(201).json(medicao);
  }
});

// Excluir medição
router.delete('/:id', async (req, res) => {
  const db = await getDb();
  const id = Number(req.params.id);

  const existing = await db.get(`SELECT id FROM medicoes WHERE id = ${ph(1)}`, [id]);

  if (!existing) {
    return res.status(404).json({ erro: 'Medição não encontrada' });
  }

  await db.run(`DELETE FROM medicoes WHERE id = ${ph(1)}`, [id]);
  res.json({ mensagem: 'Medição excluída' });
});

module.exports = router;
