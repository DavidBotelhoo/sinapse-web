import { globalIgnores } from "eslint/config";
import nextConfig from "eslint-config-next";

const config = [
  ...nextConfig,
  // Saida do build para o Cloudflare (pnpm cf:build) e estado local do wrangler.
  globalIgnores([".open-next/**", ".wrangler/**"]),
];

export default config;
