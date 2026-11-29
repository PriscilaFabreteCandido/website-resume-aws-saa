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

## Deploy: S3 + CloudFront

### 1. Bucket S3 privado

- Crie o bucket com **Block Public Access** ligado. Não ative "Static website hosting".
- O CloudFront vai ler o bucket pelo endpoint REST, usando **Origin Access Control (OAC)**.

### 2. Distribuição CloudFront

- **Origin**: o bucket (endpoint `bucket.s3.<região>.amazonaws.com`), com um **OAC** novo (assinatura SigV4, "Sign requests").
- **Default root object**: `index.html`.
- **Viewer protocol policy**: Redirect HTTP to HTTPS.
- **Custom error responses**: 403 e 404 → `/404.html`, código de resposta 404. Com OAC, arquivo inexistente no S3 volta como 403.
- Copie a **bucket policy** que o console sugere para o OAC. Ela libera só esta distribuição:

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Sid": "AllowCloudFrontOAC",
      "Effect": "Allow",
      "Principal": { "Service": "cloudfront.amazonaws.com" },
      "Action": "s3:GetObject",
      "Resource": "arn:aws:s3:::SEU-BUCKET/*",
      "Condition": {
        "StringEquals": { "AWS:SourceArn": "arn:aws:cloudfront::SUA-CONTA:distribution/SEU-ID" }
      }
    }
  ]
}
```

### 3. CloudFront Function (pasta → index.html)

O S3 via OAC não resolve `index.html` dentro de pastas. Crie uma CloudFront Function (runtime `cloudfront-js-2.0`) e associe ao evento **Viewer request** do comportamento padrão:

```js
function handler(event) {
  var request = event.request;
  var uri = request.uri;

  // /pt/saa/ -> /pt/saa/index.html
  if (uri.endsWith('/')) {
    request.uri = uri + 'index.html';
    return request;
  }

  // /pt/saa -> 301 para /pt/saa/ (o site usa trailingSlash: true)
  var last = uri.split('/').pop();
  if (last.indexOf('.') === -1) {
    return {
      statusCode: 301,
      statusDescription: 'Moved Permanently',
      headers: { location: { value: uri + '/' } },
    };
  }

  return request;
}
```

### 4. Publicar

```bash
npm run build

# Arquivos com hash: cache longo
aws s3 sync out/ s3://SEU-BUCKET/ --delete \
  --exclude "*" --include "_next/static/*" \
  --cache-control "public,max-age=31536000,immutable"

# HTML e o resto: sempre revalidar
aws s3 sync out/ s3://SEU-BUCKET/ --delete \
  --exclude "_next/static/*" \
  --cache-control "public,max-age=0,must-revalidate"
```

### 5. Invalidar o cache

```bash
aws cloudfront create-invalidation --distribution-id SEU-ID --paths "/*"
```

O `/*` conta como um único caminho de invalidação (as primeiras 1.000 por mês são gratuitas).

---

Feito por [@priscilafabretecandido](https://www.linkedin.com/in/priscilafabretecandido/).
