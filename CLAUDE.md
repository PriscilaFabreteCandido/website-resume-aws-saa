@AGENTS.md

# Revisão SAA — instruções para o Claude

Ferramenta **pessoal** de revisão para a AWS SAA-C03 (não é produto: sem landing page, login, pricing ou marketing).
Critério de sucesso: “eu usaria isso todo dia para revisar”. Responda e escreva em **português do Brasil**.

## Comandos

```bash
npm run dev       # http://localhost:3000
npm run build     # export estático em out/ (roda scripts/fix-export-segments.mjs no postbuild)
npm run preview   # serve out/ em http://localhost:4173
npx tsc --noEmit && npx eslint .
```

Antes de dizer que terminou: `tsc`, `eslint` e `build` sem erro, e conferir no navegador em **375px** (celular) e **1280px** (desktop).

## Restrições técnicas (não quebre)

- Next.js 16 App Router + TypeScript + Tailwind v4, **`output: 'export'`** para S3 + CloudFront.
  Nada de API routes, Server Actions, middleware/proxy, ISR, `cookies()`, imagens otimizadas.
- `params` é `Promise` (faça `await params`). Toda rota dinâmica tem `generateStaticParams` + `dynamicParams = false`;
  as páginas geram todos os segmentos abaixo de `[lang]` de uma vez ("bottom up").
- `useSearchParams` só dentro de `<Suspense>`.
- `cacheComponents` fica **desligado** (site 100% estático).
- No Windows o export grava os arquivos de prefetch em pastas: o `postbuild` corrige. Não remova.
- CSS base fica em `@layer base` (senão sobrescreve as classes do Tailwind).
- Progresso só em `localStorage` (sempre com try/catch), via `lib/progress.ts`.
- MDX compilado com `next-mdx-remote/rsc` com **expressões JS bloqueadas**: no conteúdo, só texto, componentes com
  atributos de texto e blocos de código. Nada de `{...}` fora de bloco de código.
- Textos da interface sempre nos dois dicionários (`dictionaries/pt.json` e `en.json`, mesmas chaves).

## Estrutura

```
app/[lang]/...                   páginas (home, trilha, grupo, conceito, flashcards)
components/                      AppShell (header, menu, busca, rodapé), mdx/, flashcards/, home/, Mascot
content/_tracks.json             trilhas e grupos (nome PT/EN, ordem, cor, peso na prova)
content/<trilha>/<grupo>/<slug>.pt.mdx (+ .en.mdx opcional)
content/TEMPLATE.mdx             modelo de conceito
lib/content.ts                   leitura do conteúdo no build (getConcepts, getNavTree, groupByTopic…)
```

Trilhas: `fundamentos`, `boas-praticas` (inclui o grupo `prova`, “Estratégia de prova”), `saa` (grupos = serviços `iam`, `vpc`, `ec2`, `ebs`, `efs`, `fsx`, `s3`, `lambda`, `ecs`, `computacao`, `api-gateway`, `step-functions`, `eventbridge`, `sns`, `sqs`, `kinesis`, `integracao`, `dynamodb`, `elasticache`, `route53`, `cloudfront`, `kms`, `deteccao-protecao`, `service-quotas`, `monitoramento`, `systems-manager`, `cloudformation`, `recuperacao`, `storage-gateway`, `datasync`, `athena`, `glue`, `analise-dados`, `ia`, `rds`, `redshift`, `bancos-especiais`, `cognito`, `organizations`, `custos`; o domínio da prova
vem do campo `domain` de cada conceito).

## Como criar um conceito (receita)

