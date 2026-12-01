# Front-end [11] — Interface responsiva do Chat Omnia

**Status:** implementada e validada visualmente nesta branch.

**Branch:** `feat/frontend-task-11-responsive`, avançada por fast-forward para o
`itia/develop` atual (`eaac6aeb`).

**Escopo:** somente componentes visuais do `apps/chat-omnia`; sem alterações em
backend, contratos, hooks ou transporte.

## 1. Diagnóstico original

Os painéis tinham dimensões fixas e posicionamento baseado em `100vh`, sem
ajuste a larguras pequenas, alturas reduzidas ou safe area. O histórico ocupava
sempre uma coluna lateral, mesmo em telas estreitas. Mensagens, prévias de
histórico e sugestões não tinham uma quebra robusta para tokens longos. O campo
de mensagem era um `input` de uma linha.

Na inspeção visual, o `input` original foi testado com 192 caracteres em uma
viewport de 320 px: seu conteúdo tinha 1.698 px de largura interna para apenas
268 px visíveis, deixando somente o trecho final visível. O botão de expandir
também tinha alvo de 9 × 24 px.

## 2. Implementação e atribuição

### Trabalho anterior de ChatGPT

As alterações responsivas já estavam no worktree no início desta continuação e
foram preservadas:

- dimensões adaptáveis e `100dvh`, com safe area, nos painéis e botão flutuante;
- histórico em coluna abaixo das mensagens em telas estreitas e lateral em telas
  maiores;
- listas de mensagens com rolagem própria e quebra de palavras extensas;
- quebra de textos de histórico e sugestões;
- restrições de largura dos itens da lista de sugestões.

Essa etapa também já havia executado lint, typecheck, build, Prettier direcionado
e `git diff --check`.

### Trabalho de Copilot nesta continuação

Foi iniciada a aplicação local e feita inspeção no navegador integrado do VS
Code. A observação do campo e do alvo de toque levou a ajustes exclusivamente
visuais:

- `ChatInput.tsx`: substituição do campo de uma linha por `textarea` com altura
  dinâmica limitada a 96 px. **Enter envia** e **Shift+Enter insere uma nova
  linha**; o estado e callback de envio existentes foram mantidos.
- `ChatHeader.tsx`: alvo de expandir/minimizar aumentado para 44 × 44 px e botão
  de nova conversa com altura mínima de 36 px.
- `MessageFeedback.tsx`: alvos dos botões de feedback aumentados para 36 × 36
  px.
- `SuggestionList.tsx`: altura mínima de 36 px para os botões de sugestão; as
  restrições de largura já existentes foram preservadas.

Nenhuma dependência foi adicionada. O feedback continua sendo somente seleção
visual, conforme o hook atual, que não recebe função de envio nesta aplicação.

## 3. Arquivos da Task 11

| Arquivo                                                        | Alteração                                                                     |
| -------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| `apps/chat-omnia/src/interface/chat/MiniChat.tsx`              | Painel compacto adaptável, safe area e largura fluida em telas pequenas.      |
| `apps/chat-omnia/src/interface/chat/ExpandedChat.tsx`          | Painel expandido adaptável e layout de mensagens/histórico responsivo.        |
| `apps/chat-omnia/src/interface/chat/FloatingChatButton.tsx`    | Posicionamento com safe area e sobreposição controlada.                       |
| `apps/chat-omnia/src/interface/components/ChatHeader.tsx`      | Alvo de toque para expandir/minimizar e altura mínima de nova conversa.       |
| `apps/chat-omnia/src/interface/components/ChatInput.tsx`       | Campo multilinha limitado, Enter envia e Shift+Enter quebra linha.            |
| `apps/chat-omnia/src/interface/history/HistoryPanel.tsx`       | Histórico empilhado em telas estreitas e lateral em telas maiores.            |
| `apps/chat-omnia/src/interface/history/HistoryItem.tsx`        | Quebra segura da prévia de mensagem.                                          |
| `apps/chat-omnia/src/interface/messages/MessageList.tsx`       | Área de mensagens com overflow horizontal contido e rolagem vertical própria. |
| `apps/chat-omnia/src/interface/messages/MessageItem.tsx`       | Quebra de mensagens com tokens longos.                                        |
| `apps/chat-omnia/src/interface/messages/MessageFeedback.tsx`   | Alvos de toque dos controles de avaliação aumentados.                         |
| `apps/chat-omnia/src/interface/suggestions/SuggestionList.tsx` | Quebra, largura limitada e altura mínima dos botões de sugestão.              |

