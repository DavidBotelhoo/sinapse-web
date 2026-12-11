"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import type { AppLocale } from "@/i18n/config";

/*
 * Voz do modo Oral, toda no navegador (sem custo na API):
 * - a pergunta e o comentário do professor são lidos com `speechSynthesis`;
 * - a resposta falada vira texto com a Web Speech API (`SpeechRecognition`, com prefixo webkit no
 *   Chrome, Edge e Safari; o Firefox não tem). O texto fica editável antes de enviar, porque a
 *   transcrição erra termos técnicos.
 */

const SPEECH_LANG: Record<AppLocale, string> = {
  "pt-BR": "pt-BR",
  "es-AR": "es-AR",
  en: "en-US",
};

export function speechLang(locale: AppLocale) {
  return SPEECH_LANG[locale];
}

// O TypeScript não traz os tipos da Web Speech API de reconhecimento.
type RecognitionAlternative = { transcript: string };
type RecognitionResult = { isFinal: boolean; 0: RecognitionAlternative };
type RecognitionEvent = {
  resultIndex: number;
  results: ArrayLike<RecognitionResult>;
};
type RecognitionErrorEvent = { error: string };
type Recognition = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((e: RecognitionEvent) => void) | null;
  onerror: ((e: RecognitionErrorEvent) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
};
type RecognitionCtor = new () => Recognition;

