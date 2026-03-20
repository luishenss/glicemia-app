const API_BASE = '/api/medicoes';

export async function listarMedicoes(filtros = {}) {
  const params = new URLSearchParams();
  if (filtros.data_inicio) params.set('data_inicio', filtros.data_inicio);
  if (filtros.data_fim) params.set('data_fim', filtros.data_fim);
  if (filtros.momento) params.set('momento', filtros.momento);

  const res = await fetch(`${API_BASE}?${params}`);
  return res.json();
}

export async function obterEstatisticas(filtros = {}) {
  const params = new URLSearchParams();
  if (filtros.data_inicio) params.set('data_inicio', filtros.data_inicio);
  if (filtros.data_fim) params.set('data_fim', filtros.data_fim);

  const res = await fetch(`${API_BASE}/estatisticas?${params}`);
  return res.json();
}

export async function criarMedicao(dados) {
  const res = await fetch(API_BASE, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(dados),
  });
  if (!res.ok) {
    const erro = await res.json();
    throw new Error(erro.erro);
  }
  return res.json();
}

export async function excluirMedicao(id) {
  const res = await fetch(`${API_BASE}/${id}`, { method: 'DELETE' });
  if (!res.ok) {
    const erro = await res.json();
    throw new Error(erro.erro);
  }
  return res.json();
}
