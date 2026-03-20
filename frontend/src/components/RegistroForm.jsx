import { useState, useEffect } from 'react';
import { criarMedicao, listarMedicoes, excluirMedicao } from '../services/api';

const MOMENTOS = [
  { valor: 'jejum', label: 'Jejum' },
  { valor: 'pre-refeicao', label: 'Pré-refeição' },
  { valor: 'pos-refeicao', label: 'Pós-refeição' },
  { valor: 'madrugada', label: 'Madrugada' },
  { valor: 'outro', label: 'Outro' },
];

function formatarDataHora(iso) {
  const d = new Date(iso);
  return d.toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
}

function corGlicemia(valor) {
  if (valor < 70) return 'valor-baixo';
  if (valor <= 180) return 'valor-alvo';
  return 'valor-alto';
}

function labelMomento(valor) {
  return MOMENTOS.find((m) => m.valor === valor)?.label || valor;
}

export default function RegistroForm() {
  const [valor, setValor] = useState('');
  const [momento, setMomento] = useState('pre-refeicao');
  const [dataHora, setDataHora] = useState('');
  const [mensagem, setMensagem] = useState('');
  const [erro, setErro] = useState('');
  const [recentes, setRecentes] = useState([]);

  useEffect(() => {
    setDataHora(agora());
    carregarRecentes();
  }, []);

  function agora() {
    const d = new Date();
    d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
    return d.toISOString().slice(0, 16);
  }

  async function carregarRecentes() {
    const hoje = new Date().toISOString().slice(0, 10);
    const dados = await listarMedicoes({ data_inicio: hoje, data_fim: hoje });
    setRecentes(dados);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setErro('');
    setMensagem('');

    try {
      await criarMedicao({ valor: Number(valor), momento, data_hora: dataHora });
      setMensagem('Registrado!');
      setValor('');
      setDataHora(agora());
      carregarRecentes();
      setTimeout(() => setMensagem(''), 2000);
    } catch (err) {
      setErro(err.message);
    }
  }

  async function handleExcluir(id) {
    if (!confirm('Excluir esta medição?')) return;
    await excluirMedicao(id);
    carregarRecentes();
  }

  return (
    <div className="pagina">
      <h2>Nova Medição</h2>
      <form onSubmit={handleSubmit} className="form-registro">
        <div className="campo">
          <label htmlFor="valor">Glicemia (mg/dL)</label>
          <input
            id="valor"
            type="number"
            min="10"
            max="600"
            value={valor}
            onChange={(e) => setValor(e.target.value)}
            placeholder="120"
            required
            autoFocus
          />
        </div>
        <div className="campo">
          <label htmlFor="momento">Momento</label>
          <select id="momento" value={momento} onChange={(e) => setMomento(e.target.value)}>
            {MOMENTOS.map((m) => (
              <option key={m.valor} value={m.valor}>{m.label}</option>
            ))}
          </select>
        </div>
        <div className="campo">
          <label htmlFor="dataHora">Data e Hora</label>
          <input
            id="dataHora"
            type="datetime-local"
            value={dataHora}
            onChange={(e) => setDataHora(e.target.value)}
            required
          />
        </div>
        <button type="submit" className="btn-primario">Registrar</button>
        {mensagem && <p className="msg-sucesso">{mensagem}</p>}
        {erro && <p className="msg-erro">{erro}</p>}
      </form>

      {recentes.length > 0 && (
        <div className="recentes">
          <h3>Hoje</h3>
          <div className="lista-medicoes">
            {recentes.map((m) => (
              <div key={m.id} className={`medicao-card ${corGlicemia(m.valor)}`}>
                <span className="medicao-valor">{m.valor}</span>
                <span className="medicao-unidade">mg/dL</span>
                <span className="medicao-momento">{labelMomento(m.momento)}</span>
                <span className="medicao-hora">{formatarDataHora(m.data_hora)}</span>
                <button className="btn-excluir" onClick={() => handleExcluir(m.id)} title="Excluir">×</button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