## 4. Inspeção visual

Foi usada a página local `http://127.0.0.1:4173/` com o navegador integrado e
automação Playwright fornecida pelo ambiente. O pacote não contém Playwright nem
Cypress e não foi instalado nenhum pacote.

Em cada combinação da tabela, foram medidas as caixas do painel, campo, botões,
lista de mensagens, sugestões, histórico e botão flutuante. Em MiniChat e
ExpandedChat, `document.documentElement.scrollWidth` foi igual à largura da
viewport. Os painéis, campo, cabeçalho, áreas de lista e botão flutuante ficaram
dentro da viewport; o botão flutuante não sobrepôs o painel. As sugestões reais
do mock (3 itens) e o histórico real do mock (2 conversas) foram mantidos.

Coordenadas dos painéis abaixo são `(x, y)`, seguidas de `largura × altura`, em
pixels, medidas a partir do canto superior esquerdo da viewport.

| Viewport    | MiniChat               | ExpandedChat           | Resultado                                          |
| ----------- | ---------------------- | ---------------------- | -------------------------------------------------- |
| 320 × 568   | (12, 104), 296 × 384   | (12, 32), 296 × 456    | Ambos dentro da viewport; sem overflow horizontal. |
| 375 × 812   | (12, 348), 351 × 384   | (12, 32), 351 × 700    | Ambos dentro da viewport; sem overflow horizontal. |
| 390 × 844   | (12, 380), 366 × 384   | (12, 32), 366 × 732    | Ambos dentro da viewport; sem overflow horizontal. |
| 768 × 1024  | (432, 560), 320 × 384  | (152, 344), 600 × 600  | Histórico lateral; ambos dentro da viewport.       |
| 1024 × 768  | (688, 304), 320 × 384  | (408, 88), 600 × 600   | Histórico lateral; ambos dentro da viewport.       |
| 1366 × 768  | (1030, 304), 320 × 384 | (750, 88), 600 × 600   | Histórico lateral; ambos dentro da viewport.       |
| 1920 × 1080 | (1584, 616), 320 × 384 | (1304, 400), 600 × 600 | Histórico lateral; ambos dentro da viewport.       |
| 844 × 390   | (508, 32), 320 × 278   | (228, 16), 600 × 294   | Paisagem baixa; campo e rolagem acessíveis.        |
| 667 × 375   | (331, 32), 320 × 263   | (51, 16), 600 × 279    | Paisagem baixa; campo e rolagem acessíveis.        |

Verificações adicionais:

- O campo recebeu foco em 320 × 568. Um texto de 411 caracteres, com parágrafos
  e token sem espaços, expandiu o `textarea` até o limite de 96 px
  (`scrollHeight` de 376 px), sem ampliar a página. Com outro texto de 440
  caracteres, `Control+Home` posicionou o cursor no início e `Control+End` no
  final, rolando o conteúdo (`scrollTop` de 9 px e 313 px, respectivamente).
- O texto com parágrafos e token longo foi enviado por Enter. Shift+Enter
  inseriu uma nova linha sem enviar; Enter enviou e limpou o campo.
- A mensagem permaneceu ao alternar MiniChat/ExpandedChat. Também permaneceu
  após fechar e reabrir o chat.
- Com várias mensagens enviadas pela interface, a lista rolou de forma
  independente: em ExpandedChat 320 × 568, por exemplo, `scrollHeight` foi
  2.752 px para `clientHeight` de 105 px. Em MiniChat 320 × 568, foram 2.624 px
  para 145 px.
