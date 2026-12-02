# 05 - Correção de injeção em logs no processamento de mensagens

## Resumo

Este documento registra a implementação e a revisão de segurança das correções
dos alertas CodeQL **#26, #27, #28 e #29**, relacionados à consulta
`js/log-injection` no backend `apps/chat-back`.

As mudanças estão reunidas em [`codeql-log-injection.patch`](../../codeql-log-injection.patch).
O patch cobre o controller de mensagens, os utilitários de logging e seus testes.
Ele **não contém alterações em `identity.ts`** nem no workflow CodeQL.

## Causa e correções

| Alerta | Origem e risco                                                                                                                       | Correção                                                                                                                                                                                                                           |
| ------ | ------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| #26    | `responseValidation.issues` podia incluir detalhes de validação derivados dos dados da resposta e era enviado diretamente ao logger. | O controller registra apenas `issueCount`, além do usuário e do request ID normalizados. O array de issues não é registrado.                                                                                                       |
| #27    | Um objeto de erro podia ser passado diretamente ao `console.error`, expondo propriedades ou mensagens externas.                      | Os logs agora são objetos JSON serializados com campos selecionados. Erros genéricos registram nome e usuário; `AIError` também registra a mensagem sanitizada. `HostIntegrationError` registra o código tipado, sem sua mensagem. |
| #28    | `origin` é uma string livre no schema e podia conter quebras de linha.                                                               | `origin` e os demais campos do evento passam por `sanitizeForLog` e são escritos como um único registro JSON. Não foi criada uma allowlist porque o contrato atual não define um conjunto fechado de origens.                      |
| #29    | `message_id` só exige uma string não vazia; o schema não define UUID, NanoID ou outro formato restrito.                              | O identificador é normalizado pelo mesmo helper e serializado no registro JSON. O formato legítimo permanece compatível com o contrato existente.                                                                                  |

`registrarMensagemRecebida` e `valoresLogMensagemRecebida` mantêm suas
assinaturas e os campos registrados. O formato de saída passou a JSON
estruturado em uma chamada ao logger. Nenhum objeto de validação ou objeto
`Error` completo é passado ao logger nos caminhos tratados.

## Sanitização

`sanitizeForLog`:

- aceita strings e converte valores primitivos conhecidos;
- não invoca `toString`, `valueOf` ou `Symbol.toPrimitive` de objetos não
  primitivos, substituindo-os por um marcador previsível;
- remove sequências ANSI e neutraliza CR, LF, controles C0/C1, DEL e separadores
  Unicode de linha (`U+2028` e `U+2029`);
- limita o tamanho do valor e não propaga falhas de conversão para o fluxo de
  logging.

Os valores são normalizados antes de `JSON.stringify`. A serialização protege a
estrutura do registro; ela não é tratada aqui como substituta da sanitização.

## Compatibilidade e observabilidade

Não foram alterados contratos HTTP, códigos de resposta, dependências ou o
workflow CodeQL. Os tratamentos de `AbortError`, `HostIntegrationError` e
`AIError`, incluindo a transição de estado e a limpeza do listener no `finally`,
foram preservados.

O evento de mensagem continua registrando origem, usuário, ID da mensagem,
idioma, tom e tamanho de resposta. O conteúdo completo da mensagem não é
acrescentado. Mensagens de `AIError` ainda podem aparecer no log, limitadas e
sanitizadas, para preservar o diagnóstico que já existia.

## Testes e validações

Os testes cobrem CR, LF, CRLF, controles, separadores Unicode, escapes ANSI,
truncamento, valores nulos e objetos com conversão hostil. Também verificam que
`origin` e `messageId` maliciosos não criam outro registro, que os campos
esperados permanecem presentes e que o controller não registra objetos de
validação ou erro diretamente. Há verificações dos status HTTP de sucesso,
validação inválida, cancelamento, falha de IA e falha do Host.

Resultados registrados na implementação:

- `npm test`: 273 testes aprovados, 0 falhas;
- testes focados do logger, sanitizador e controller: 23 aprovados, 0 falhas;
- `npm run typecheck`: aprovado;
- `npm run lint`: aprovado;
- `npm run build`: aprovado;
- `git diff --check`: aprovado.

A primeira tentativa de executar a suíte no sandbox terminou antes de iniciar
por erro do Node ao consultar `userInfo` (`uv_os_get_passwd`/`ENOMEM`). A suíte
foi então executada fora do sandbox com sucesso.

## Revisão do patch e limitações

A revisão do patch confirmou que ele não contém alterações de
`apps/chat-back/src/middleware/identity.ts`. Uma alteração nesse arquivo foi
observada separadamente no worktree e permaneceu fora deste patch.

O executável CodeQL não estava disponível no ambiente; portanto, não foi
possível executar `js/log-injection` localmente. Embora os registros sejam
normalizados e serializados para impedir novas linhas físicas, somente uma nova
execução do workflow GitHub Actions pode confirmar se os quatro alertas foram
eliminados pelo analisador. Até essa confirmação, os alertas permanecem
**aguardando validação CodeQL**.
