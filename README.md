# Revisão SAA

Ferramenta pessoal de revisão para a **AWS Certified Solutions Architect – Associate (SAA-C03)**.
Next.js (App Router) + TypeScript + Tailwind, exportado como site **100% estático** para S3 + CloudFront.

- Conteúdo em MDX, um arquivo por conceito e idioma, organizado em trilhas: **Fundamentos**, **Boas práticas AWS** e **SAA-C03** (com os 4 domínios da prova).
- Flashcards com cartão que vira em 3D e repetição espaçada (Leitner, 5 caixas).
- PT-BR / EN por rota (`/pt/...`, `/en/...`). Sem tradução, mostra o idioma disponível com um aviso.
- Progresso salvo no `localStorage`, com a opção "Limpar dados" no menu ⋯.

## Rodar

```bash
npm install
npm run dev       # http://localhost:3000 (a raiz redireciona para /pt/)
npm run build     # gera o site estático em out/
npm run preview   # serve out/ em http://localhost:4173
```

> **Windows:** o `next build` tem um bug no Windows que grava os arquivos de prefetch em pastas em vez de nomes com ponto. O script `postbuild` (`scripts/fix-export-segments.mjs`) corrige isso sozinho depois de todo build. No Linux/macOS ele não faz nada.

## Estrutura

```
site/
├─ app/
│  ├─ layout.tsx                 html, fontes e script de tema (sem piscar)
│  ├─ page.tsx                   "/" → redireciona para /pt/ no navegador
│  └─ [lang]/
│     ├─ layout.tsx              header, menu lateral, busca, rodapé
│     ├─ page.tsx                Home: revisar hoje, continuar, trilhas, progresso
│     ├─ flashcards/page.tsx     sessão: ?modo=dia|errei|acertei|todos&grupo=...&topico=...&conceito=...
│     └─ [track]/[group]/[concept]/page.tsx
├─ components/                   layout, mdx, flashcards, home, mascote
├─ content/
│  ├─ _tracks.json               trilhas e grupos (nome, ordem, cor, peso na prova)
│  ├─ TEMPLATE.mdx               modelo para copiar
│  ├─ fundamentos/redes/
│  ├─ boas-praticas/well-architected/ e boas-praticas/seguranca/
│  └─ saa/iam/ vpc/ ec2/ ebs/ s3/  (um serviço por pasta; o domínio vem do campo `domain`)
├─ dictionaries/pt.json, en.json textos da interface
├─ lib/                          content.ts (leitura no build), mdx, srs, progress, i18n
└─ types/content.ts              Track, Group, Concept, Flashcard, Progress
```

## Adicionar um conceito

1. Copie `content/TEMPLATE.mdx` para `content/<trilha>/<grupo>/<slug>.pt.mdx`.
   Ex.: `content/saa/ec2/ec2-auto-scaling.pt.mdx` vira `/pt/saa/ec2/ec2-auto-scaling/`.
   Na SAA-C03, a pasta é o **serviço** (IAM, VPC, EC2, EBS, S3). Serviço novo: crie a pasta e adicione em `groups` da
   trilha `saa` no `_tracks.json`. Se mover um conceito de pasta, registre a troca em `KEY_MOVES` (`lib/progress.ts`).
2. Preencha o frontmatter e as seções. **Toda seção é opcional**: apague as que não usar. O índice lateral sai dos títulos `##`.
3. (Opcional) Crie `<slug>.en.mdx` com a tradução. Sem ela, `/en/...` mostra o texto em português com um aviso.
4. `npm run dev` ou `npm run build`. O conceito aparece no menu, na trilha, no grupo e na busca sem mexer em código.

### Frontmatter

| Campo             | Exemplo                       | Para quê                                                    |
| ----------------- | ----------------------------- | ----------------------------------------------------------- |
| `title`           | `"SQS vs SNS"`                | Título da página, do menu e da busca                        |
| `domain`          | `resilience`                  | SAA: domínio da prova (selo, seção “Domínios da prova”, progresso por domínio) |
| `topic`           | `IAM`                         | Fora da SAA: subgrupo no menu (opcional)                    |
| `order`           | `2`                           | Ordem dentro do grupo e do anterior/próximo                 |
| `tags`            | `[sqs, mensageria]`           | Busca                                                       |
| `relatedServices` | `[sqs, kinesis]`              | Slug de outro conceito vira link; o resto vira etiqueta     |
| `status`          | `estudando` \| `revisado`     | Selo na página (o "marcar como revisado" é o progresso local) |
| `updatedAt`       | `2026-11-28`                  | "Atualizado em"                                             |
| `flashcards`      | ver abaixo                    | Cards deste conceito                                        |
| `example`         | `true`                        | Mostra o aviso "EXEMPLO – apagar"                           |
| `references`      | lista de `title` + `url`      | “Referências da AWS” no fim da página (docs oficiais, só https) |