- Em ExpandedChat, o histórico ocupou toda a largura abaixo das mensagens em
  telas estreitas; em telas maiores, ocupou 192 px na lateral. Em 844 × 390 e
  667 × 375, o histórico permaneceu rolável dentro da área reduzida.
- Os controles de expandir/minimizar mediram 44 × 44 px, o botão flutuante
  48 × 48 px, o botão de nova conversa 99 × 36 px e os botões de feedback e
  sugestões têm no mínimo 36 × 36 px.
- O clique em sugestão adicionou a mensagem; feedback ficou visualmente
  selecionado; nova conversa limpou mensagens e preservou o histórico.
- Sugestões e cards de histórico do mock não tiveram overflow horizontal em
  nenhum dos nove viewports, em ambos os modos.

### Capturas

Capturas reais foram produzidas pelo navegador integrado nesta sessão:

- MiniChat 320 × 568, com parágrafos e token longo no campo;
- ExpandedChat 667 × 375, paisagem baixa com histórico e mensagens;
- ExpandedChat 768 × 1024, com histórico lateral;
- ExpandedChat 1366 × 768, com mensagens, feedback e histórico.

As imagens permanecem como capturas anexadas à conversa do VS Code; não foram
gravadas nem commitadas como arquivos. As medições por viewport acima ficam
registradas neste documento.

## 5. Validação técnica

Scripts declarados em `apps/chat-omnia/package.json`: `dev`, `lint`,
`typecheck`, `build`, `preview`, `format` e `format:check`. Não há script de
testes de UI e não foram encontrados arquivos de teste de interface.

Executado após os ajustes desta continuação:

```powershell
Set-Location apps\chat-omnia
npm run lint       # passou
npm run typecheck  # passou
npm run build      # passou

Set-Location ..\..
npx prettier --check `
 apps/chat-omnia/src/interface/chat/MiniChat.tsx `
 apps/chat-omnia/src/interface/chat/ExpandedChat.tsx `
 apps/chat-omnia/src/interface/chat/FloatingChatButton.tsx `
 apps/chat-omnia/src/interface/components/ChatHeader.tsx `
 apps/chat-omnia/src/interface/components/ChatInput.tsx `
 apps/chat-omnia/src/interface/history/HistoryItem.tsx `
 apps/chat-omnia/src/interface/history/HistoryPanel.tsx `
 apps/chat-omnia/src/interface/messages/MessageFeedback.tsx `
 apps/chat-omnia/src/interface/messages/MessageItem.tsx `
 apps/chat-omnia/src/interface/messages/MessageList.tsx `
 apps/chat-omnia/src/interface/suggestions/SuggestionList.tsx `
 docs/tasks-frontend/task-11.md # passou
git diff --check # passou
```

O Prettier foi limitado aos componentes da Task 11 e a este documento; o
`format:check` global não foi executado nesta continuação. Conforme informado
pelo solicitante, uma verificação global anterior apontou `README.md` e arquivos
de `dist` fora de formatação; esses arquivos não foram alterados. O app foi iniciado com
`npm run dev -- --host 127.0.0.1 --port 4173` e o servidor foi encerrado ao
final.

## 6. Documentos relacionados e limitações

Foram consultados `task-08.md`, `task-09.md` e `task-10.md`. A listagem de
`docs/tasks-frontend/task-*.md` encontrou apenas as Tasks 08, 09 e 10; os
documentos 03–07 não estão presentes nesse diretório. Não existe índice nessa
pasta para atualizar.

Limitações:

- O navegador integrado emulou dimensões; teclado virtual de dispositivo móvel
  e valores reais de safe area em hardware iOS/Android não foram testados.
- As sugestões e o histórico usam o mock existente; não foi alterado nem
  ampliado o fixture para simular texto longo em sugestões ou histórico.
- A nova conversa e o envio de mensagens seguem os comportamentos locais/mock
  já existentes; não foram testados contra backend.
- A avaliação só altera a seleção visual. Não há contrato nem função de envio
  de feedback conectada nesta aplicação.
- Não há suíte de testes automatizados de UI no pacote.
