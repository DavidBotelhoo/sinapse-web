import { defineCloudflareConfig } from "@opennextjs/cloudflare";
import r2IncrementalCache from "@opennextjs/cloudflare/overrides/incremental-cache/r2-incremental-cache";
import doQueue from "@opennextjs/cloudflare/overrides/queue/do-queue";

// Cache do Next no Cloudflare Workers (bindings em wrangler.jsonc).
// - R2: as paginas prontas (a landing, revalidada a cada 5 min) e os fetch com `next.revalidate`
//   (os precos de /billing/plans).
// - Fila em Durable Object: quem chega depois dos 5 min recebe a versao guardada, e a pagina e
//   refeita em segundo plano, uma vez so.
// O app nao usa revalidateTag nem revalidatePath, entao nao precisa de cache de tags.
export default defineCloudflareConfig({
  incrementalCache: r2IncrementalCache,
  queue: doQueue,
});