### Componentes MDX

| Componente                                       | Uso                                          |
| ------------------------------------------------ | -------------------------------------------- |
| `<Definicao>…</Definicao>`                       | O que é, em 2–3 frases                       |
| `<Analogia>…</Analogia>`                         | Comparação com o mundo real                  |
| `<QuandoUsar>` + `<Usar>` / `<Evitar titulo="…">` | Quando usar / quando não usar (com listas)   |
| `<Comparacao titulo="…">` + tabela Markdown      | Tabela entre serviços parecidos              |
| ` ```mermaid-pt ` + ` ```mermaid-en `             | Diagrama no idioma da página, com as cores do site (`:::azul`, `:::menta`, `:::coral`, `:::amarelo`, `:::lilas`, `:::cinza`, `:::destaque`) |
| `<Atencao>…</Atencao>`                           | Pegadinha da prova                           |
| `<Dica>…</Dica>`                                 | Palavra-chave que entrega a resposta         |
| `<Resumo>…</Resumo>`                             | Resumo em 1 linha (marca-texto)              |

Deixe uma linha em branco entre a tag e o conteúdo quando ele tiver Markdown de bloco (listas, tabelas).
Expressões JavaScript (`{...}`) ficam bloqueadas no MDX por segurança: use só texto, atributos com aspas e blocos de código.

## Flashcards

Ficam no frontmatter do próprio conceito:

```yaml
flashcards:
  - id: sqs-sns-fanout          # estável: é a chave do progresso, não mude depois
    front: "Como mandar a mesma mensagem para várias filas?"
    back: "SNS com várias filas SQS inscritas (fan-out)."
    why: "SNS é pub/sub; SQS sozinho entrega cada mensagem para um consumidor."   # opcional
    code: |                     # opcional: exemplo curto (JSON, CLI) no verso, em fonte de código
      aws sns subscribe --protocol sqs ...
```

Cada conceito tem também o `<slug>.en.mdx`, com os **mesmos `id`** de cards (o progresso vale nos dois idiomas).

- **Modos** (`/pt/flashcards/`): revisão do dia (vencidos + novos), os que errei, os que acertei e estudar tudo.
- **Respostas**: só **Errei** (volta hoje e vai para "Os que errei") e **Acertei** (sobe uma caixa: 2, 4, 8, 16 dias; vai para "Os que acertei").
  Para pular sem responder: as setas ao lado do card (desktop) ou arrastar o card para o lado (celular). A frente do card mostra a última resposta salva.
- **Seu desempenho**: painel no topo com respondidos, % de acerto, dominados (intervalo ≥ 4 dias), para hoje e uma barra por tema.
- **Filtros** (valem em qualquer modo e se combinam):
  - **Tema**: organizado como o menu "Temas abordados": trilha › grupo › tópico (o `topic` do conceito: IAM, S3, VPC…).
    O seletor tem busca e mostra quantos cards cada opção tem no modo atual.
  - **Conceito**: aparece quando você vem do botão "Estudar agora" de um conceito.
  - A URL guarda tudo: `/pt/flashcards/?modo=dia&grupo=saa/ec2`.
- **Atalhos**: clique, Espaço ou Enter vira; ← → pulam; 1 = errei, 2 = acertei.
- **Repetição espaçada (Leitner, 5 caixas; intervalos 1, 2, 4, 8, 16 dias)**:
  - Errei → volta para a caixa 1 e vence hoje
  - Acertei → sobe 1 caixa
  - (Progresso antigo com Difícil/Fácil continua valendo.)

## Trilhas e grupos

`content/_tracks.json` define nome (PT/EN), ordem, cor (`sky`, `coral`, `yellow`, `mint`, `lilac`) e, nos domínios da prova, o peso.
Uma pasta nova em `content/` (ou dentro de uma trilha) aparece mesmo sem estar no JSON, com o nome da pasta. Para adicionar outra certificação no futuro, crie uma trilha com `"kind": "cert"`.

## Progresso

