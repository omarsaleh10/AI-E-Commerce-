import { z } from "zod";

/**
 * Query embeddings for vector search.
 *
 * Local Transformers.js hangs on Vercel (native onnxruntime-node + ~25 MB model).
 * Production therefore prefers the Hugging Face Inference API (same MiniLM-L6
 * space as the seeded vectors) and never loads the ONNX runtime there.
 *
 * Deliberately free of `server-only` so `scripts/seed.ts` can reuse it.
 */
export const EMBEDDING_MODEL = "onnx-community/all-MiniLM-L6-v2-ONNX";
export const HF_EMBEDDING_MODEL = "sentence-transformers/all-MiniLM-L6-v2";
export const EMBEDDING_DIMENSIONS = 384;

const cache = new Map<string, number[]>();
const CACHE_LIMIT = 200;

let extractorPromise: Promise<Extractor> | undefined;

type Extractor = (
  texts: string[],
  options: { pooling: "mean"; normalize: boolean },
) => Promise<{ tolist: () => unknown }>;

function onVercel(): boolean {
  return process.env.VERCEL === "1";
}

function huggingFaceToken(): string | undefined {
  const token =
    process.env.HF_TOKEN ?? process.env.HUGGINGFACE_API_KEY ?? undefined;
  if (token === undefined || token.length === 0) return undefined;
  return token;
}

/** True when a query embedding can be produced without hanging the serverless runtime. */
export function canAttemptQueryEmbed(): boolean {
  if (huggingFaceToken() !== undefined) return true;
  return !onVercel();
}

function l2Normalize(vector: number[]): number[] {
  let sumSquares = 0;
  for (const value of vector) sumSquares += value * value;
  const norm = Math.sqrt(sumSquares);
  if (norm === 0) return vector;
  return vector.map((value) => value / norm);
}

function remember(text: string, vector: number[]): number[] {
  if (cache.size >= CACHE_LIMIT) {
    const oldest = cache.keys().next().value;
    if (oldest !== undefined) cache.delete(oldest);
  }
  cache.set(text, vector);
  return vector;
}

function asVector(value: unknown): number[] | null {
  if (!Array.isArray(value) || value.length !== EMBEDDING_DIMENSIONS) {
    return null;
  }
  if (!value.every((item) => typeof item === "number" && Number.isFinite(item))) {
    return null;
  }
  return value;
}

function meanPool(tokens: readonly number[][]): number[] {
  const acc = Array.from({ length: EMBEDDING_DIMENSIONS }, () => 0);
  for (const token of tokens) {
    for (let index = 0; index < EMBEDDING_DIMENSIONS; index += 1) {
      acc[index] = (acc[index] ?? 0) + (token[index] ?? 0);
    }
  }
  const count = tokens.length || 1;
  return acc.map((value) => value / count);
}

function parseHfEmbeddings(raw: unknown, expected: number): number[][] | null {
  const single = asVector(raw);
  if (single && expected === 1) return [l2Normalize(single)];

  if (!Array.isArray(raw) || raw.length === 0) return null;

  const firstVector = asVector(raw[0]);
  if (firstVector) {
    if (raw.length === expected) {
      const vectors = raw.map(asVector);
      if (vectors.every((vector) => vector !== null)) {
        return vectors.map((vector) => l2Normalize(vector));
      }
    }
    if (expected === 1) {
      const tokens = raw.map(asVector);
      if (tokens.every((token) => token !== null)) {
        return [l2Normalize(meanPool(tokens))];
      }
    }
  }

  if (raw.length !== expected) return null;

  const pooled: number[][] = [];
  for (const item of raw) {
    const vector = asVector(item);
    if (vector) {
      pooled.push(l2Normalize(vector));
      continue;
    }
    if (!Array.isArray(item)) return null;
    const tokens = item.map(asVector);
    if (!tokens.every((token) => token !== null)) return null;
    pooled.push(l2Normalize(meanPool(tokens)));
  }
  return pooled;
}

async function embedViaHuggingFace(
  texts: readonly string[],
): Promise<number[][] | null> {
  const token = huggingFaceToken();
  if (token === undefined) return null;

  try {
    const response = await fetch(
      `https://router.huggingface.co/hf-inference/models/${HF_EMBEDDING_MODEL}/pipeline/feature-extraction`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          inputs: texts.length === 1 ? texts[0] : [...texts],
          options: { wait_for_model: true },
        }),
        signal: AbortSignal.timeout(8_000),
      },
    );

    if (!response.ok) return null;

    return parseHfEmbeddings(await response.json(), texts.length);
  } catch {
    return null;
  }
}

function getExtractor(): Promise<Extractor> {
  extractorPromise ??= (async () => {
    const { pipeline } = await import("@huggingface/transformers");
    return pipeline("feature-extraction", EMBEDDING_MODEL) as Promise<Extractor>;
  })();
  return extractorPromise;
}

async function embedViaTransformers(texts: readonly string[]): Promise<number[][]> {
  const extractor = await getExtractor();
  const output = await extractor([...texts], {
    pooling: "mean",
    normalize: true,
  });
  return z
    .array(z.array(z.number()).length(EMBEDDING_DIMENSIONS))
    .parse(output.tolist());
}

/**
 * Mean-pooled, L2-normalised embeddings. Normalising here is what makes cosine
 * distance in `match_products` equivalent to a dot product.
 */
export async function embedAll(
  texts: readonly string[],
): Promise<number[][]> {
  if (texts.length === 0) return [];

  const missing = texts.filter((text) => !cache.has(text));
  if (missing.length === 0) {
    return texts.map((text) => cache.get(text)!);
  }

  let computed: number[][] | null = await embedViaHuggingFace(missing);

  if (computed === null && !onVercel()) {
    computed = await embedViaTransformers(missing);
  }

  if (computed === null || computed.length !== missing.length) {
    throw new Error(
      "Could not embed text. On Vercel, set HF_TOKEN (Hugging Face) so search does not load onnxruntime-node, or rely on keyword fallback.",
    );
  }

  missing.forEach((text, index) => {
    const vector = computed[index];
    if (vector) remember(text, vector);
  });

  return texts.map((text) => {
    const vector = cache.get(text);
    if (!vector) {
      throw new Error(`Embedding model returned no vector for: ${text}`);
    }
    return vector;
  });
}

export async function embed(text: string): Promise<number[]> {
  const [vector] = await embedAll([text]);

  if (!vector) {
    throw new Error(`Embedding model returned no vector for: ${text}`);
  }

  return vector;
}

/** Returns null instead of throwing when the serverless embedder is unavailable. */
export async function tryEmbed(text: string): Promise<number[] | null> {
  const cached = cache.get(text);
  if (cached) return cached;

  try {
    return await embed(text);
  } catch {
    return null;
  }
}

/**
 * Batch form of `tryEmbed`.
 *
 * Hugging Face throttles concurrent requests hard — three parallel calls take
 * ~15s each, while the same three inputs in one request take ~2s — so anything
 * embedding more than one string must come through here.
 */
export async function tryEmbedAll(
  texts: readonly string[],
): Promise<number[][] | null> {
  try {
    return await embedAll(texts);
  } catch {
    return null;
  }
}