1. Arquivo `content/<trilha>/<grupo>/<slug>.pt.mdx`, partindo do `TEMPLATE.mdx`. O slug vira a URL; não mude depois.
2. Frontmatter:
   - `title`, `order`, `tags` (usadas na busca; inclua a do serviço: `s3`, `iam`, `vpc`…),
     `relatedServices` (slugs de outros conceitos viram link), `status: estudando`, `updatedAt: AAAA-MM-DD`.
   - **SAA-C03 é organizada por serviço**: a pasta é o serviço (`content/saa/ec2/`, `iam/`, `vpc/`, `ebs/`, `s3/`).
     Cada serviço fica num lugar só (pedido do usuário: “fica confuso” com o mesmo serviço em vários domínios).
     Serviço novo (ex.: RDS) → nova pasta + entrada em `groups` da trilha `saa` no `_tracks.json`.
   - `domain` (**obrigatório na SAA**): `security`, `resilience`, `performance` ou `cost`. Vira o selo do domínio no
     conceito, a seção “Domínios da prova” da trilha e o “Progresso por domínio” da home. Os domínios ficam em
     `domains` da trilha `saa` no `_tracks.json`.
   - `references` (**obrigatório na SAA**): lista de `title` + `url` com a documentação oficial da AWS
     (`docs.aws.amazon.com`, `aws.amazon.com`). Viram a seção “Referências da AWS” no fim da página. Só `https://`.
     **Confira cada link e os números na documentação atual antes de escrever** (o usuário pede isso); números que
     mudaram (ex.: gp3 80.000 IOPS, payload assíncrono do Lambda 1 MB) entram com a observação “materiais antigos dizem X”.
   - Quando a resposta da prova é “falar com a AWS / pedir aumento de limite”, explique o porquê (cota da conta,
     por região, Service Quotas, antecedência) e ligue ao conceito `cotas-aws`.
   - `topic` (opcional): **subtópico** dentro do grupo (menu, página do grupo e filtro de flashcards).
     Na SAA, use quando o serviço tiver muitos conceitos, juntando os do mesmo assunto. Ex. no EC2:
     `Instâncias` · `Opções de compra` · `Escalabilidade e balanceamento` (no `.en.mdx`: `Instances` ·
     `Purchasing options` · `Scaling and load balancing`). Os conceitos de um subtópico devem ter `order` seguidos.
     Fora da SAA, ex.: `IAM` em Boas práticas › Segurança.
   - **Mover um conceito de pasta muda a chave do progresso**: adicione `"antiga": "nova"` em `KEY_MOVES`
     (`lib/progress.ts`) para não perder o que já foi estudado. Mover **um card** para outra página: use a chave
     completa (`"saa/vpc/security-groups#sg-cidr": "saa/vpc/security-groups-exemplo#sg-cidr"`); as trocas se encadeiam.
3. Seções, nesta ordem (todas opcionais; o índice lateral sai dos `##`):
   `## Definição` (`<Definicao>`), `## Pontos-chave` (opcional: lista curta de fatos para decorar, um por linha,
   com o essencial em negrito), `## Explicação` (texto + `<Analogia>`), seções específicas do assunto
   (ex.: “Estrutura de uma policy”, “Criptografia”), `## Quando usar / Quando NÃO usar` (`<QuandoUsar>` com `<Usar>`/`<Evitar>`),
   `## Comparação` (`<Comparacao titulo="...">` + tabela Markdown), `## Diagrama`, `## Pegadinhas da prova`
   (`<Atencao>` e `<Dica>`), `## Resumo em 1 linha` (`<Resumo>`).
4. Deixe linha em branco entre a tag do componente e listas/tabelas dentro dela.
5. **Por enquanto, conteúdo novo só em PT** (pedido do usuário em 07/12/2026, para economizar tokens): crie só o
   `<slug>.pt.mdx` e não traduza; o site mostra a versão PT com aviso no `/en`. A tradução será feita depois, em lote,
   quando o usuário pedir. Nessa hora, o `<slug>.en.mdx` segue as regras abaixo: mesmo frontmatter, mesmos `id`
   de flashcards, `topic` e `relatedServices` iguais; títulos, textos, tags, cards e diagrama em inglês. Seções em inglês:
   Definition, Explanation, When to use / When NOT to use, Comparison, Diagram, Exam traps, One-line summary.
   No `.en.mdx` o diagrama vai num bloco ` ```mermaid ` só.

### Glossário (termos explicados)

- Siglas e termos técnicos (HPC, ETL, IOPS, CIDR, Parquet…) ficam em `content/_glossario.json` (`match`, `name`, `pt`, `en`).
  Na página (plugin `lib/rehype-glossary.ts`) e nos flashcards (`GlossaryText`), a **primeira** ocorrência de cada termo
  ganha sublinhado pontilhado; passar o mouse ou tocar abre um balão com o que é (`components/Term.tsx`).
- Termo novo que o usuário não conhece → adicione no JSON (explicação curta, PT e EN). Não marque nada à mão no MDX.

### Marca-texto

- `==trecho==` (sintaxe do Obsidian) vira marca-texto nas **páginas** (`lib/rehype-marks.ts`).
  Use pouco: o número ou a regra que mais cai na prova, nunca parágrafos inteiros.
- **Flashcards não têm marca-texto** (o usuário testou e não gostou, 06/12/2026). Não use `==` nos cards.

### Desenhos e animações próprios (preferidos pelo usuário)

- O usuário prefere desenhos em SVG feitos sob medida e **animações** que explicam o conceito, em vez de Mermaid
  quando o assunto é físico/visual (racks, instâncias, uma ENI mudando de instância).
- Ficam em `components/mdx/` e entram no MDX sem atributos: `<FluxoSG />`, `<PlacementGroups />`, `<PartitionFalha />`,
  `<EniFailover />` (animado), `<EniDuasRedes />`, `<StatefulStateless />` (animado), `<VpcArquitetura />`
  (animado), `<S3Chaves />`, `<S3Lifecycle />` (animado), `<RdsRestaurante />` (vídeo em 4 cenas, com pausar/recomeçar). Registre em `components/mdx/index.tsx`.
- Regras: cores só com variáveis do tema (`var(--lilac)` etc.), textos PT/EN no próprio componente, animação só em CSS
  (globals.css) com `prefers-reduced-motion` mostrando o estado final, e texto legível a 375px (viewBox estreito, ~400).

### Diagramas (Mermaid)

- Sempre em **dois blocos**: ` ```mermaid-pt ` e ` ```mermaid-en `. A página mostra o do idioma atual, mesmo quando o
  texto ainda não tem tradução. (` ```mermaid ` sem sufixo aparece nos dois; use só em arquivo `.en.mdx`.)
