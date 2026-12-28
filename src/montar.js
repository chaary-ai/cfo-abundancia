// Gera workflow/cfo-abundancia.json com as regras de src/cfo.js dentro dos nós.
const fs = require('fs'), path = require('path');
const regras = fs.readFileSync(path.join(__dirname, 'cfo.js'), 'utf8').replace(/\nif \(typeof module.*\n/, '\n');
const no = (name, type, typeVersion, position, parameters, extra = {}) =>
  ({ id: name.toLowerCase().replace(/\W+/g, '-'), name, type: 'n8n-nodes-base.' + type, typeVersion, position, parameters, ...extra });
const api = "={{ ($env.TELEGRAM_API || 'https://api.telegram.org') + '/bot' + $env.TELEGRAM_TOKEN + ";

const processar = regras + `
const memoria = $getWorkflowStaticData('global');
memoria.estado = memoria.estado || estadoInicial();
const dono = String($env.TELEGRAM_CHAT_ID || '');
const saida = [];
for (const u of ($input.first().json.result || [])) {
  if (u.update_id <= (memoria.ultimo || 0)) continue;   // o mesmo aviso nunca é tratado duas vezes
  memoria.ultimo = u.update_id;
  const m = u.message;
  if (!m || !m.text) continue;
  const chat = String(m.chat.id);
  if (!dono) saida.push({ json: { chat, texto: 'Seu chat id é ' + chat + '. Coloque em TELEGRAM_CHAT_ID no arquivo .env e reinicie.' } });
  else if (chat === dono) saida.push({ json: { chat, texto: responder(memoria.estado, m.text, hojeEm(new Date())) } });
}
return saida;`;

const manha = regras + `
const memoria = $getWorkflowStaticData('global');
const chat = String($env.TELEGRAM_CHAT_ID || '');
if (!chat || !memoria.estado) return [];
return [{ json: { chat, texto: relatorio(memoria.estado, hojeEm(new Date())) } }];`;

const workflow = {
  id: 'cfoAbundancia01', name: 'CFO Abundância',
  nodes: [
    no('A cada 10 segundos', 'scheduleTrigger', 1.2, [0, 0], { rule: { interval: [{ field: 'seconds', secondsInterval: 10 }] } }),
    no('Buscar mensagens', 'httpRequest', 4.2, [220, 0], { url: api + "'/getUpdates' }}", sendQuery: true,
      queryParameters: { parameters: [{ name: 'offset', value: "={{ ($getWorkflowStaticData('global').ultimo || 0) + 1 }}" }] }, options: {} }),
    no('Entender e calcular', 'code', 2, [440, 0], { jsCode: processar }),
    no('Todo dia 7h30', 'scheduleTrigger', 1.2, [220, 220], { rule: { interval: [{ field: 'cronExpression', expression: '30 7 * * *' }] } }),
    no('Montar resumo do dia', 'code', 2, [440, 220], { jsCode: manha }),
    no('Responder no Telegram', 'httpRequest', 4.2, [680, 100], { method: 'POST', url: api + "'/sendMessage' }}",
      sendBody: true, bodyParameters: { parameters: [{ name: 'chat_id', value: '={{ $json.chat }}' }, { name: 'text', value: '={{ $json.texto }}' }] }, options: {} }),
  ],
  connections: {
    'A cada 10 segundos': { main: [[{ node: 'Buscar mensagens', type: 'main', index: 0 }]] },
    'Buscar mensagens': { main: [[{ node: 'Entender e calcular', type: 'main', index: 0 }]] },
    'Entender e calcular': { main: [[{ node: 'Responder no Telegram', type: 'main', index: 0 }]] },
    'Todo dia 7h30': { main: [[{ node: 'Montar resumo do dia', type: 'main', index: 0 }]] },
    'Montar resumo do dia': { main: [[{ node: 'Responder no Telegram', type: 'main', index: 0 }]] },
  },
  active: false,
  settings: { executionOrder: 'v1', timezone: 'America/Sao_Paulo', saveDataSuccessExecution: 'none' },
};
fs.writeFileSync(path.join(__dirname, '..', 'workflow', 'cfo-abundancia.json'), JSON.stringify(workflow, null, 2) + '\n');
