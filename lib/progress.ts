"use client";

import { useSyncExternalStore } from "react";
import type { CardState, ConceptLevel, Progress } from "@/types/content";
import { isDue } from "@/lib/srs";

/**
 * Progresso salvo no localStorage deste navegador.
 * Toda leitura e escrita fica em try/catch: em aba anônima, com o
 * armazenamento bloqueado ou cheio, o site continua funcionando sem salvar.
 */

const STORAGE_KEY = "saa-review:progress:v1";

const EMPTY: Progress = Object.freeze({ version: 1, concepts: {}, cards: {} }) as Progress;

let cache: Progress | null = null;
const listeners = new Set<() => void>();

function emptyProgress(): Progress {
  return { version: 1, concepts: {}, cards: {} };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/**
 * Conceitos que mudaram de pasta. A chave do progresso é `<trilha>/<grupo>/<slug>` (e `...#<id>` nos cards),
 * então, ao mover um conceito, a chave antiga é trocada pela nova na leitura, sem perder o que foi estudado.
 * 2026-11-29: a SAA-C03 deixou de ser organizada por domínio e passou a ser por serviço.
 */
const KEY_MOVES: Record<string, string> = {
  // 31/12/2026: as duas páginas de ECS viraram uma só.
  "saa/containers/ecs-eks-fargate": "saa/ecs/ecs-fundamentos",
  // 23/12/2026: o SQS ganhou página própria.
  "saa/lambda/lambda-fundamentos#lambda-sqs-visibility": "saa/sqs/sqs-fundamentos#lambda-sqs-visibility",
  "saa/security/iam-fundamentos": "saa/iam/iam-fundamentos",
  "saa/security/iam-policy": "saa/iam/iam-policy",
  "saa/security/iam-roles": "saa/iam/iam-roles",
  "saa/security/role-vs-policy": "saa/iam/role-vs-policy",
  "saa/security/vpc-fundamentos": "saa/vpc/vpc-fundamentos",
  "saa/security/security-groups": "saa/vpc/security-groups",
  "saa/security/network-acl": "saa/vpc/network-acl",
  "saa/security/sg-vs-nacl": "saa/vpc/sg-vs-nacl",
  "saa/security/s3-seguranca": "saa/s3/s3-seguranca",
  "saa/resilience/ec2-auto-scaling": "saa/ec2/ec2-auto-scaling",
  "saa/resilience/elb-load-balancers": "saa/ec2/elb-load-balancers",
  "saa/resilience/s3-versionamento-replicacao": "saa/s3/s3-versionamento-replicacao",
  "saa/performance/ec2-tipos-instancia": "saa/ec2/ec2-tipos-instancia",
  "saa/performance/ec2-instancias": "saa/ec2/ec2-instancias",
  "saa/performance/ebs-volumes": "saa/ebs/ebs-volumes",
  "saa/performance/vpc-conectividade": "saa/vpc/vpc-conectividade",
  "saa/cost/ec2-compra": "saa/ec2/ec2-compra",
  "saa/cost/ec2-reserved-savings": "saa/ec2/ec2-reserved-savings",
  "saa/cost/s3-classes": "saa/s3/s3-classes",
  // Cards que mudaram de página (chave completa `conceito#id`).
  "saa/vpc/security-groups#sg-campos-regra": "saa/vpc/security-groups-exemplo#sg-campos-regra",
  "saa/vpc/security-groups#sg-cidr": "saa/vpc/security-groups-exemplo#sg-cidr",
  "saa/vpc/security-groups#sg-imutavel": "saa/vpc/security-groups-exemplo#sg-imutavel",
  // 01/12/2026: Spot ganhou página própria.
  "saa/ec2/ec2-reserved-savings#ec2spot-interrupcao": "saa/ec2/ec2-spot#ec2spot-interrupcao",
  "saa/ec2/ec2-reserved-savings#ec2spot-estrategia": "saa/ec2/ec2-spot#ec2spot-estrategia",
  "saa/ec2/ec2-reserved-savings#ec2spot-persistente": "saa/ec2/ec2-spot#ec2spot-persistente",
  // 03/12/2026: Direct Connect ganhou página própria.
  "saa/vpc/vpc-conectividade#vpcconn-dx-criptografia": "saa/vpc/direct-connect#vpcconn-dx-criptografia",
  "saa/vpc/vpc-conectividade#vpcconn-dx-backup": "saa/vpc/direct-connect#vpcconn-dx-backup",
  "saa/vpc/vpc-conectividade#vpcconn-dx-gateway": "saa/vpc/direct-connect#vpcconn-dx-gateway",
  // 03/12/2026: Hibernate ganhou página própria.
  "saa/ec2/ec2-instancias#ec2-hibernate": "saa/ec2/ec2-hibernate#ec2-hibernate",
  "saa/ec2/ec2-instancias#ec2-hib-quando": "saa/ec2/ec2-hibernate#ec2-hib-quando",
  "saa/ec2/ec2-instancias#ec2-hib-requisitos": "saa/ec2/ec2-hibernate#ec2-hib-requisitos",
  "saa/ec2/ec2-instancias#ec2-hib-habilitar-depois": "saa/ec2/ec2-hibernate#ec2-hib-habilitar-depois",
  "saa/ec2/ec2-instancias#ec2-hib-limites": "saa/ec2/ec2-hibernate#ec2-hib-limites",
  "saa/ec2/ec2-instancias#ec2-hib-cobranca": "saa/ec2/ec2-hibernate#ec2-hib-cobranca",
  // 03/12/2026: criptografia do S3 ganhou página própria.
  "saa/s3/s3-seguranca#s3sec-sse-s3": "saa/s3/s3-criptografia#s3sec-sse-s3",
  "saa/s3/s3-seguranca#s3sec-sse-kms": "saa/s3/s3-criptografia#s3sec-sse-kms",
  "saa/s3/s3-seguranca#s3sec-sse-c": "saa/s3/s3-criptografia#s3sec-sse-c",
  "saa/s3/s3-seguranca#s3sec-client-side": "saa/s3/s3-criptografia#s3sec-client-side",
  // 20/12/2026: Dedicated Hosts vs Dedicated Instances ganhou página própria.
  "saa/ec2/ec2-compra#ec2buy-dedicated-host": "saa/ec2/ec2-dedicated#ec2buy-dedicated-host",
  "saa/ec2/ec2-compra#ec2buy-dedicated-instance": "saa/ec2/ec2-dedicated#ec2buy-dedicated-instance",
  // 20/12/2026: preço, classes e lifecycle do EFS ganharam página própria.
  "saa/efs/efs-fundamentos#efs-ia-cenario": "saa/efs/efs-precos#efs-ia-cenario",
  "saa/efs/efs-fundamentos#efs-volta-standard": "saa/efs/efs-precos#efs-volta-standard",
  "saa/efs/efs-fundamentos#efs-one-zone": "saa/efs/efs-precos#efs-one-zone",
};

/** Uma troca: primeiro a chave completa (card que mudou de página), depois o conceito inteiro. */
function moveOnce(key: string): string {
  if (KEY_MOVES[key]) return KEY_MOVES[key];
  const [concept, card] = key.split("#");
  const to = KEY_MOVES[concept];
  if (!to) return key;
  return card === undefined ? to : `${to}#${card}`;
}

/** Aplica as trocas em sequência (ex.: pasta antiga → pasta nova → página nova do card). */
function movedKey(key: string): string {
  let k = key;
  for (let i = 0; i < 4; i++) {
    const next = moveOnce(k);
    if (next === k) break;
    k = next;
  }
  return k;
}

function renameKeys<T>(record: Record<string, T>): { next: Record<string, T>; changed: boolean } {
  let changed = false;
  const next: Record<string, T> = {};
  for (const [k, v] of Object.entries(record)) {
    const nk = movedKey(k);
    if (nk !== k) changed = true;
    // Se a chave nova já existe (estudado depois da mudança), ela vale mais.
    if (!(nk in next) || nk === k) next[nk] = v;
  }
  return { next, changed };
}

/** Troca as chaves de conceitos que mudaram de pasta. `changed` diz se precisa salvar de novo. */
function migrate(p: Progress): { progress: Progress; changed: boolean } {
  const concepts = renameKeys(p.concepts);
  const cards = renameKeys(p.cards);
  let lastVisited = p.lastVisited;
  let lvChanged = false;
  if (lastVisited?.path) {
    const m = /^\/([^/]+\/[^/]+\/[^/]+)\/(.*)$/.exec(lastVisited.path);
    const to = m && KEY_MOVES[m[1]];
    if (to) {
      lastVisited = { ...lastVisited, path: `/${to}/${m![2]}`, key: movedKey(lastVisited.key) };
      lvChanged = true;
    }
  }
  const changed = concepts.changed || cards.changed || lvChanged;
  return { progress: changed ? { ...p, concepts: concepts.next, cards: cards.next, lastVisited } : p, changed };
}

/** Aceita só o formato exportado por este site. */
export function parseProgress(value: unknown): Progress | null {
  if (!isRecord(value) || value.version !== 1) return null;
  if (!isRecord(value.concepts) || !isRecord(value.cards)) return null;
  const lv = value.lastVisited;
  return {
    version: 1,
    concepts: value.concepts as Progress["concepts"],
    cards: value.cards as Progress["cards"],
    lastVisited: isRecord(lv) && typeof lv.path === "string" ? (lv as Progress["lastVisited"]) : undefined,
  };
}

export function readProgress(): Progress {
  if (typeof window === "undefined") return EMPTY;
  if (cache) return cache;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? parseProgress(JSON.parse(raw)) : null;
    if (parsed) {
      const { progress, changed } = migrate(parsed);
      cache = progress;
      if (changed) window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
    } else {
      cache = emptyProgress();
    }
  } catch {
    cache = emptyProgress();
  }
  return cache;
}