- Prefira `flowchart LR` ou `TD`, rótulos curtos, nós arredondados `([...])` para início/fim, `{...}` para decisão,
  `[(...)]` para armazenamento, `subgraph X["Nome"]` para região/subnet.
- Cores com classes prontas (o tema injeta as definições): `:::azul` (informação), `:::menta` (ok/permitido),
  `:::coral` (negado/erro), `:::amarelo` (decisão/atenção), `:::lilas` (serviço intermediário), `:::cinza` (neutro),
  `:::destaque` (o ponto principal). Não use `classDef` próprio nem cores hexadecimais no conteúdo.

### Flashcards

- No frontmatter (`flashcards:`), **8 a 12 por conceito**, cobrindo o que mais cai na prova.
- **Só o que a SAA-C03 cobra** (revisão de 01/12/2026, pedido do usuário). Prefira cenário de prova
  (“X precisa de Y, o que usar?”) e decisão entre serviços. **Não crie cards de**: comandos de CLI e passos de console;
  limites numéricos que a prova não cobra (regras por SG/NACL, numeração da NACL, /tmp, tamanho de pacote, layers,
  velocidade de escala, cotas do SNS); perguntas de qual número de porta; recursos recém-lançados que ainda não caem;
  teoria de redes que não é AWS. Esse conteúdo pode ficar no texto da página. Não repita o mesmo card em dois conceitos.
- **Menos e melhores** (pedido de 20/12/2026: “não vou ter tempo de ler todos”). Cada regra é ensinada por **um** card só,
  no site inteiro. Antes de criar um card, procure (`grep` em `content/`) se o assunto já existe; se existir, melhore
  aquele em vez de criar outro. Card de “o que é X” sem cenário não entra (a definição fica na página).
  Ex.: a regra de entrada/saída do SG fica só em `sg-entrada-vs-saida`; o 3 camadas ALB → EC2 → banco, só em `sg-camadas`.
  Card de 1 idioma apagado → apague o mesmo `id` no outro idioma.
- **Didático**: a resposta ensina a regra (o “como decidir”), não só o caso. Use macete quando ajudar.
- Questões de simulado que o usuário trouxer viram card de cenário + `<Atencao>` explicando por que as outras
  alternativas estão erradas (ex.: instance store vs EBS vs EFS).
- `id` em kebab-case com prefixo do conceito (`s3sec-sse-kms`). **Nunca mude um id** depois de publicado: é a chave do progresso.
- `front`: uma pergunta curta e direta, muitas vezes como cenário de prova (“Outra conta precisa ler um bucket. O que configurar?”).
- `back`: a resposta em 1–2 frases. `why` (opcional): o porquê ou a pegadinha.
- `code` (opcional, bloco YAML `|`): exemplo curto em JSON/CLI mostrado no verso em fonte de código (ex.: uma policy).
  Linhas curtas (até ~40 caracteres) para caber no celular.
- Conteúdo tecnicamente correto e atual (números, limites, padrões da AWS). Na dúvida, não invente: deixe de fora.
- Escreva com suas palavras; não copie perguntas de cursos ou simulados.
- Strings com aspas ou dois-pontos no YAML vão entre aspas duplas.

