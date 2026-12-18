# Changelog

Todas as mudanças relevantes do projeto ficam registradas aqui.

O formato segue o [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/) e o projeto adota [Versionamento Semântico](https://semver.org/lang/pt-BR/).

> `package.json` e `app.json` ainda marcam a versão `1.0.0`, que foi a do projeto inicial. O PR #2 traz muitas funcionalidades novas; defina um número de versão para ele na hora de publicar.

## [Não lançado]

### Branch `feature/atualizacao-em-tempo-real`

#### Adicionado
- Atualização automática da mesa (*polling*) a cada 5 s: a tela da mesa busca a mesa e os pedidos, e a tela de conta busca pedidos e clientes. O hook `usePolling` só roda com a tela em foco e o app aberto (ao voltar do segundo plano atualiza na hora), nunca sobrepõe duas consultas e, se a API falhar, espera cada vez mais (até 30 s) sem mostrar erro a cada tentativa.
- Puxar para atualizar na tela da mesa (`PullToRefreshScrollView`), com um selo animado (seta que vira ao atingir a distância, anel de progresso e giro enquanto atualiza). No navegador o gesto fica desligado e vale o puxar do próprio navegador e o polling.
- Tela de carregamento nova (`LoadingScreen`): ondas pulsando em volta de um selo com ícone e três pontinhos animados. Substitui o `ActivityIndicator` de tela cheia em todas as telas.
- Cor `accent` nos temas claro e escuro, usada nas animações.

#### Alterado
- O polling pausa com o menu ou a confirmação de exclusão abertos, para a lista não mudar embaixo de quem está usando; só troca o estado quando os dados mudaram (o menu reinicia os campos quando `table` muda).
- Uma consulta que começou antes de excluir um pedido é descartada, para o pedido removido não reaparecer por um instante.

### Renomeação para "Racha Mesa"

#### Alterado
- Nome do app de "Calcula Conta" para **Racha Mesa**: título da tela inicial, nome exibido no aparelho e na aba do navegador (`name` do `app.json`), README e `docs/conceito.md`.
- Identificadores técnicos renomeados para `rachamesa`: `slug` e `scheme` do `app.json`, `name` do `package.json`, identificadores `com.kinodesu.rachamesa` (iOS e Android), chave de armazenamento local (`@rachamesa/table-session`), pasta e serviço do deploy (`/opt/rachamesa/frontend`, `rachamesa-frontend`) e pasta do nginx (`/var/www/rachamesa`). O repositório passou a ser `KinoDesu/rachamesa` e os links foram atualizados.
- Mantida a URL da API (`calculacontaapi.onrender.com/bill-calculator`), que ainda não foi alterada.

#### Atenção
- Trocar `slug` e identificadores exige ajustes fora do código: o projeto do EAS (`slug`), o servidor do deploy (pasta e serviço systemd com o novo nome) e a pasta do nginx. Quem tem a versão antiga instalada perde a "última mesa" salva.

### Branch `feature/deploy-web-vercel`

#### Adicionado
- Workflow `.github/workflows/deploy-web-vercel.yml`: gera o site e publica na Vercel a cada push em `development` (ambiente `dev`) e manualmente, escolhendo `dev` ou `prod`. O ambiente define os valores (`.cd/<ambiente>-web/`) e o projeto da Vercel (secrets `VERCEL_PROJECT_ID` / `VERCEL_PROJECT_ID_PROD`).
- `web/vercel.json` (rotas `/table/<código>/...` e URLs limpas), copiado para o pacote pelo `build:web`.
- `build:web` avisa quando o site é HTTPS e a API é HTTP (*Mixed Content*).

#### Orientação
- Desconectar o Git do projeto na Vercel: conectado, ela gera um deploy a cada commit em qualquer branch.

#### Observado
- O site na Vercel não acessava a API por *Mixed Content* (página HTTPS chamando `http://…:8080`). Com a API em HTTPS (Render) resta liberar CORS para o endereço do site.

### Branch `fix/order-client-picker`

#### Corrigido
- Caixa de seleção de clientes (`ClientSelect`, usada em *Fazer pedido* e em *Minha conta*): no celular a lista não rolava quando a mesa tinha muita gente, pois era um elemento absoluto fora dos limites do pai (o Android não entrega o toque). Agora, no nativo, a lista fica no fluxo da tela.
- Na web (celular), a lista aparecia parcialmente atrás do botão *Fazer pedido*: o `zIndex` ficava preso no contêiner pai. O contêiner dos campos do pedido agora tem `zIndex` maior que o do botão.

### Branch `fix/ci-expo-env`

#### Corrigido
- Workflow *Deploy Frontend*: o passo *Validate Expo project* falhava com `EXPO_PUBLIC_API_BASE_URL não configurada!`, pois `expo export` roda sem as variáveis. Novo passo carrega `.cd/dev/values-dev.yaml` (`scripts/export-env.js`) antes da validação.

### Branch `fix/api-url-diagnostic`

#### Adicionado
- Workflow `.github/workflows/build-apk.yml`: roda `npm run build:apk -- dev` a cada push em `development` e também manualmente (*Run workflow*, com escolha de ambiente e opção de esperar o build). Exige o secret `EXPO_TOKEN`.
- Versão web para o servidor de testes: `npm run build:web -- dev-web` (`scripts/build-web.js`) gera o site com as variáveis do ambiente e empacota em `web-<ambiente>.tar.gz`; ambiente `dev-web` em `.cd/dev-web/`; workflow manual `.github/workflows/build-web.yml` que publica o pacote como artefato.
- `scripts/lib/values.js`: leitura compartilhada dos arquivos `.cd/<ambiente>/values-<ambiente>.yaml` (usada pelos scripts de APK e web).
- Aviso específico quando o app foi gerado sem `API_BASE_URL` ("Este app foi gerado sem o endereço da API"), em vez de "sem conexão".

#### Alterado
- Deploy de desenvolvimento: o step "Install frontend dependencies" só roda `npm ci` no Raspberry quando o `package-lock.json` ou a versão do Node mudou (hash guardado em `node_modules/.deps-hash`); caso contrário é pulado. O `npm ci` levava ~5 min por deploy. O primeiro deploy depois desta mudança ainda instala tudo, para gravar o hash.
- `scripts/build-apk.js`: as variáveis agora também vão no `env` do perfil `preview` em `eas.json` (restaurado ao final), porque o log do EAS mostrou que o build não recebia as variáveis do `.env`. Valida as variáveis obrigatórias, preserva um `.env` existente, restaura os arquivos mesmo se o build falhar e aceita `EAS_BUILD_EXTRA_ARGS` (usado no CI).

#### Corrigido
- Toast: a caixa agora cresce e quebra linha com mensagens longas.

### Branch `feature/claude-updates`

#### Adicionado
- `src/utils/handleError.ts`: ponto único para mostrar erros ao usuário, com o contexto da ação ("Não foi possível criar a mesa") e a causa (sem conexão, tempo esgotado, mensagem do servidor). Evita avisos repetidos e não mostra texto técnico de exceções internas.
- Erros da API com mensagens claras para falta de conexão, timeout e status HTTP comuns (400, 401, 403, 404, 409, 429, 5xx).
- Avisos de validação que antes eram silenciosos: nome vazio e confirmação "excluir" no menu, QR code inválido.

#### Alterado
- `ApiException` passa a carregar tipo (`network`, `timeout`, `http`, `unknown`), status e nível; o interceptor do axios a lança em toda falha, em vez de exibir um toast genérico.
- Timeout padrão das requisições de 3 s para 8 s; removidos os timeouts fixos de `tableService`.
- Todos os `catch` vazios (criar mesa, entrar, convite, clientes, pedidos, conta, menu) agora informam o que falhou.
- Ao reabrir "Entrar em uma mesa", a sessão salva só é descartada se a mesa não existir mais (404); com a internet fora ela é mantida.
- Cadastro de clientes: se parte do cadastro falhar, os já cadastrados saem da lista, e tentar de novo não duplica.
- Sessão salva corrompida é descartada em vez de quebrar a abertura do app.

#### Corrigido
- Convite: o QR code era pedido antes de a mesa carregar e a falha era silenciosa.
- Cadastro de clientes: falha ao buscar a lista de clientes ficava sem tratamento.
- Texto provisório `no clis` na escolha de cliente, trocado por uma mensagem de lista vazia.

### Já na branch `development`

Já está na branch `development` (PR #2, `feature/create-screens`, mesclado em 2026-12-16; commits de 2026-09-11 a 2026-09-26) e ainda não tem versão.

### Adicionado
- **Mesas:** criar mesa (nome, até 15 caracteres, e 2 a 20 pessoas), entrar por código de 5 caracteres ou QR code, editar mesa e limpar todos os pedidos pelo menu (confirmação digitando "excluir").
- **Convite:** tela com QR code e código da sala, com botão de copiar (`expo-clipboard`); `expo-camera` para ler o QR.
- **Clientes:** cadastro de clientes da mesa, escolha de quem você é ao entrar ("Se apresente") e alteração do próprio nome.
- **Sessão:** a última mesa fica salva no aparelho (AsyncStorage) e o app pergunta se você quer voltar para ela.
- **Pedidos:** criar, editar e excluir pedidos (item, valor, quantidade, clientes que dividem), lista expansível e filtro "só os meus".
- **Conta:** subtotal, serviço (%), total, "minha conta" e seleção de vários clientes com total do grupo e valor por pessoa.
- **Interface:** tema claro e escuro, toasts de sucesso e erro (`react-native-toast-message`), tratamento de teclado (`react-native-keyboard-controller`), ícones MaterialIcons, `SquareButton`, `CustomMenu`, `CustomNumberInput`.
- **API:** serviços de mesa, cliente, pedido e sessão com axios (timeout de 3 s); erros da API exibidos como toast.
- **Camada de dados:** modelos TypeScript e contextos `SessionContext`, `TableContext` e `StyleContext`.
- **CI/CD:** workflow `deploy-development.yml` (PR para `development`): valida o projeto web, conecta via Tailscale a um Raspberry Pi, publica por SSH e reinicia o serviço do Metro.
- **Ambientes:** variáveis `API_BASE_URL` e `APP_DEEP_LINK` em `.cd/dev/values-dev.yaml`.
- **Build:** script `npm run build:apk -- <ambiente>` (EAS, perfil `preview`) e `.easignore`.
- **Documentação:** `docs/conceito.md`, novo `README.md` e este `CHANGELOG.md` (2026-12-16).
- Snippet do VS Code para criar telas (`.vscode/screen-template.code-snippets`).

### Alterado
- Home: os botões agora navegam para "Criar uma mesa" e "Entrar em uma mesa".
- Tema: antes os modos light e dark eram idênticos; agora têm paletas próprias e cores de alerta.
- Estilos: `BaseStyle` reescrito e entregue por contexto (`useBaseStyle`) em vez de ser recriado em cada tela.
- Scheme do app: `billcalculator` → `calculaconta`.
- `app.json`: caminhos dos ícones corrigidos, `softwareKeyboardLayoutMode: "pan"` no Android, `expo-build-properties` com `usesCleartextTraffic` e imagem de splash apontando para `icon.png`.
- Dependências atualizadas dentro do Expo SDK 57.
- `README.md` deixa de ser o texto do template do Expo.

### Removido
- Tela "About" (placeholder) e `console.log` de depuração do layout e da home.

### Pendente
- Remover o script `reset-project` ou criar `scripts/reset-project.js`.
- Revisar o `LICENSE` (ainda é o do template do Expo).
- Definir a versão do app e adicionar testes.
- Rever o uso de HTTP e `usesCleartextTraffic` antes de ir para produção.

## [1.0.0] - 2026-09-10

Projeto inicial (PR #1, `feature/create-home-page`).

### Adicionado
- Tela inicial com o título "Calcula Conta" e os botões "Criar uma mesa" e "Entrar em uma mesa" (ainda sem navegação).
- Componentes `Background` (fundos SVG) e `ThemedButton`.
- Sistema de tema (`useTheme`, `useColorScheme`) e estilos base.
- Tela "About" como placeholder e ícone do app.
- Projeto criado com `create-expo-app` (Expo SDK 57, React 19.2.3, React Native 0.86.3, TypeScript 6).
- Configuração do EAS Build (perfis `development`, `preview` e `production`) e identificadores `com.kinodesu.billcalculator`.
- React Compiler e `typedRoutes` ativados.
- `AGENTS.md` e `CLAUDE.md` mandando consultar a documentação do Expo v57; plugin `expo` do Claude habilitado em `.claude/settings.json`.

### Histórico de commits
`e1633ba` Initial commit · `1eb9f56` test commit · `2c7fa80` create base home page · `4a6d830` ajusta estilos · `826b1a4` icon test · `e39c545` Merge PR #1

## Linha do tempo do PR #2 (referência)

| Período | O que aconteceu |
|---|---|
| 2026-09-11 a 09-13 | Criar e entrar em mesa, QR code, acesso pelo celular, ajustes de scheme e build |
| 2026-09-14 | Finalização da criação de mesa, convite e pedidos; início do CI com Tailscale e Raspberry Pi |
| 2026-09-15 | Ajustes no workflow, variáveis de ambiente de deploy, AsyncStorage |
| 2026-09-16 a 09-18 | Tela de pedido, `StyleContext`, entrada de clientes, sessão, `CustomMenu` |
| 2026-09-22 a 09-24 | Edição de mesa e de pedido, teclado, MaterialIcons, toasts |
| 2026-09-26 | Tratamento de erros, script de build do APK, `.easignore` |
| 2026-12-16 | Merge do PR #2 em `development` (`e8db978`) |

[Não lançado]: https://github.com/KinoDesu/rachamesa/compare/e39c545...e8db978
[1.0.0]: https://github.com/KinoDesu/rachamesa/commit/e39c545
