// Regras do CFO Abundância. Toda conta é feita aqui, em código. Nenhuma IA calcula.
const brl = v => (v < 0 ? '-' : '') + 'R$ ' + Math.abs(v).toFixed(2).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d))/g, '.');
const dm = d => String(d.getUTCDate()).padStart(2, '0') + '/' + String(d.getUTCMonth() + 1).padStart(2, '0');

function estadoInicial() { return { saldo: 0, contas: [], entradas: [], lancamentos: [] }; }

function numero(txt) {
  let s = String(txt).replace(/^r\$\s*/i, '');
  if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
  else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
  const n = Number(s);
  return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) / 100 : null;
}

// Dia do mês que não existe (31 em fevereiro) vale no último dia.
function cai(item, data) {
  const ultimo = new Date(Date.UTC(data.getUTCFullYear(), data.getUTCMonth() + 1, 0)).getUTCDate();
  return data.getUTCDate() === Math.min(item.dia, ultimo);
}

// Simula dia a dia, de amanhã em diante, sem contar gasto do dia a dia.
function simular(estado, hoje, dias) {
  let saldo = estado.saldo, menor = { valor: saldo, data: hoje }, teto = null;
  const eventos = [], linha = [];
  for (let i = 1; i <= dias; i++) {
    const data = new Date(hoje.getTime() + i * 864e5);
    for (const e of estado.entradas) if (cai(e, data)) { saldo += e.valor; eventos.push({ data, nome: e.nome, valor: e.valor }); }
    for (const c of estado.contas) if (cai(c, data)) { saldo -= c.valor; eventos.push({ data, nome: c.nome, valor: -c.valor }); }
    if (saldo < menor.valor) menor = { valor: saldo, data };
    const cabe = saldo / i;
    if (teto === null || cabe < teto) teto = cabe;
    linha.push({ data, saldo });
  }
  return { eventos, linha, menor, teto: Math.max(0, Math.floor((teto || 0) * 100) / 100) };
}

function relatorio(estado, hoje) {
  const s = simular(estado, hoje, 30);
  const out = ['📅 ' + dm(hoje), '💰 Saldo: ' + brl(estado.saldo)];
  if (s.menor.valor < 0) out.push('⚠️ Falta ' + brl(-s.menor.valor) + ' até ' + dm(s.menor.data) + '. Esse é o valor a gerar a mais.');
  else out.push('✅ Pode gastar até ' + brl(s.teto) + ' por dia nos próximos 30 dias.');
  const prox = s.eventos.filter(e => e.data - hoje <= 7 * 864e5);
  if (prox.length) out.push('', 'Próximos 7 dias:', ...prox.map(e => `${dm(e.data)} · ${e.nome} · ${brl(e.valor)}`));
  return out.join('\n');
}

function semana(estado, hoje) {
  const ini = hoje.getTime() - 6 * 864e5;
  const l = estado.lancamentos.filter(x => Date.parse(x.data) >= ini);
  const soma = t => l.filter(x => x.tipo === t).reduce((a, x) => a + x.valor, 0);
  return ['🍓 Panorama da semana', 'Entrou: ' + brl(soma('entrada')), 'Saiu: ' + brl(soma('gasto')),
    ...l.slice(-10).map(x => `${dm(new Date(x.data))} · ${x.nome} · ${brl(x.tipo === 'gasto' ? -x.valor : x.valor)}`)].join('\n');
}

function ano(estado, hoje) {
  const s = simular(estado, hoje, 365), meses = new Map();
  for (const d of s.linha) meses.set(String(d.data.getUTCMonth() + 1).padStart(2, '0') + '/' + d.data.getUTCFullYear(), d.saldo);
  return ['📈 Saldo no fim de cada mês, só com o que é fixo (sem gasto do dia a dia):',
    ...[...meses].slice(0, 12).map(([m, v]) => `${m} · ${brl(v)}`)].join('\n');
}

const AJUDA = `Sou o CFO Abundância. Comandos:
saldo 1500
entrada 5 3000 salário   (todo dia 5)
conta 10 1200 aluguel    (todo dia 10)
gastei 35 mercado
recebi 500 cliente
hoje
morango   (panorama da semana)
ano       (12 meses)
apagar aluguel
apresentação`;

function responder(estado, texto, hoje) {
  const p = String(texto || '').trim().split(/\s+/), cmd = p[0].toLowerCase().replace(/^\//, '');
  const nome = i => p.slice(i).join(' ').slice(0, 40);
  if (cmd === 'saldo' && p[1]) {
    const v = numero(p[1]); if (v === null) return 'Não entendi o valor. Exemplo: saldo 1500';
    estado.saldo = v; return relatorio(estado, hoje);
  }
  if (cmd === 'conta' || cmd === 'entrada') {
    const dia = Number(p[1]), v = numero(p[2]), n = nome(3);
    if (!Number.isInteger(dia) || dia < 1 || dia > 31 || !v || !n) return `Exemplo: ${cmd} 10 1200 aluguel`;
    const lista = cmd === 'conta' ? estado.contas : estado.entradas;
    const i = lista.findIndex(x => x.nome.toLowerCase() === n.toLowerCase());
    if (i >= 0) lista.splice(i, 1);
    lista.push({ dia, valor: v, nome: n });
    return `Anotado: ${n}, ${brl(v)}, todo dia ${dia}.`;
  }
  if (cmd === 'gastei' || cmd === 'recebi') {
    const v = numero(p[1]); if (!v) return `Exemplo: ${cmd} 35 mercado`;
    const tipo = cmd === 'gastei' ? 'gasto' : 'entrada';
    estado.saldo = Math.round((estado.saldo + (tipo === 'gasto' ? -v : v)) * 100) / 100;
    estado.lancamentos.push({ data: hoje.toISOString(), tipo, valor: v, nome: nome(2) || tipo });
    estado.lancamentos = estado.lancamentos.slice(-500);
    return relatorio(estado, hoje);
  }
  if (cmd === 'apagar') {
    const n = nome(1).toLowerCase(), antes = estado.contas.length + estado.entradas.length;
    estado.contas = estado.contas.filter(x => x.nome.toLowerCase() !== n);
    estado.entradas = estado.entradas.filter(x => x.nome.toLowerCase() !== n);
    return antes > estado.contas.length + estado.entradas.length ? 'Apagado: ' + n : 'Não achei: ' + n;
  }
  if (cmd === 'hoje' || cmd === 'saldo') return relatorio(estado, hoje);
  if (cmd === 'morango') return semana(estado, hoje);
  if (cmd === 'ano') return ano(estado, hoje);
  return AJUDA;
}

// A data de hoje no fuso de São Paulo, guardada como meia-noite UTC.
function hojeEm(agora) {
  return new Date(agora.toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' }) + 'T00:00:00Z');
}

if (typeof module !== 'undefined') module.exports = { brl, numero, estadoInicial, simular, relatorio, responder, hojeEm, AJUDA };
