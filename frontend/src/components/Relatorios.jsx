import { useState } from 'react';
import { listarMedicoes, obterEstatisticas } from '../services/api';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';

const LABEL_MOMENTO = {
  'jejum': 'Jejum',
  'pre-refeicao': 'Pré-refeição',
  'pos-refeicao': 'Pós-refeição',
  'madrugada': 'Madrugada',
  'outro': 'Outro',
};

export default function Relatorios() {
  const hoje = new Date().toISOString().slice(0, 10);
  const trintaDiasAtras = new Date(Date.now() - 30 * 86400000).toISOString().slice(0, 10);

  const [dataInicio, setDataInicio] = useState(trintaDiasAtras);
  const [dataFim, setDataFim] = useState(hoje);
  const [gerando, setGerando] = useState(false);

  async function gerarPDF() {
    setGerando(true);
    try {
      const filtros = { data_inicio: dataInicio, data_fim: dataFim };
      const [medicoes, stats] = await Promise.all([
        listarMedicoes(filtros),
        obterEstatisticas(filtros),
      ]);

      const doc = new jsPDF();

      doc.setFontSize(18);
      doc.text('Relatório de Glicemia', 14, 22);

      doc.setFontSize(11);
      doc.text(`Período: ${formatarData(dataInicio)} a ${formatarData(dataFim)}`, 14, 32);
      doc.text(`Total de medições: ${stats.total}`, 14, 40);

      doc.setFontSize(14);
      doc.text('Resumo Estatístico', 14, 54);

      autoTable(doc, {
        startY: 58,
        head: [['Métrica', 'Valor']],
        body: [
          ['Média', `${stats.media} mg/dL`],
          ['Mínimo', `${stats.minimo} mg/dL`],
          ['Máximo', `${stats.maximo} mg/dL`],
          ['Desvio Padrão', `${stats.desvio_padrao} mg/dL`],
          ['Tempo no Alvo (70-180)', `${stats.tempo_no_alvo}%`],
          ['Tempo Abaixo (<70)', `${stats.tempo_abaixo}%`],
          ['Tempo Acima (>180)', `${stats.tempo_acima}%`],
        ],
        theme: 'grid',
        headStyles: { fillColor: [99, 102, 241] },
      });

      doc.setFontSize(14);
      doc.text('Medições', 14, doc.lastAutoTable.finalY + 14);

      const dados = medicoes
        .sort((a, b) => a.data_hora.localeCompare(b.data_hora))
        .map((m) => [
          new Date(m.data_hora).toLocaleString('pt-BR'),
          `${m.valor} mg/dL`,
          LABEL_MOMENTO[m.momento] || m.momento,
        ]);

      autoTable(doc, {
        startY: doc.lastAutoTable.finalY + 18,
        head: [['Data/Hora', 'Glicemia', 'Momento']],
        body: dados,
        theme: 'striped',
        headStyles: { fillColor: [99, 102, 241] },
        didParseCell: (data) => {
          if (data.section === 'body' && data.column.index === 1) {
            const val = parseInt(data.cell.raw);
            if (val < 70) data.cell.styles.textColor = [239, 68, 68];
            else if (val > 180) data.cell.styles.textColor = [245, 158, 11];
            else data.cell.styles.textColor = [34, 197, 94];
          }
        },
      });

      doc.save(`glicemia_${dataInicio}_${dataFim}.pdf`);
    } finally {
      setGerando(false);
    }
  }

  async function gerarExcel() {
    setGerando(true);
    try {
      const filtros = { data_inicio: dataInicio, data_fim: dataFim };
      const [medicoes, stats] = await Promise.all([
        listarMedicoes(filtros),
        obterEstatisticas(filtros),
      ]);

      const wb = XLSX.utils.book_new();

      // Aba de medições
      const dadosMedicoes = medicoes
        .sort((a, b) => a.data_hora.localeCompare(b.data_hora))
        .map((m) => ({
          'Data/Hora': new Date(m.data_hora).toLocaleString('pt-BR'),
          'Glicemia (mg/dL)': m.valor,
          'Momento': LABEL_MOMENTO[m.momento] || m.momento,
        }));

      const wsMedicoes = XLSX.utils.json_to_sheet(dadosMedicoes);
      XLSX.utils.book_append_sheet(wb, wsMedicoes, 'Medições');

      // Aba de resumo
      const resumo = [
        { 'Métrica': 'Período', 'Valor': `${formatarData(dataInicio)} a ${formatarData(dataFim)}` },
        { 'Métrica': 'Total de Medições', 'Valor': stats.total },
        { 'Métrica': 'Média (mg/dL)', 'Valor': stats.media },
        { 'Métrica': 'Mínimo (mg/dL)', 'Valor': stats.minimo },
        { 'Métrica': 'Máximo (mg/dL)', 'Valor': stats.maximo },
        { 'Métrica': 'Desvio Padrão', 'Valor': stats.desvio_padrao },
        { 'Métrica': 'Tempo no Alvo (70-180)', 'Valor': `${stats.tempo_no_alvo}%` },
        { 'Métrica': 'Tempo Abaixo (<70)', 'Valor': `${stats.tempo_abaixo}%` },
        { 'Métrica': 'Tempo Acima (>180)', 'Valor': `${stats.tempo_acima}%` },
      ];

      const wsResumo = XLSX.utils.json_to_sheet(resumo);
      XLSX.utils.book_append_sheet(wb, wsResumo, 'Resumo');

      XLSX.writeFile(wb, `glicemia_${dataInicio}_${dataFim}.xlsx`);
    } finally {
      setGerando(false);
    }
  }

  function formatarData(iso) {
    return iso.split('-').reverse().join('/');
  }

  return (
    <div className="pagina">
      <h2>Relatórios</h2>
      <p>Exporte os dados de glicemia para levar ao médico.</p>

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

      <div className="botoes-relatorio">
        <button className="btn-primario" onClick={gerarPDF} disabled={gerando}>
          {gerando ? 'Gerando...' : 'Exportar PDF'}
        </button>
        <button className="btn-secundario" onClick={gerarExcel} disabled={gerando}>
          {gerando ? 'Gerando...' : 'Exportar Excel'}
        </button>
      </div>
    </div>
  );
}