function recognitionCtor(): RecognitionCtor | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as {
    SpeechRecognition?: RecognitionCtor;
    webkitSpeechRecognition?: RecognitionCtor;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

const noop = () => () => {};

/** Recurso do navegador: `false` no servidor, o valor real depois de hidratar. */
function useBrowserSupport(check: () => boolean) {
  return useSyncExternalStore(noop, check, () => false);
}

export type DictationError = "denied" | "failed" | null;

/**
 * Ditado: `start(onText)` chama `onText` a cada trecho confirmado; `interim` é o trecho ainda em
 * reconhecimento (para mostrar apagado). O Chrome encerra sozinho depois de um silêncio.
 */
export function useDictation(lang: string) {
  const supported = useBrowserSupport(() => recognitionCtor() !== null);
  const [listening, setListening] = useState(false);
  const [interim, setInterim] = useState("");
  const [error, setError] = useState<DictationError>(null);
  const rec = useRef<Recognition | null>(null);

  useEffect(() => () => rec.current?.abort(), []);

  const stop = useCallback(() => {
    rec.current?.stop();
  }, []);

  const start = useCallback(
    (onText: (text: string) => void) => {
      const Ctor = recognitionCtor();
      if (!Ctor) return;
      rec.current?.abort();
      const r = new Ctor();
      r.lang = lang;
      r.continuous = true;
      r.interimResults = true;
      r.onresult = (e) => {
        let pending = "";
        for (let i = e.resultIndex; i < e.results.length; i++) {
          const result = e.results[i];
          if (!result) continue;
          if (result.isFinal) onText(result[0].transcript.trim());
          else pending += result[0].transcript;
        }
        setInterim(pending.trim());
      };
      r.onerror = (e) => {
        if (e.error === "no-speech" || e.error === "aborted") return;
        setError(
          e.error === "not-allowed" || e.error === "service-not-allowed"
            ? "denied"
            : "failed",
        );
      };
      r.onend = () => {
        if (rec.current === r) rec.current = null;
        setListening(false);
        setInterim("");
      };
      rec.current = r;
      setError(null);
      setInterim("");
      try {
        r.start();
        setListening(true);
      } catch {
        setError("failed");
      }
    },
    [lang],
  );

  return { supported, listening, interim, error, start, stop };
}

// O Chrome corta falas longas (cerca de 15 s) e às vezes não termina uma fala comprida: cada fala
// do navegador vai em pedaços de até ~180 caracteres, quebrados no fim das frases. A voz da API
// aceita até 600 por pedido.
const BROWSER_CHUNK = 180;
const CLOUD_CHUNK = 500;

function chunks(text: string, size = BROWSER_CHUNK): string[] {
  const sentences =
    text
      .replace(/\s+/g, " ")
      .trim()
      .match(/[^.!?;:]+[.!?;:]*\s*/g) ?? [];
  const out: string[] = [];
  let buf = "";
  for (const raw of sentences) {
    const sentence = raw.trim();
    if (!sentence) continue;
    if (buf && buf.length + sentence.length + 1 > size) {
      out.push(buf);
      buf = "";
    }
    if (sentence.length <= size) {
      buf = buf ? `${buf} ${sentence}` : sentence;
      continue;
    }
    // Frase comprida demais: quebra nas palavras.
    for (const word of sentence.split(" ")) {
      if (buf && buf.length + word.length + 1 > size) {
        out.push(buf);
        buf = "";
      }
      buf = buf ? `${buf} ${word}` : word;
    }
  }
  if (buf) out.push(buf);
  return out;
}

// O professor é homem: vozes masculinas conhecidas de cada idioma (Edge e Windows, macOS e iOS),
// na ordem de preferência. Sem nenhuma delas, vale a primeira voz do idioma.
const MALE_VOICES: Record<string, string[]> = {
  pt: ["Antonio", "Daniel", "Eddy", "Reed", "Rocko"],
  es: ["Tomas", "Diego", "Jorge", "Alvaro", "Pablo", "Raul", "Eddy", "Reed"],
  en: ["Guy", "Andrew", "Daniel", "Alex", "Aaron", "David", "Eddy", "Reed"],
};

function pickVoice(synth: SpeechSynthesis, lang: string) {
  const voices = synth.getVoices();
  const base = lang.slice(0, 2);
  const sameLang = (v: SpeechSynthesisVoice) =>
    v.lang.replace("_", "-") === lang;
  for (const name of MALE_VOICES[base] ?? []) {
    const voice = voices.find((v) => sameLang(v) && v.name.includes(name));
    if (voice) return voice;
  }
  return (
    voices.find((v) => v.lang === lang && v.localService) ??
    voices.find((v) => v.lang === lang) ??
    voices.find((v) => v.lang.replace("_", "-").startsWith(base))
  );
}

/** Uma fala do professor e o idioma dela, que escolhe a voz. */
export type SpeechLine = { text: string; locale: AppLocale };

export type SpeakOptions = {
  /** Chamado quando começa a fala de cada item de `lines` (para o balão mostrar o que está sendo dito). */
  onLine?: (index: number) => void;
  /** Chamado ao terminar tudo, ou se não der para falar. Não é chamado ao cancelar. */
  onDone?: () => void;
  /** Tenta a voz do navegador mesmo depois de ela ter travado nesta página (o Repetir). */
  retry?: boolean;
};

/** O MP3 de uma fala, gerado na API. `null`: a API não tem voz agora (vale a do navegador). */
export type FetchAudio = (line: SpeechLine) => Promise<Blob | null>;

// Em desenvolvimento, o que a voz fez vai para o console ("[oral-voz]"), para achar problemas de
// navegador.
function debug(...args: unknown[]) {
  if (process.env.NODE_ENV !== "production")
    console.info("[oral-voz]", ...args);
}

// O Chrome e o Edge no macOS às vezes travam a voz do navegador inteiro: `speaking` fica
// verdadeiro e nenhuma fala começa, nem em outra aba, até fechar o navegador. Depois de uma falha,
// a página para de tentar sozinha (só o Repetir tenta de novo), para não esperar a cada fala.
let wedged = false;

// A API respondeu que não tem voz (sem credencial ou cota do mês gasta): até recarregar a
// página, só a voz do navegador.
let cloudOff = false;

/** Só cancela se houver algo na fila: cancelar sem nada tocando ajuda a travar o Chrome no Mac. */
function softCancel(synth: SpeechSynthesis) {
  if (synth.speaking || synth.pending) synth.cancel();
}

// Se a voz do navegador não começar nesse tempo, o motor travou (acontece no Chrome): desiste.
const START_TIMEOUT = 3000;
// Tempo máximo para a API devolver o áudio de uma fala.
const FETCH_TIMEOUT = 12_000;

// O áudio da API toca pela Web Audio: liberada uma vez num clique (prime), ela toca depois o que
// chegar da rede, inclusive no Safari do iPhone, que bloqueia som fora de um clique.
let context: AudioContext | null | undefined;
// Tudo que a API fala passa por aqui antes da saída: é dele que sai o volume para a boca do professor.
let analyser: AnalyserNode | null = null;
let samples: Float32Array<ArrayBuffer> | null = null;

function audioContext(): AudioContext | null {
  if (context !== undefined) return context;
  if (typeof window === "undefined") return null;
  const w = window as unknown as {
    AudioContext?: typeof AudioContext;
    webkitAudioContext?: typeof AudioContext;
  };
  const Ctor = w.AudioContext ?? w.webkitAudioContext;
  context = Ctor ? new Ctor() : null;
  if (context) {
    analyser = context.createAnalyser();
    analyser.fftSize = 512;
    analyser.smoothingTimeConstant = 0.5;
    analyser.connect(context.destination);
    samples = new Float32Array(analyser.fftSize);
  }
  return context;
}

/** O volume da voz da API agora, de 0 (calado) a 1. Lido a cada quadro pela boca do professor. */
export function voiceLevel(): number {
  if (!analyser || !samples) return 0;
  analyser.getFloatTimeDomainData(samples);
  let sum = 0;
  for (const v of samples) sum += v * v;
  const rms = Math.sqrt(sum / samples.length);
  // A fala fica em torno de 0,05 a 0,25 de RMS; abaixo de 0,015 é silêncio entre as palavras.
  return Math.min(1, Math.max(0, (rms - 0.015) * 5));
}

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const t = window.setTimeout(() => reject(new Error("timeout")), ms);
    promise.then(
      (v) => {
        window.clearTimeout(t);
        resolve(v);
      },
      (e: unknown) => {
        window.clearTimeout(t);
        reject(e instanceof Error ? e : new Error(String(e)));
      },
    );
  });
}

