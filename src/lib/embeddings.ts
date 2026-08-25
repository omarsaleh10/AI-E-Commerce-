import { pipeline } from "@huggingface/transformers";
import { z } from "zod";

/**
 * Local sentence embeddings via Transformers.js. No API key and no quota, at
 * the cost of a one-off model download (~25MB) on the first call per process.
 *
 * Deliberately free of `server-only` and of any Next.js import so that
 * `scripts/seed.ts` can reuse it under plain Node.
 */
export const EMBEDDING_MODEL = "onnx-community/all-MiniLM-L6-v2-ONNX";
export const EMBEDDING_DIMENSIONS = 384;

function createExtractor() {
  return pipeline("feature-extraction", EMBEDDING_MODEL);
}

let extractorPromise: ReturnType<typeof createExtractor> | undefined;

/** Memoised so the model is loaded and warmed exactly once per process. */
function getExtractor(): ReturnType<typeof createExtractor> {
  extractorPromise ??= createExtractor();
  return extractorPromise;
}

/** `Tensor.tolist()` is typed as `any[]`, so validate the shape at the boundary. */
const embeddingMatrixSchema = z.array(
  z.array(z.number()).length(EMBEDDING_DIMENSIONS),
);

/**
 * Mean-pooled, L2-normalised embeddings. Normalising here is what makes cosine
 * distance in `match_products` equivalent to a dot product.
 */
export async function embedAll(
  texts: readonly string[],
): Promise<number[][]> {
  if (texts.length === 0) return [];

  const extractor = await getExtractor();
  const output = await extractor([...texts], {
    pooling: "mean",
    normalize: true,
  });

  return embeddingMatrixSchema.parse(output.tolist());
}

export async function embed(text: string): Promise<number[]> {
  const [vector] = await embedAll([text]);

  if (!vector) {
    throw new Error(`Embedding model returned no vector for: ${text}`);
  }

  return vector;
}
