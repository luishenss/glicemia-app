import { useState, useEffect } from 'react';
import { listarMedicoes, excluirMedicao } from '../services/api';

const MOMENTOS = [
  { valor: '', label: 'Todos' },
  { valor: 'jejum', label: 'Jejum' },
  { valor: 'pre-refeicao', label: 'Pré-refeição' },
  { valor: 'pos-refeicao', label: 'Pós-refeição' },
  { valor: 'madrugada', label: 'Madrugada' },
  { valor: 'outro', label: 'Outro' },
];

function labelMomento(valor) {
  return MOMENTOS.find((m) => m.valor === valor)?.label || valor;
}

function corGlicemia(valor) {
  if (valor < 70) return 'valor-baixo';
  if (valor <= 180) return 'valor-alvo';
  return 'valor-alto';
}

export default function Historico() {
  const hoje = new Date().toISOString().slice(0, 10);
  const seteDiasAtras = new Date(Date.now() - 7 * 86400000).toISOString().slice(0, 10);

  const [dataInicio, setDataInicio] = useState(seteDiasAtras);
  const [dataFim, setDataFim] = useState(hoje);
  const [momento, setMomento] = useState('');
  const [medicoes, setMedicoes] = useState([]);

  useEffect(() => {
    carregar();
  }, [dataInicio, dataFim, momento]);

  async function carregar() {
    const filtros = { data_inicio: dataInicio, data_fim: dataFim };
    if (momento) filtros.momento = momento;
    const dados = await listarMedicoes(filtros);
    setMedicoes(dados);
  }

  async function handleExcluir(id) {
    if (!confirm('Excluir esta medição?')) return;
    await excluirMedicao(id);
    carregar();
  }

  return (
    <div className="pagina">
      <h2>Histórico</h2>
      <div className="filtros">
        <div className="campo">
          <label>De</label>
          <input type="date" value={dataInicio} onChange={(e) => setDataInicio(e.target.value)} />
        </div>
        <div className="campo">
          <label>Até</label>
          <input type="date" value={dataFim} onChange={(e) => setDataFim(e.target.value)} />
        </div>
        <div className="campo">
          <label>Momento</label>
          <select value={momento} onChange={(e) => setMomento(e.target.value)}>
            {MOMENTOS.map((m) => (
              <option key={m.valor} value={m.valor}>{m.label}</option>
            ))}
          </select>
        </div>
      </div>

      {medicoes.length === 0 ? (
        <p className="vazio">Nenhuma medição encontrada no período.</p>
      ) : (
        <table className="tabela">
          <thead>
            <tr>
              <th>Data/Hora</th>
              <th>Glicemia</th>
              <th>Momento</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {medicoes.map((m) => (
              <tr key={m.id}>
                <td>{new Date(m.data_hora).toLocaleString('pt-BR')}</td>
                <td className={corGlicemia(m.valor)}><strong>{m.valor}</strong> mg/dL</td>
                <td>{labelMomento(m.momento)}</td>
                <td>
                  <button className="btn-excluir" onClick={() => handleExcluir(m.id)} title="Excluir">×</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <p className="total">{medicoes.length} medição(ões)</p>
    </div>
  );
}