export function writeProgress(next: Progress): void {
  cache = next;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Sem armazenamento disponível: o progresso vale só até fechar a aba.
  }
  listeners.forEach((l) => l());
}

export function updateProgress(fn: (current: Progress) => Progress): void {
  writeProgress(fn(readProgress()));
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY) {
      cache = null;
      listener();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

/** Progresso reativo. No HTML estático (antes de hidratar) é sempre vazio. */
export function useProgress(): Progress {
  return useSyncExternalStore(subscribe, readProgress, () => EMPTY);
}

/** Apaga todo o progresso deste navegador (revisados, flashcards e "de onde parei"). */
export function clearProgress(): void {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // sem armazenamento: basta zerar a memória
  }
  writeProgress(emptyProgress());
}

/* ---------- Nível do conceito (Preciso revisar · Meio termo · Já domino) ---------- */

export const CONCEPT_LEVELS = ["revisar", "normal", "domino"] as const;
export type LevelChoice = (typeof CONCEPT_LEVELS)[number];

/** Chave do conceito a partir da chave do card (`saa/iam/iam-roles#id` → `saa/iam/iam-roles`). */
export const conceptOfCard = (cardKey: string) => cardKey.split("#")[0];

export function conceptLevel(p: Progress, conceptKey: string): LevelChoice {
  return p.concepts[conceptKey]?.level ?? "normal";
}

/** Troca o nível sem mexer no "revisado". "normal" apaga o campo. */
export function setConceptLevel(conceptKey: string, level: LevelChoice): void {
  updateProgress((p) => {
    const concepts = { ...p.concepts };
    const entry = { ...concepts[conceptKey] };
    if (level === "normal") delete entry.level;
    else entry.level = level as ConceptLevel;
    if (Object.keys(entry).length) concepts[conceptKey] = entry;
    else delete concepts[conceptKey];
    return { ...p, concepts };
  });
}

/**
 * O card entra na "Revisão do dia"?
 * Já domino (conceito ou card) → nunca. Preciso revisar → vencido ou ainda não respondido hoje. Meio termo → só vencido.
 */
export function isDueToday(p: Progress, cardKey: string, day: string): boolean {
  const level = conceptLevel(p, conceptOfCard(cardKey));
  const st: CardState | undefined = p.cards[cardKey];
  if (level === "domino" || st?.mastered) return false;
  if (level === "revisar") return isDue(st, day) || st!.lastReviewed !== day;
  return isDue(st, day);
}