Fica em `localStorage` (`saa-review:progress:v1`): conceitos revisados, estado de cada card e "de onde parei".
É só deste navegador. Para recomeçar do zero, use **Limpar dados** no fim do menu ⋯ do header.

## Deploy: GitHub Actions → S3 + CloudFront

```
git push na main → GitHub Actions (lint + build) → S3 privado → CloudFront → https://xxxx.cloudfront.net
```

- `infra/aws.yml`: CloudFormation que cria o bucket privado, o CloudFront (OAC + função que resolve `index.html`),
  a role do GitHub (OIDC, sem chave de acesso) e um alerta de gasto por e-mail.
- `.github/workflows/deploy.yml`: em pull request só testa; na `main` testa e publica.

### Passo a passo (só na primeira vez)

Comandos para o PowerShell, dentro da pasta `site`.

**1. Entrar na AWS** (abre o navegador; use um usuário administrador, de preferência não o root):

```powershell
aws login --region us-east-2
```

**2. Criar tudo na AWS** (troque o e-mail; leva uns minutos):

```powershell
aws cloudformation deploy --region us-east-2 --stack-name revisao-saa --template-file infra/aws.yml --capabilities CAPABILITY_IAM --parameter-overrides EmailAlerta=SEU-EMAIL
```

Se a conta já tiver o provedor OIDC do GitHub, acrescente `CriarProvedorGitHub=nao` no fim.

**3. Ver os valores criados:**

```powershell
aws cloudformation describe-stacks --region us-east-2 --stack-name revisao-saa --query "Stacks[0].Outputs[].[Description,OutputValue]" --output table
```

**4. Cadastrar no GitHub**: repositório → **Settings → Secrets and variables → Actions → aba Variables →
New repository variable**. Crie `S3_BUCKET`, `CLOUDFRONT_ID` e `AWS_ROLE_ARN` com os valores do passo 3.
Não são senhas: a role só aceita a branch `main` deste repositório.

**5. Publicar**: faça commit e `git push origin main`. Acompanhe na aba **Actions**; quando o job `deploy` ficar verde,
abra o `SiteUrl` do passo 3. Daí em diante, todo push na `main` publica sozinho.

### Custo

- **CloudFront**: 1 TB de tráfego, 10 milhões de requisições e 2 milhões de execuções da função por mês, grátis sempre.
  As primeiras 1.000 invalidações por mês também (cada deploy usa 1).
- **S3**: não é grátis para sempre. São ~125 MB guardados e ~1.400 arquivos enviados por deploy: menos de
  US$ 0,01 por mês guardado e cerca de US$ 0,01 por deploy. Os créditos ou o nível gratuito da conta, se ativos, cobrem isso.
- **GitHub Actions**: grátis em repositório público.
- O alerta avisa por e-mail se o gasto passar de US$ 0,01 no mês. Ele **avisa, não bloqueia**.
- Não ative o **WAF** pago no console do CloudFront nem registre domínio: esses cobram.

### Se der erro

| Erro | Causa provável |
| ---- | -------------- |
| `Not authorized to perform sts:AssumeRoleWithWebIdentity` | `AWS_ROLE_ARN` errado, ou o repositório foi renomeado/transferido (atualize `GitHubSub` em `infra/aws.yml`) |
| `explicit deny in a service control policy` | Região errada: esta conta só libera a `us-east-2` (Ohio). Confira o `--region us-east-2` |
| `Your account must be verified before you can add new CloudFront resources` | Conta nova: peça a liberação ao suporte da AWS (caso gratuito de "Account and billing") e refaça o passo 2 depois |
| Stack em `ROLLBACK_COMPLETE` | A criação falhou e foi desfeita. Apague a stack (`delete-stack`, abaixo) antes de repetir o passo 2 |
| Job `deploy` aparece como *skipped* | Falta a variável `AWS_ROLE_ARN`. Cadastre e use **Re-run all jobs** |
| `EntityAlreadyExists` ou "already exists" no provedor OIDC | Apague a stack que falhou e refaça o passo 2 com `CriarProvedorGitHub=nao` |

### Apagar tudo

Troque `SEU-BUCKET` pelo valor do passo 3. **Não dá para desfazer** (o código continua no GitHub).

```powershell
aws s3 rm s3://SEU-BUCKET --recursive
```

```powershell
aws cloudformation delete-stack --region us-east-2 --stack-name revisao-saa
```

---

Feito por [@priscilafabretecandido](https://www.linkedin.com/in/priscilafabretecandido/).
