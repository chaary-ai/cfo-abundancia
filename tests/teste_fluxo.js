// Roda o fluxo de verdade no n8n contra um Telegram de mentira. Uso: N8N=caminho/do/n8n node tests/teste_fluxo.js
const http = require('http'), { spawn, execFileSync } = require('child_process'), fs = require('fs'), os = require('os'), path = require('path');
const bin = process.env.N8N || 'n8n', pasta = fs.mkdtempSync(path.join(os.tmpdir(), 'cfo-'));
const DONO = 111, enviadas = [];
const msg = (id, chat, text) => ({ update_id: id, message: { chat: { id: chat }, text } });
const fila = [msg(1, DONO, 'saldo 1500'), msg(2, DONO, 'conta 10 1200 aluguel'), msg(3, 999, 'hoje'), msg(4, DONO, 'gastei 150 mercado')];
const tg = http.createServer((q, r) => {
  let b = ''; q.on('data', c => b += c); q.on('end', () => {
    r.setHeader('content-type', 'application/json');
    if (q.url.includes('/getUpdates')) return r.end(JSON.stringify({ ok: true, result: fila }));   // reenvia tudo sempre: testa repetição
    enviadas.push(JSON.parse(b)); r.end('{"ok":true}');
  });
});
tg.listen(0, '127.0.0.1', async () => {
  const env = { ...process.env, N8N_USER_FOLDER: pasta, N8N_PORT: '5688', N8N_LISTEN_ADDRESS: '127.0.0.1', N8N_RUNNERS_BROKER_PORT: '5699', N8N_DIAGNOSTICS_ENABLED: 'false',
    N8N_BLOCK_ENV_ACCESS_IN_NODE: 'false', TELEGRAM_API: 'http://127.0.0.1:' + tg.address().port, TELEGRAM_TOKEN: 'teste', TELEGRAM_CHAT_ID: String(DONO) };
  execFileSync(bin, ['import:workflow', '--input=' + path.join(__dirname, '../workflow/cfo-abundancia.json')], { env, stdio: 'ignore' });
  execFileSync(bin, ['publish:workflow', '--id=cfoAbundancia01'], { env, stdio: 'ignore' });
  const n8n = spawn(bin, ['start'], { env }); let log = '';
  n8n.stdout.on('data', d => log += d); n8n.stderr.on('data', d => log += d);
  await new Promise(ok => setTimeout(ok, Number(process.env.ESPERA || 75000)));
  n8n.kill();
  const t = enviadas.map(m => m.text), falhas = [];
  if (enviadas.length !== 3) falhas.push('esperava 3 respostas, vieram ' + enviadas.length);
  if (enviadas.some(m => String(m.chat_id) !== String(DONO))) falhas.push('respondeu a um desconhecido');
  if (!/1\.350,00/.test(t[2] || '')) falhas.push('saldo final errado');
  console.log(t.join('\n---\n')); console.log(falhas.length ? 'FALHOU: ' + falhas.join('; ') + '\n' + log.slice(-2500) : 'Fluxo no n8n: tudo certo.');
  process.exit(falhas.length ? 1 : 0);
});