### Questões de prova (`quiz:`)

- Pedido do usuário (12/12/2026): **5 questões de múltipla escolha por conceito**, no estilo da SAA-C03, além dos flashcards.
  Aparecem no fim da página (`components/concept/Quiz.tsx`, seção “Questões de prova”, também no índice lateral).
- Formato no frontmatter: `id` (prefixo do conceito + `q`, ex.: `vpcq-custo-s3`), `question`, `answer` (letra: `A`–`D`)
  e `options` (4 itens com `text` e `why`). O `why` de cada alternativa explica por que ela está certa ou errada.
- Cenário de prova com distratores plausíveis (o que “funciona, mas não é o melhor”). Varie a letra da certa.
- Mesmas restrições dos flashcards: só o que a prova cobra, nada de CLI/console/números que não caem.

### Simulados (`content/_simulados/`)

- Pedido do usuário (21/12/2026): 3 simulados com foco em passar e decorar, com o porquê do erro e o conteúdo ligado.
  Ícone de prancheta no header, ao lado dos flashcards. Rotas `/simulados/` e `/simulados/<slug>/`.
- **Dois formatos**: os Simulados 1 a 8 têm 25 questões (8 segurança, 6 resiliência, 6 performance, 5 custo). Do 9 em diante são
  **provas completas de 65 questões** (20/17/15/13), com 6 a 11 de “Quais DUAS” ou “Quais TRÊS”, domínios intercalados e 130 minutos.
- Um arquivo por prova (`<slug>.pt.md`, só frontmatter). `ok` = certas (1, 2 em “Quais DUAS” ou 3 em “Quais TRÊS”), `no` = 3 erradas, sempre `[texto, porquê]`.
  A letra da certa é sorteada no build (`lib/exam-content.ts`): não cite letras nos textos.
- `rule` = regra curta para decorar. `ref` = chave do conceito (`saa/s3/s3-classes`) ou, sem página no site, link da
  documentação da AWS. **Criou a página do assunto? Troque o `ref` para ela.** Referência errada quebra o build.
- **Nunca mude o `id`** de uma questão: a prova em andamento é salva por ele (`lib/exams.ts`). Trocou a questão por outra → `id` novo.
- **Nível da prova real** (pedido de 29/12/2026: “estão muito fáceis e não focados em eu passar”). Toda questão segue isto:
  - **Enunciado curto** (pedido de 29/12/2026: “complexos, mas sem enunciado tão grande para eu não ficar cansada”): do Simulado 6 em
    diante, 1 a 3 frases, 100 a 190 caracteres, e alternativas de uma linha (~50 caracteres, máx. 90). A dificuldade vem do raciocínio
    (causa de um erro, conta, exceção, detalhe que muda a resposta), nunca do texto comprido. Não repita regra já cobrada em outro simulado.
  - Nos Simulados 1 a 5, enunciado de 200 a 400 caracteres: uma empresa, a situação atual e **2 ou 3 restrições** (custo, RTO/RPO, prazo, “sem mudar o código”).
    Nunca “qual serviço faz X?”. O serviço certo sozinho não basta: decide-se pela **configuração** ou pela combinação.
  - Pergunta com o critério em maiúsculas quando houver: MENOR custo, MENOR esforço operacional, MENOR mudança.
  - Erradas são **arquiteturas plausíveis**: pelo menos duas usam o serviço certo com um detalhe errado ou funcionam, mas
    violam **uma** restrição. O `why` diz qual. Nada de alternativa absurda.
  - A certa não pode se entregar: as 4 com tamanho e estrutura parecidos, e a certa é a mais longa em no máximo 10 das 25.
  - Só uma resposta defensável. Confira na documentação se a errada ainda é errada (a AWS muda: réplica criptografada no RDS,
    EBS Multi-AZ, Lambda de 30 minutos). Se o número mudou, escreva a questão de modo que valha com o antigo e o novo.

### Revisão contra a documentação (agente `revisor-aws`)

- `.claude/agents/revisor-aws.md`: só lê, confere cards/questões com a documentação da AWS e devolve uma tabela
  (errado, desatualizado, repetido, fora-da-prova, pouco-didatico). Quem edita é a sessão principal.
- Para economizar tokens, rode **só quando o usuário pedir** ou logo depois de criar um conceito novo, um conceito ou
  serviço por vez (nunca o site inteiro).

## Estilo de escrita

