export type Locale = "pt" | "en";
export type Localized = Record<Locale, string>;

/** Cores pastel usadas para identificar trilhas e grupos. */
export type Tone = "sky" | "coral" | "yellow" | "mint" | "lilac";

/** Uma trilha: uma certificação (SAA-C03) ou um assunto transversal (Fundamentos, Boas práticas). */
export interface Track {
  slug: string;
  order: number;
  kind: "cert" | "base" | "practices";
  code?: string;
  tone: Tone;
  name: Localized;
  description: Localized;
  groups: Group[];
  /**
   * Só na certificação: os domínios oficiais da prova (Segurança, Resiliência...).
   * Os grupos são os serviços (IAM, EC2...); o domínio de cada conceito vem do campo `domain`.
   */
  domains?: Group[];
}

/** Um grupo dentro da trilha. Na SAA-C03, cada grupo é um serviço (IAM, VPC, EC2...). */
export interface Group {
  slug: string;
  order: number;
  tone: Tone;
  name: Localized;
  longName?: Localized;
  /** Peso do domínio na prova, em %. */
  weight?: number;
}

export type ConceptStatus = "estudando" | "revisado";

export interface FlashcardInput {
  /** Identificador estável: é a chave do progresso. Não mude depois de estudar o card. */
  id: string;
  front: string;
  back: string;
  why?: string;
  /** Exemplo opcional (JSON, CLI…) mostrado no verso, em fonte de código. */
  code?: string;
}

/** Uma alternativa de uma questão de prova. */
export interface QuizOption {
  text: string;
  /** Por que esta alternativa está certa ou errada (mostrado depois de responder). */
  why?: string;
}

/** Questão de múltipla escolha no estilo da prova, mostrada no fim da página do conceito. */
export interface QuizQuestion {
  id: string;
  question: string;
  options: QuizOption[];
  /** Índice (a partir de 0) da alternativa correta. No YAML: `answer: B`. */
  answer: number;
}

/** Frontmatter de um arquivo `content/<trilha>/<grupo>/<slug>.<lang>.mdx`. */
export interface ConceptFrontmatter {
  title: string;
  /** Informativo: o grupo de verdade vem da pasta onde o arquivo está. */
  domain?: string;
  order: number;
  tags: string[];
  /** Slugs de outros conceitos (viram link) ou nomes de serviços (viram etiqueta). */
  relatedServices: string[];
  status: ConceptStatus;
  updatedAt: string;
  flashcards?: FlashcardInput[];
  /** Questões de múltipla escolha (`quiz:` no frontmatter). */
  quiz?: QuizQuestion[];
  /** Marca o conceito como exemplo, com o aviso "EXEMPLO – apagar". */
  example?: boolean;
  /**
   * Tópico dentro do grupo (ex.: "IAM", "VPC"). Conceitos com o mesmo tópico ficam
   * juntos no menu: Segurança › IAM › conceitos. Opcional.
   */
  topic?: string;
  /** Links da documentação oficial da AWS, mostrados no fim da página em “Referências da AWS”. */
  references?: Reference[];
}

export interface Reference {
  title: string;
  url: string;
}

export interface Heading {
  id: string;
  text: string;
}

export interface ConceptSummary {
  /** `<trilha>/<grupo>/<slug>`: chave do conceito no progresso. */
  key: string;
  track: string;
  group: string;
  slug: string;
  title: string;
  order: number;
  tags: string[];
  status: ConceptStatus;
  updatedAt: string;
  /** Caminho sem o idioma, ex.: `/saa/security/iam-roles/`. */
  path: string;
  /** Idioma do arquivo servido. */
  locale: Locale;
  /** true quando o idioma pedido não existe e caímos no outro. */
  isFallback: boolean;
  example: boolean;
  topic?: string;
  /** Na SAA-C03: slug do domínio oficial da prova (security, resilience, performance, cost). */
  domain?: string;
  readingMinutes: number;
  cardCount: number;
}

export interface Flashcard extends FlashcardInput {
  /** `<trilha>/<grupo>/<slug>#<id>` */
  key: string;
  conceptKey: string;
  conceptTitle: string;
  conceptPath: string;
  track: string;
  group: string;
  /** Tags do conceito: viram os temas/serviços do filtro dos flashcards. */
  tags: string[];
  /** Tópico do conceito (IAM, S3…): o segundo nível do filtro de tema. */
  topic?: string;
}

/** Uma opção do filtro de tema: um grupo (depth 0) ou um tópico dentro dele (depth 1). */
export interface ThemeOption {
  value: string;
  label: string;
  /** Nome da trilha: vira o título da seção na lista. */
  section: string;
  depth: 0 | 1;
}

/** 0 = Errei, 1 = Difícil, 2 = Bom, 3 = Fácil */
export type Rating = 0 | 1 | 2 | 3;

export interface CardState {
  /** Caixa de Leitner, de 1 a 5. */
  box: number;
  /** Data (AAAA-MM-DD) em que o card volta. */
  due: string;
  lastRating: Rating;
  lapses: number;
  reviews: number;
  lastReviewed: string;
  /** Respondido "Já domino": fica fora dos flashcards até outra resposta. */
  mastered?: boolean;
}

/**
 * Quanto a pessoa quer ver um conceito nos flashcards. Sem nível = "meio termo" (repetição espaçada normal).
 * revisar = os cards voltam todo dia e vêm primeiro · domino = os cards somem dos flashcards.
 */
export type ConceptLevel = "revisar" | "domino";

export interface Progress {
  version: 1;
  concepts: Record<string, { reviewedAt?: string; level?: ConceptLevel }>;
  cards: Record<string, CardState>;
  lastVisited?: {
    key: string;
    path: string;
    title: string;
    section?: string;
    at: string;
  };
}

export interface NavConcept {
  key: string;
  title: string;
  path: string;
  example: boolean;
}

/** Árvore usada pelo menu lateral. */
export interface NavTrack {
  slug: string;
  name: string;
  tone: Tone;
  groups: {
    slug: string;
    name: string;
    tone: Tone;
    concepts: NavConcept[];
    /** Os mesmos conceitos, agrupados por tópico (topic null = sem tópico). */
    sections: { topic: string | null; concepts: NavConcept[] }[];
  }[];
}

export interface SearchItem {
  title: string;
  tags: string[];
  path: string;
  where: string;
}

/** Alternativa de uma questão de simulado. */
export interface ExamOption {
  text: string;
  /** Por que está certa ou errada (mostrado na explicação). */
  why: string;
  correct: boolean;
}

export interface ExamQuestion {
  id: string;
  /** Domínio oficial da prova (slug de `domains` da trilha `saa`). */
  domain: string;
  /** Serviço cobrado. Só aparece depois da resposta, para não entregar a questão. */
  service: string;
  question: string;
  options: ExamOption[];
  /** Quantas alternativas marcar (1, ou 2 nas “Quais DUAS”). */
  picks: number;
  /** A regra curta para decorar. */
  rule: string;
  /** Página do site ou, quando o assunto ainda não tem página, a documentação da AWS. */
  link: { title: string; href: string; external: boolean };
}

/** Um simulado: `content/_simulados/<slug>.pt.md`. */
export interface Exam {
  slug: string;
  title: string;
  focus: string;
  questions: ExamQuestion[];
}

export interface ExamDomain {
  slug: string;
  name: string;
  tone: Tone;
  weight: number;
}
