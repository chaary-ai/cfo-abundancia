# CFO Abundância · agente financeiro no Telegram, feito em n8n

[![testes](https://github.com/chaary-ai/cfo-abundancia/actions/workflows/testes.yml/badge.svg)](https://github.com/chaary-ai/cfo-abundancia/actions/workflows/testes.yml)

Você escreve "gastei 150 mercado" e ele responde quanto ainda pode gastar por dia sem faltar dinheiro antes da próxima entrada. Todo dia, às 7h30, manda o resumo.

```
você:  saldo 1500
você:  conta 10 1200 aluguel
você:  gastei 150 mercado

CFO:   💰 Saldo: R$ 1.350,00
       ✅ Pode gastar até R$ 5,00 por dia nos próximos 30 dias.
```

Conversa do teste automático, rodada como se fosse 28/12, com valores fictícios.

## O problema

Fechar o mês no positivo não garante nada: o dinheiro pode acabar no dia 10 e voltar só no dia 20. O agente simula dia a dia, acha o ponto mais apertado e calcula o limite a partir dele. Quando a conta não fecha, diz quanto falta e até que dia.

## Como funciona

```
a cada 10 s ──► busca mensagens no Telegram ──► entende e calcula ──► responde
todo dia 7h30 ─────────────────────────────► monta o resumo ───────► responde
```

Comandos: `saldo`, `entrada`, `conta`, `gastei`, `recebi`, `hoje`, `morango` (semana), `ano` (12 meses), `apagar` e `apresentação`.

## Decisões e por quê

| Decisão | Motivo |
|---|---|
| A conta é feita em código, sem IA | Modelo de linguagem erra conta. Aqui o mesmo dado dá sempre o mesmo resultado. |
| O n8n pergunta ao Telegram a cada 10 segundos | Um computador de casa não tem endereço público para receber avisos. |
| Cada mensagem tem um número e só é tratada uma vez | Na primeira versão, o mesmo aviso chegava três vezes e gerava três respostas. |
| Só responde ao dono | Mensagem de outra pessoa é ignorada, sem resposta. |
| As regras ficam em `src/cfo.js` e o fluxo é gerado a partir delas | Dá para testar as regras fora do n8n, e o fluxo tem cópia aqui. |

## O que deu errado

A primeira versão, no WhatsApp, vivia só na conta de teste do n8n na nuvem. O teste acabou e os fluxos se perderam, sem cópia. Esta foi refeita do zero, e tudo o que ela precisa para subir de novo está neste repositório.

## Testes

```
node tests/teste_regras.js                 # regras e contas
N8N=caminho/do/n8n node tests/teste_fluxo.js   # fluxo inteiro no n8n, com um Telegram simulado
```

O segundo reenvia as mesmas mensagens várias vezes e inclui um desconhecido, para conferir que ele não repete resposta nem fala com estranhos.

## Rodar

1. Instale o Node 24 ou mais novo.
2. No Telegram, crie um bot com o @BotFather.
3. Copie `.env.example` para `.env` e coloque o token.
4. Rode `./iniciar.sh` e mande um "oi" para o bot. Ele responde com o seu chat id.
5. Coloque o chat id no `.env` e reinicie.

## O que ainda não faz

- Só funciona com o computador ligado.
- Os dados ficam no n8n deste computador, sem cópia automática.
- Entende comandos, não conversa livre.

Construí usando IA como ferramenta.

Charlotte Venditti Hebling · [Charkali](https://charkali.pages.dev)