Frases curtas, voz ativa, português claro, sem enrolação. Explique o termo técnico na primeira vez. Analogias do dia a dia.
Pegadinhas no formato “Alternativa que faz X está errada” / “Palavra-chave Y → resposta Z”.

## Design (já aprovado pelo usuário — mantenha)

- Visual “clean e fofo”: fundo branco, texto azul-marinho, Nunito (títulos) + Nunito Sans (texto), cantos bem arredondados,
  botões em pílula.
- Cores com significado fixo: **coral** = ação principal; **azul** = informação/definição; **amarelo** = analogia e marca-texto
  do resumo; **pêssego** = pegadinhas; **lilás** = dicas; **menta** = revisado/ok. Tokens em `app/globals.css`.
- Mascote: a nuvem (`components/Mascot.tsx`, SVG animado com SMIL; humores happy, sleepy, proud, curious, love).
  Estados vazios usam a nuvem dormindo; fim de sessão, orgulhosa; rodapé, apaixonada.
- Toda animação respeita `prefers-reduced-motion`.
- Modo escuro em todas as telas.
- Celular primeiro: sem rolagem horizontal, alvos de toque ≥ 44px, sem texto sobreposto por decoração.

### Preferências que o usuário já pediu (não volte atrás)

- Home: sem a frase “X cards estão esperando você”; sem cards “Continuar”/“Os que errei” na primeira visita;
  nuvens de fundo com formato de nuvem, só fora da área de texto; “Progresso por domínio” numa faixa com ondas.
- Header: ícone de notas (flashcards com contador), ícone de idioma que alterna com um clique, tema, e ⋯ com
  “Temas abordados” + “Limpar dados”. Sem exportar/importar JSON. Busca centralizada no desktop; fora da página de flashcards.
- Menu lateral e painel ⋯ **recolhidos**: só grupos aparecem; clicar mostra os tópicos; clicar no tópico mostra os conceitos.
- Flashcards no celular: abas curtas (Hoje · Revisar · Meio · Domino · Tudo), botão “Filtros” com painel de baixo, botões de
  resposta fixos no rodapé da tela.
- Três respostas (pedido de 20/12/2026, substituíram Errei/Acertei): **Preciso revisar** (1, = Errei, volta hoje),
  **Meio termo** (2, = Bom, sobe uma caixa) e **Já domino** (3, = Fácil + `mastered`: o card sai de todas as abas e
  fica só na aba “Já domino”; responder outra coisa lá traz de volta). As abas seguem as mesmas três respostas.
  Para pular sem responder: setas fora do card no desktop; arrastar o card no celular.
- Celular: sem botão “Mostrar resposta” e sem dica de arrastar embaixo do card (toque vira). Antes de virar, a barra
  tem “Anterior” e “Pular” (dá para pular sem virar); depois, as três respostas. Arrastar também pula, e um arrasto
  nunca vira o card. Na primeira visita, um tutorial explica tocar/arrastar (`saa-review:tutorial-cards:v1`).
- Painel de filtros no celular: não focar a busca ao abrir (o teclado cobria a lista); rolagem presa ao painel.
- Filtro de tema organizado como o menu: trilha › grupo › tópico (`topic`), mais o chip de conceito; sem `<select>` nativo.
- Nível por conceito (20/12/2026): **Preciso revisar** (cards voltam todo dia e vêm primeiro) · **Meio termo** (padrão)
  · **Já domino** (some de todas as abas, salvo se filtrar pelo conceito). Escolhe na página do conceito (não embaixo do card, para não confundir com as respostas);
  volta a mostrar pela faixa “N conceitos marcados como Já domino” nos flashcards. Salvo em `concepts[key].level`.
- Painel “Seu desempenho” recolhido no topo dos flashcards; selo da última resposta na frente do card;
  “Como funcionam as respostas?” abaixo do card.
- Rodapé: nuvem + “Feito com carinho por @priscilafabretecandido” (LinkedIn); no desktop numa linha só.

## Git e publicação

- Repositório próprio: `github.com/PriscilaFabreteCandido/website-resume-aws-saa`, branch `main`.
- Commit em português, no imperativo/descritivo, com uma linha de resumo e, se preciso, lista de mudanças.
  Termine com `Co-Authored-By: Claude <noreply@anthropic.com>`.
- Fluxo: build + lint ok → `git add -A` → commit → `git pull --rebase origin main` → `git push origin main`.
- Nunca suba `.env`, `node_modules`, `.next` ou `out`.
- Deploy (S3 + CloudFront com OAC, CloudFront Function para `/pasta/` → `index.html`, invalidação): ver `README.md`.
