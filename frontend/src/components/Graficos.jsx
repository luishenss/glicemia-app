import { useState, useEffect } from 'react';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, ReferenceLine, PieChart, Pie, Cell,
  BarChart, Bar, Legend,
} from 'recharts';
import { listarMedicoes, obterEstatisticas } from '../services/api';

const CORES_PIE = ['#ef4444', '#22c55e', '#f59e0b'];

export default function Graficos() {
  const hoje = new Date().toISOString().slice(0, 10);
  const seteDiasAtras = new Date(Date.now() - 7 * 86400000).toISOString().slice(0, 10);

  const [dataInicio, setDataInicio] = useState(seteDiasAtras);
  const [dataFim, setDataFim] = useState(hoje);
  const [medicoes, setMedicoes] = useState([]);
  const [stats, setStats] = useState(null);
  const [mediaDiaria, setMediaDiaria] = useState([]);

  useEffect(() => {
    carregar();
  }, [dataInicio, dataFim]);

  async function carregar() {
    const filtros = { data_inicio: dataInicio, data_fim: dataFim };
    const [dados, estatisticas] = await Promise.all([
      listarMedicoes(filtros),
      obterEstatisticas(filtros),
    ]);

    setMedicoes(
      dados
        .sort((a, b) => a.data_hora.localeCompare(b.data_hora))
        .map((m) => ({
          ...m,
          hora: new Date(m.data_hora).toLocaleString('pt-BR', {
            day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit',
          }),
        }))
    );

    setStats(estatisticas);

    // Calcular média diária
    const porDia = {};
    dados.forEach((m) => {
      const dia = m.data_hora.slice(0, 10);
      if (!porDia[dia]) porDia[dia] = [];
      porDia[dia].push(m.valor);
    });

    const medias = Object.entries(porDia)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([dia, valores]) => ({
        dia: new Date(dia + 'T12:00:00').toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }),
        media: Math.round(valores.reduce((a, b) => a + b, 0) / valores.length),
        min: Math.min(...valores),
        max: Math.max(...valores),
      }));

    setMediaDiaria(medias);
  }

  const dadosPie = stats
    ? [
        { name: 'Abaixo (<70)', value: stats.tempo_abaixo },
        { name: 'No alvo (70-180)', value: stats.tempo_no_alvo },
        { name: 'Acima (>180)', value: stats.tempo_acima },
      ].filter((d) => d.value > 0)
    : [];

  return (
    <div className="pagina">
      <h2>Gráficos</h2>
      <div className="filtros">
        <div className="campo">
          <label>De</label>
          <input type="date" value={dataInicio} onChange={(e) => setDataInicio(e.target.value)} />
        </div>
        <div className="campo">
          <label>Até</label>
          <input type="date" value={dataFim} onChange={(e) => setDataFim(e.target.value)} />
        </div>
      </div>

      {stats && (
        <div className="cards-stats">
          <div className="stat-card">
            <span className="stat-valor">{stats.media}</span>
            <span className="stat-label">Média mg/dL</span>
          </div>
          <div className="stat-card">
            <span className="stat-valor">{stats.tempo_no_alvo}%</span>
            <span className="stat-label">No alvo</span>
          </div>
          <div className="stat-card">
            <span className="stat-valor">{stats.desvio_padrao}</span>
            <span className="stat-label">Desvio padrão</span>
          </div>
          <div className="stat-card">
            <span className="stat-valor">{stats.total}</span>
            <span className="stat-label">Medições</span>
          </div>
        </div>
      )}

      {medicoes.length > 0 && (
        <>
          <div className="grafico-container">
            <h3>Glicemia ao longo do tempo</h3>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={medicoes}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="hora" fontSize={12} angle={-45} textAnchor="end" height={80} />
                <YAxis domain={[40, 350]} />
                <Tooltip />
                <ReferenceLine y={70} stroke="#ef4444" strokeDasharray="5 5" label="70" />
                <ReferenceLine y={180} stroke="#f59e0b" strokeDasharray="5 5" label="180" />
                <Line type="monotone" dataKey="valor" stroke="#6366f1" strokeWidth={2} dot={{ r: 4 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>

          <div className="grafico-container">
            <h3>Média diária</h3>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={mediaDiaria}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="dia" />
                <YAxis domain={[40, 350]} />
                <Tooltip />
                <Legend />
                <ReferenceLine y={70} stroke="#ef4444" strokeDasharray="5 5" />
                <ReferenceLine y={180} stroke="#f59e0b" strokeDasharray="5 5" />
                <Bar dataKey="media" fill="#6366f1" name="Média" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          {dadosPie.length > 0 && (
            <div className="grafico-container">
              <h3>Tempo no alvo</h3>
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={dadosPie}
                    cx="50%"
                    cy="50%"
                    outerRadius={100}
                    dataKey="value"
                    label={({ name, value }) => `${name}: ${value}%`}
                  >
                    {dadosPie.map((_, i) => (
                      <Cell key={i} fill={CORES_PIE[i]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </>
      )}

      {medicoes.length === 0 && <p className="vazio">Nenhuma medição no período selecionado.</p>}
    </div>
  );
}