// Áudios já baixados nesta página: o Repetir e as frases repetidas não pedem de novo. Só fica o
// que deu certo; `null` (sem voz na API) e erro não são guardados.
const audioCache = new Map<string, Promise<AudioBuffer | null>>();
const AUDIO_CACHE_MAX = 80;

function cachedAudio(
  key: string,
  load: () => Promise<Blob | null>,
): Promise<AudioBuffer | null> {
  const hit = audioCache.get(key);
  if (hit) return hit;
  const ctx = audioContext();
  const pending = withTimeout(load(), FETCH_TIMEOUT).then(async (blob) => {
    if (!blob || !ctx) {
      audioCache.delete(key);
      return null;
    }
    return ctx.decodeAudioData(await blob.arrayBuffer());
  });
  pending.catch(() => audioCache.delete(key));
  audioCache.set(key, pending);
  if (audioCache.size > AUDIO_CACHE_MAX) {
    const oldest = audioCache.keys().next().value;
    if (oldest !== undefined) audioCache.delete(oldest);
  }
  return pending;
}

/**
 * O professor falando: `say(lines)` diz as falas em sequência, cortando o que estava dizendo antes.
 * Com `fetchAudio`, a voz vem da API (Google); se a API não tiver voz ou falhar, segue com a voz do
 * navegador. A do navegador só funciona depois de um clique na página e às vezes trava; aí
 * `blocked` fica verdadeiro, para a tela avisar e oferecer o Repetir. `onDone` é chamado também
 * nesse caso, para a sala não ficar parada.
 */
