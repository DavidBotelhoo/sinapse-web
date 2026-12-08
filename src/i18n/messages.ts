import type ptBR from "./messages/pt-BR.json";
import type { AppLocale } from "./config";

export type Messages = typeof ptBR;

// O tipo de cada import confere que es-AR e en têm todas as chaves do pt-BR.
const loaders: Record<AppLocale, () => Promise<Messages>> = {
  "pt-BR": () => import("./messages/pt-BR.json").then((m) => m.default),
  "es-AR": () => import("./messages/es-AR.json").then((m) => m.default),
  en: () => import("./messages/en.json").then((m) => m.default),
};

export function loadMessages(locale: AppLocale): Promise<Messages> {
  return loaders[locale]();
}
