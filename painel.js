'use strict';

const rows = window.INCIDENTES;
const find = (id) => document.getElementById(id);
const percent = new Intl.NumberFormat('pt-BR', {
  style: 'percent', minimumFractionDigits: 1, maximumFractionDigits: 1,
});
const months = [...new Set(rows.map(row => row.mes_referencia))].sort();
const modules = [...new Set(rows.map(row => row.modulo))].sort((a,b) => a.localeCompare(b, 'pt-BR'));
const priorities = [...new Set(rows.map(row => row.prioridade))].sort();
const monthFormatter = new Intl.DateTimeFormat('pt-BR', {month: 'short', year: '2-digit', timeZone: 'UTC'});
const monthLabel = (month) => monthFormatter.format(new Date(month + '-02T00:00:00Z')).replace('.', '');
const [monthSelect, moduleSelect, prioritySelect] = ['month','module','priority'].map(find);
const lateOnly = find('late-only');
const pageSize = 10;
let page = 0;

function setOptions(element, options, label = value => value) {
  for (const value of options) element.add(new Option(label(value), value));
}
setOptions(monthSelect, months, monthLabel);
setOptions(moduleSelect, modules);
setOptions(prioritySelect, priorities);

function duration(minutes) {
  const value = Math.round(minutes);
  const hours = Math.floor(value / 60);
  const remainder = value % 60;
  return hours ? `${hours} h ${String(remainder).padStart(2, '0')} min` : `${remainder} min`;
}

function average(values) {
  return values.length ? values.reduce((sum, v) => sum + v, 0) / values.length : null;
}

function summarize(data) {
  const times = data.map(row => row.tempo_restauracao_min).sort((a,b) => a - b);
  const mid = Math.floor(times.length / 2);
  return {
    total: data.length,
    delays: data.filter(row => row.status_sla === 'Atrasado').length,
    reopened: data.filter(row => row.reaberto_7d).length,
    mean: average(times),
    median: times.length ? (times[mid] + times[Math.floor((times.length - 1) / 2)]) / 2 : null,
  };
}

function showMetric(key, value, note) {
  find(key).textContent = value;
  find(key + '-note').textContent = note;
}

function drawChart(target, series) {
  const el = find(target);
  el.replaceChildren();
  if (!series.length) {
    el.textContent = 'Sem incidentes para este recorte.';
    return;
  }
  for (const [label, length, quantity] of series) {
    const row = document.createElement('div');
    row.className = 'chart-row';
    const category = document.createElement('span');
    category.textContent = label;
    const track = document.createElement('span');
    track.className = 'track';
    track.setAttribute('aria-hidden', 'true');
    const bar = document.createElement('span');
    bar.style.width = `${length}%`;
    track.append(bar);
    const result = document.createElement('span');
    result.className = 'quantity';
    result.textContent = quantity;
    row.append(category, track, result);
    el.append(row);
  }
}

function renderTable(data) {
  const shown = lateOnly.checked ? data.filter(row => row.status_sla === 'Atrasado') : data;
  const offset = page * pageSize;
  const slice = shown.slice(offset, offset + pageSize);
  const table = find('detail-rows');
  table.replaceChildren();
  for (const row of slice) {
    const tr = document.createElement('tr');
    const id = document.createElement('th');
    id.scope = 'row';
    id.textContent = row.id;
    tr.append(id);
    const values = [
      monthLabel(row.mes_referencia), row.modulo, row.categoria, row.prioridade, row.nivel,
      duration(row.prazo_sla_min), duration(row.tempo_restauracao_min), row.status_sla,
      row.reaberto_7d ? 'Sim' : 'Não',
    ];
    for (const [index, value] of values.entries()) {
      const td = document.createElement('td');
      td.textContent = value;
      if (index === 7) td.className = 'sla-status ' + (value === 'Atrasado' ? 'late' : 'ok');
      tr.append(td);
    }
    table.append(tr);
  }
  if (!slice.length) {
    const tr = table.insertRow();
    const empty = tr.insertCell();
    empty.colSpan = 10;
    empty.textContent = 'Nenhum ticket neste recorte.';
  }
  find('row-count').textContent = shown.length ? `${offset + 1}–${offset + slice.length} de ${shown.length} tickets` : '0 tickets';
  find('prev').disabled = page === 0;
  find('next').disabled = offset + pageSize >= shown.length;
}

function render() {
  const data = rows.filter(row =>
    (!monthSelect.value || row.mes_referencia === monthSelect.value) &&
    (!moduleSelect.value || row.modulo === moduleSelect.value) &&
    (!prioritySelect.value || row.prioridade === prioritySelect.value));
  const {total, delays, reopened, mean, median} = summarize(data);
  showMetric('total', total, 'Tickets com SLA aplicável');
  showMetric('sla', total ? percent.format((total - delays) / total) : '—',
    total ? `${total - delays} de ${total} no prazo` : 'Sem base no recorte');
  showMetric('restore', mean === null ? '—' : duration(mean),
    median === null ? 'Sem base no recorte' : 'Mediana de ' + duration(median));
  showMetric('reopen', total ? percent.format(reopened / total) : '—',
    total ? `${reopened} de ${total} reabertos` : 'Sem base no recorte');

  const monthly = months.map(month => [month, summarize(data.filter(row => row.mes_referencia === month))]);
  drawChart('monthly', monthly.filter(([, m]) => m.total).map(([month, m]) => {
    const share = (m.total - m.delays) / m.total;
    return [monthLabel(month), share * 100, percent.format(share)];
  }));
  const byModule = modules.map(module => [module, summarize(data.filter(row => row.modulo === module))])
    .filter(([, m]) => m.total)
    .sort((a,b) => b[1].delays - a[1].delays);
  const maxDelays = Math.max(1, ...byModule.map(([, m]) => m.delays));
  drawChart('late', byModule.map(([module, m]) =>
    [module, m.delays / maxDelays * 100, `${m.delays} · ${percent.format(m.delays / m.total)}`]));
  const leading = byModule[0];
  let insight = 'Amplie os filtros para buscar incidentes com SLA aplicável.';
  if (total && !delays) insight = 'Todos os incidentes deste recorte foram resolvidos no prazo.';
  if (delays) {
    const [module, count] = leading;
    const tied = byModule.filter(([, m]) => m.delays === count.delays).map(([label]) => label);
    const detail = tied.length > 1
      ? `${tied.join(', ')} lideraram em empate, com ${count.delays} de ${delays} atrasos em cada módulo.`
      : `O módulo ${module} respondeu por ${count.delays} de ${delays} atrasos neste recorte.`;
    insight = detail + ' Revise a triagem e a passagem para N2/N3 para entender onde o tempo se acumulou.';
  }
  find('insight-text').textContent = insight;
  renderTable(data);
}

for (const input of [monthSelect, moduleSelect, prioritySelect, lateOnly]) {
  input.addEventListener('change', () => {
    page = 0;
    render();
  });
}
find('reset').addEventListener('click', () => {
  for (const select of [monthSelect, moduleSelect, prioritySelect]) select.value = '';
  lateOnly.checked = false;
  page = 0;
  render();
});
find('prev').addEventListener('click', () => { page -= 1; render(); });
find('next').addEventListener('click', () => { page += 1; render(); });
render();
