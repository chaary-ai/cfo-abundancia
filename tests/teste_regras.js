const assert = require('assert'), c = require('../src/cfo.js');
const hoje = new Date('2027-01-01T00:00:00Z'), e = c.estadoInicial();
const r = t => c.responder(e, t, hoje);

assert.strictEqual(c.numero('1.200,50'), 1200.5);
assert.strictEqual(c.numero('1.200'), 1200);
assert.strictEqual(c.numero('35.5'), 35.5);
assert.strictEqual(c.numero('abc'), null);
r('saldo 100');
r('conta 10 1200 aluguel');
r('entrada 20 3000 salário');
assert.match(r('hoje'), /Falta R\$ 1\.100,00 até 10\/01/);   // fecha o mês no positivo e quebra no meio
r('saldo 1500');
assert.match(r('hoje'), /até R\$ 16,66 por dia/);             // (1500 - 1200) / 18 dias, até a véspera do salário
assert.match(r('gastei 150 mercado'), /R\$ 8,33 por dia/);
assert.match(r('morango'), /Saiu: R\$ 150,00/);
assert.strictEqual(r('ano').split('\n').length, 13);
r('conta 10 1000 Aluguel');                                    // repetir o nome atualiza
assert.strictEqual(e.contas.length, 1);
assert.match(r('apagar aluguel'), /Apagado/);
assert.match(r('qualquer coisa'), /Comandos/);
r('conta 31 10 assinatura');
assert.strictEqual(c.simular(e, new Date('2027-02-01T00:00:00Z'), 28).eventos.filter(x => x.nome === 'assinatura').length, 1);
assert.strictEqual(c.hojeEm(new Date('2027-01-02T01:00:00Z')).toISOString().slice(0, 10), '2027-01-01');
console.log('Regras: tudo certo.');