export function useSpeaker(fetchAudio?: FetchAudio) {
  const browserSupported = useBrowserSupport(
    () => typeof window !== "undefined" && "speechSynthesis" in window,
  );
  const cloudSupported = useBrowserSupport(
    () =>
      typeof window !== "undefined" &&
      ("AudioContext" in window || "webkitAudioContext" in window),
  );
  const supported = browserSupported || (Boolean(fetchAudio) && cloudSupported);
  // Quem está falando agora: o áudio da API (a boca segue o volume) ou a voz do navegador.
  const [voice, setVoice] = useState<"cloud" | "browser" | null>(null);
  const speaking = voice !== null;
  const [blocked, setBlocked] = useState(false);
  const run = useRef(0);
  const timer = useRef<number | undefined>(undefined);
  // Referência às falas na fila: sem ela o Chrome pode descartar a fala e nunca avisar o fim.
  const queue = useRef<SpeechSynthesisUtterance[]>([]);
  const stopAudio = useRef<(() => void) | null>(null);

  // A lista de vozes do Chrome chega depois de carregar a página; pedir uma vez já dispara a carga.
  useEffect(() => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    const synth = window.speechSynthesis;
    synth.getVoices();
    const load = () => synth.getVoices();
    synth.addEventListener?.("voiceschanged", load);
    return () => synth.removeEventListener?.("voiceschanged", load);
  }, []);

  const stopAll = useCallback(() => {
    window.clearTimeout(timer.current);
    queue.current = [];
    stopAudio.current?.();
    stopAudio.current = null;
    if ("speechSynthesis" in window) softCancel(window.speechSynthesis);
  }, []);

  const cancel = useCallback(() => {
    if (typeof window === "undefined") return;
    run.current += 1;
    stopAll();
    setVoice(null);
  }, [stopAll]);

  useEffect(() => cancel, [cancel]);

  /** Chame dentro de um clique: libera o som da API (Web Audio) para as falas seguintes. */
  const prime = useCallback(() => {
    if (!fetchAudio || cloudOff) return;
    const ctx = audioContext();
    if (!ctx || ctx.state === "running") return;
    void ctx.resume().catch(() => undefined);
    try {
      const source = ctx.createBufferSource();
      source.buffer = ctx.createBuffer(1, 1, 22_050);
      source.connect(ctx.destination);
      source.start(0);
    } catch {
      // Sem como liberar agora: a fala tenta de novo quando chegar.
    }
  }, [fetchAudio]);

  const speakBrowser = useCallback(
    (id: number, lines: SpeechLine[], opts: SpeakOptions) => {
      const parts = lines.flatMap((line, i) =>
        chunks(line.text).map((text, j) => ({
          text,
          lang: speechLang(line.locale),
          line: i,
          first: j === 0,
        })),
      );
      if (!("speechSynthesis" in window) || parts.length === 0) {
        setVoice(null);
        opts.onDone?.();
        return;
      }
      const synth = window.speechSynthesis;
      if (wedged && !opts.retry) {
        setVoice(null);
        setBlocked(true);
        opts.onDone?.();
        return;
      }
      const busy = synth.speaking || synth.pending;
      if (busy) synth.cancel();

      let started = false;
      let retried = false;

      const fail = (reason: string) => {
        if (run.current !== id) return;
        debug("navegador falhou", reason, { started, retried });
        // A voz escolhida não tocou nada: tenta de novo com a voz padrão antes de desistir.
        if (!started && !retried && reason !== "not-allowed") {
          retried = true;
          window.clearTimeout(timer.current);
          queue.current = [];
          softCancel(synth);
          timer.current = window.setTimeout(() => go(false), 150);
          return;
        }
        run.current += 1;
        window.clearTimeout(timer.current);
        queue.current = [];
        softCancel(synth);
        wedged = true;
        setVoice(null);
        setBlocked(true);
        opts.onDone?.();
      };

      const go = (chooseVoice = true) => {
        if (run.current !== id) return;
        // Vigia: cada fala da fila tem START_TIMEOUT para começar depois da anterior.
        const watch = () => {
          window.clearTimeout(timer.current);
          timer.current = window.setTimeout(
            () => fail("timeout"),
            START_TIMEOUT,
          );
        };
        debug("navegador falando", { parts: parts.length });
        queue.current = parts.map((p, k) => {
          const u = new SpeechSynthesisUtterance(p.text);
          u.lang = p.lang;
          const voice = chooseVoice ? pickVoice(synth, p.lang) : undefined;
          if (voice) u.voice = voice;
          u.onstart = () => {
            if (run.current !== id) return;
            started = true;
            wedged = false;
            window.clearTimeout(timer.current);
            setBlocked(false);
            if (p.first) opts.onLine?.(p.line);
          };
          u.onend = () => {
            if (run.current !== id) return;
            if (k < parts.length - 1) return watch();
            queue.current = [];
            setVoice(null);
            opts.onDone?.();
          };
          u.onerror = (e) => {
            if (e.error === "interrupted" || e.error === "canceled") return;
            fail(e.error);
          };
          return u;
        });
        setVoice("browser");
        for (const u of queue.current) synth.speak(u);
        // O Chrome no macOS às vezes deixa a fila pausada: retomar depois de enfileirar.
        synth.resume();
        watch();
      };

      // Falar logo depois de um cancel faz o Chrome engolir a fala nova: espera um instante.
      if (busy) timer.current = window.setTimeout(() => go(), 120);
      else go();
    },
    [],
  );

  /** Toca um áudio já decodificado; `false` se não deu para tocar (som bloqueado) ou foi cortado. */
  const playBuffer = useCallback(
    async (buffer: AudioBuffer, onStart: () => void): Promise<boolean> => {
      const ctx = audioContext();
      if (!ctx) return false;
      if (ctx.state !== "running") {
        await withTimeout(ctx.resume(), 1500).catch(() => undefined);
        // O estado muda durante o await; o TypeScript não sabe disso.
        if ((ctx.state as AudioContextState) !== "running") return false;
      }
      return new Promise<boolean>((resolve) => {
        const source = ctx.createBufferSource();
        source.buffer = buffer;
        source.connect(analyser ?? ctx.destination);
        // Se o navegador não avisar o fim (já aconteceu com o áudio em segundo plano), segue assim mesmo.
        const guard = window.setTimeout(
          () => finish(true),
          buffer.duration * 1000 + 2000,
        );
        const finish = (ok: boolean) => {
          window.clearTimeout(guard);
          source.onended = null;
          resolve(ok);
        };
        source.onended = () => {
          debug("API tocou", buffer.duration.toFixed(1), "s");
          finish(true);
        };
        stopAudio.current = () => {
          debug("API cortada");
          window.clearTimeout(guard);
          source.onended = null;
          try {
            source.stop();
          } catch {
            // Já tinha parado.
          }
          resolve(false);
        };
        source.start();
        onStart();
      });
    },
    [],
  );

  const speakCloud = useCallback(
    async (
      id: number,
      lines: SpeechLine[],
      opts: SpeakOptions,
      load: FetchAudio,
    ) => {
      const parts = lines.flatMap((line, i) =>
        chunks(line.text, CLOUD_CHUNK).map((text, j) => ({
          text,
          locale: line.locale,
          line: i,
          first: j === 0,
        })),
      );
      // Pede todos de uma vez; toca na ordem, assim que cada um chega.
      const loads = parts.map((p) =>
        cachedAudio(`${p.locale}|${p.text}`, () =>
          load({ text: p.text, locale: p.locale }),
        ),
      );
      loads.forEach((l) => l.catch(() => undefined));
      for (const [k, p] of parts.entries()) {
        let buffer: AudioBuffer | null = null;
        let failed = false;
        try {
          buffer = (await loads[k]) ?? null;
        } catch (err) {
          failed = true;
          debug("API falhou", err);
        }
        if (run.current !== id) return;
        if (!buffer && !failed) {
          cloudOff = true;
          debug(
            "API sem voz (sem credencial ou cota do mês gasta): voz do navegador",
          );
        }
        const played =
          buffer !== null &&
          (await playBuffer(buffer, () => {
            if (run.current !== id) return;
            setVoice("cloud");
            setBlocked(false);
            if (p.first) opts.onLine?.(p.line);
          }));
        if (run.current !== id) return;
        if (!played) {
          // Segue com a voz do navegador a partir desta fala.
          speakBrowser(id, lines.slice(p.line), {
            ...opts,
            onLine: (j) => opts.onLine?.(p.line + j),
          });
          return;
        }
      }
      stopAudio.current = null;
      setVoice(null);
      opts.onDone?.();
    },
    [playBuffer, speakBrowser],
  );

  const say = useCallback(
    (lines: SpeechLine[], opts: SpeakOptions = {}) => {
      if (typeof window === "undefined") return;
      const id = ++run.current;
      stopAll();
      if (!lines.some((l) => l.text.trim())) {
        setVoice(null);
        opts.onDone?.();
        return;
      }
      if (fetchAudio && !cloudOff && audioContext()) {
        debug("API falando", { lines: lines.length });
        void speakCloud(id, lines, opts, fetchAudio);
        return;
      }
      speakBrowser(id, lines, opts);
    },
    [fetchAudio, speakBrowser, speakCloud, stopAll],
  );

  return { supported, speaking, voice, blocked, say, cancel, prime };
}

const READ_ALOUD_KEY = "sn_oral_read_aloud";
const readAloudListeners = new Set<() => void>();

function subscribeReadAloud(onChange: () => void) {
  readAloudListeners.add(onChange);
  return () => readAloudListeners.delete(onChange);
}

/** "Ler em voz alta", lembrado neste navegador. Ligado por padrão. */
export function useReadAloud(): [boolean, (on: boolean) => void] {
  const on = useSyncExternalStore(
    subscribeReadAloud,
    () => window.localStorage.getItem(READ_ALOUD_KEY) !== "0",
    () => true,
  );
  const set = useCallback((next: boolean) => {
    try {
      window.localStorage.setItem(READ_ALOUD_KEY, next ? "1" : "0");
    } catch {
      // Sem armazenamento (navegação privada): a escolha não muda.
    }
    readAloudListeners.forEach((l) => l());
  }, []);
  return [on, set];
}
