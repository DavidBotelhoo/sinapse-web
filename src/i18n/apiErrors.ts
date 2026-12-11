import { isLocale, type AppLocale } from "./config";

/*
 * Erros da API no idioma da tela. A API responde sempre em português ({ code, message, fields }),
 * e em pt-BR a mensagem dela aparece como veio. Em espanhol e inglês a tradução sai daqui, do mais
 * específico para o mais geral:
 *   1. a mensagem exata da API (quando um mesmo código tem mais de uma mensagem);
 *   2. o código do erro;
 *   3. o status HTTP.
 * Nos campos (`fields`), a mensagem exata ou o padrão com número ("Use no máximo 120 caracteres.");
 * sem tradução, "Valor inválido.". Mensagem nova na API: acrescente aqui para não cair no genérico.
 */

type Translated = { "es-AR": string; en: string };
type OtherLocale = keyof Translated;

const BY_CODE: Record<string, Translated> = {
  VALIDATION_ERROR: { "es-AR": "Datos inválidos.", en: "Invalid data." },
  BAD_REQUEST: { "es-AR": "Solicitud inválida.", en: "Invalid request." },
  UNAUTHORIZED: { "es-AR": "No autenticado.", en: "Not signed in." },
  FORBIDDEN: { "es-AR": "Sin permiso.", en: "Not allowed." },
  NOT_FOUND: { "es-AR": "No se encontró.", en: "Not found." },
  CONFLICT: { "es-AR": "Conflicto.", en: "Conflict." },
  PAYLOAD_TOO_LARGE: { "es-AR": "El archivo es demasiado grande.", en: "The file is too large." },
  UNSUPPORTED_MEDIA_TYPE: { "es-AR": "Tipo de archivo no admitido.", en: "File type not supported." },
  TOO_MANY_REQUESTS: {
    "es-AR": "Demasiados intentos. Probá de nuevo en unos instantes.",
    en: "Too many requests. Try again in a moment.",
  },
  INTERNAL_ERROR: { "es-AR": "Error inesperado.", en: "Unexpected error." },
  UNKNOWN: { "es-AR": "Error inesperado.", en: "Unexpected error." },

  CSRF_FORBIDDEN: { "es-AR": "Origen no autorizado.", en: "Origin not allowed." },
  INVALID_CREDENTIALS: { "es-AR": "El email o la contraseña no coinciden.", en: "Email or password doesn't match." },
  EMAIL_ALREADY_REGISTERED: {
    "es-AR": "Ese email ya tiene una cuenta. Ingresá o recuperá la contraseña.",
    en: "That email already has an account. Sign in or reset your password.",
  },
  SESSION_INVALID: {
    "es-AR": "La sesión no es válida o venció. Ingresá de nuevo.",
    en: "Your session is invalid or expired. Sign in again.",
  },
  INVALID_RESET_TOKEN: {
    "es-AR": "Este enlace venció o ya se usó. Pedí uno nuevo.",
    en: "This link has expired or was already used. Request a new one.",
  },
  CURRENT_PASSWORD_WRONG: { "es-AR": "La contraseña actual no coincide.", en: "Your current password doesn't match." },
  NEW_PASSWORD_SAME_AS_CURRENT: {
    "es-AR": "Elegí una contraseña distinta de la actual.",
    en: "Choose a password different from your current one.",
  },
  AVATAR_TOO_LARGE: { "es-AR": "La imagen es demasiado grande.", en: "The image is too large." },
  AVATAR_FORMAT: {
    "es-AR": "No pudimos leer esa imagen. Usá JPG, PNG o WebP.",
    en: "We couldn't read that image. Use JPG, PNG or WebP.",
  },

  COURSE_NOT_FOUND: { "es-AR": "No se encontró la carrera.", en: "Course not found." },
  DECK_NOT_FOUND: { "es-AR": "No se encontró el mazo.", en: "Deck not found." },
  CARD_NOT_FOUND: { "es-AR": "No se encontró la tarjeta.", en: "Card not found." },
  CARD_IMAGE_TOO_LARGE: { "es-AR": "La imagen es demasiado grande.", en: "The image is too large." },
  CARD_IMAGE_FORMAT: {
    "es-AR": "No pudimos leer esa imagen. Usá JPG, PNG o WebP.",
    en: "We couldn't read that image. Use JPG, PNG or WebP.",
  },
  CARD_IMAGE_NOT_FOUND: { "es-AR": "No se encontró la imagen. Subila de nuevo.", en: "Image not found. Upload it again." },
  CARD_IMAGE_IN_USE: {
    "es-AR": "Esa imagen ya está en otra tarjeta. Subila de nuevo.",
    en: "That image is already on another card. Upload it again.",
  },

  IMPORT_NOT_FOUND: { "es-AR": "No se encontró la importación.", en: "Import not found." },
  IMPORT_NOT_READY: { "es-AR": "La importación todavía no está lista.", en: "The import isn't ready yet." },
  IMPORT_ALREADY_USED: {
    "es-AR": "Ese archivo ya se convirtió en tarjetas. Subilo de nuevo para importarlo otra vez.",
    en: "That file was already turned into cards. Upload it again to import it once more.",
  },

  STUDY_SESSION_NOT_FOUND: { "es-AR": "No se encontró la sesión.", en: "Session not found." },
  STUDY_SESSION_FINISHED: { "es-AR": "Esa sesión ya terminó.", en: "That session has already ended." },
  CARD_NOT_IN_SESSION: { "es-AR": "Esa tarjeta no es parte de la sesión.", en: "That card isn't part of the session." },
  CARD_ALREADY_REVIEWED: {
    "es-AR": "Esa tarjeta ya se evaluó en esta sesión.",
    en: "That card was already rated in this session.",
  },
  NOTHING_TO_STUDY: {
    "es-AR": "No hay nada para estudiar ahora en esta selección. Las tarjetas están al día.",
    en: "Nothing to study right now in this selection. Your cards are up to date.",
  },

  ORAL_SET_NOT_FOUND: { "es-AR": "No se encontró el conjunto de preguntas.", en: "Question set not found." },
  ORAL_SESSION_NOT_FOUND: { "es-AR": "No se encontró la ronda del oral.", en: "Oral round not found." },
  ORAL_ATTEMPT_NOT_FOUND: { "es-AR": "No se encontró la respuesta.", en: "Answer not found." },
  ORAL_NO_QUESTIONS: { "es-AR": "Ese tema no tiene preguntas.", en: "That topic has no questions." },
  ORAL_QUESTION_NOT_IN_SESSION: {
    "es-AR": "Esa pregunta no es de esta ronda.",
    en: "That question isn't part of this round.",
  },
  ORAL_ALREADY_ANSWERED: {
    "es-AR": "Ya respondiste esa pregunta en esta ronda.",
    en: "You already answered that question in this round.",
  },
  ORAL_ALREADY_DISPUTED: { "es-AR": "Esa corrección ya fue revisada.", en: "That grade has already been reviewed." },
  ORAL_DISPUTE_LIMIT: {
    "es-AR": "Ya usaste las revisiones de hoy. Mañana hay más.",
    en: "You've used today's reviews. More tomorrow.",
  },
  ORAL_GRADER_UNAVAILABLE: {
    "es-AR": "No pudimos corregir ahora. Probá de nuevo en unos instantes.",
    en: "We couldn't grade it right now. Try again in a moment.",
  },

  SUBSCRIPTION_REQUIRED: {
    "es-AR": "Suscribite a Sinapse para volver a estudiar e importar archivos. Tus mazos siguen guardados.",
    en: "Subscribe to Sinapse to study and import files again. Your decks are still saved.",
  },
  SUBSCRIPTION_ALREADY_ACTIVE: { "es-AR": "Ya tenés este plan.", en: "You're already on this plan." },
  NO_PAID_SUBSCRIPTION: {
    "es-AR": "Todavía no tenés una suscripción paga para gestionar.",
    en: "You don't have a paid subscription to manage yet.",
  },
  INVALID_WEBHOOK_SIGNATURE: { "es-AR": "Firma del webhook inválida.", en: "Invalid webhook signature." },
};

const BY_STATUS: Record<number, string> = {
  400: "BAD_REQUEST",
  401: "UNAUTHORIZED",
  403: "FORBIDDEN",
  404: "NOT_FOUND",
  409: "CONFLICT",
  413: "PAYLOAD_TOO_LARGE",
  415: "UNSUPPORTED_MEDIA_TYPE",
  429: "TOO_MANY_REQUESTS",
};

/** Mensagens da API (erro ou campo) pelo texto exato, em português. */
const BY_MESSAGE: Record<string, Translated> = {
  // Mais de uma mensagem para o mesmo código.
  "O arquivo precisa ter no máximo 20 MB.": {
    "es-AR": "El archivo tiene que pesar como máximo 20 MB.",
    en: "The file must be 20 MB or smaller.",
  },
  "Envie um arquivo.": { "es-AR": "Subí un archivo.", en: "Upload a file." },
  "Use PDF ou Word (.pdf ou .docx).": { "es-AR": "Usá PDF o Word (.pdf o .docx).", en: "Use PDF or Word (.pdf or .docx)." },
  "A imagem precisa ter no máximo 5 MB.": {
    "es-AR": "La imagen tiene que pesar como máximo 5 MB.",
    en: "The image must be 5 MB or smaller.",
  },
  "A imagem é grande demais. Use uma foto de até 40 megapixels.": {
    "es-AR": "La imagen es demasiado grande. Usá una foto de hasta 40 megapíxeles.",
    en: "The image is too large. Use a photo of up to 40 megapixels.",
  },
  "A imagem precisa ter no máximo 10 MB.": {
    "es-AR": "La imagen tiene que pesar como máximo 10 MB.",
    en: "The image must be 10 MB or smaller.",
  },
  "A imagem é grande demais. Use uma de até 40 megapixels.": {
    "es-AR": "La imagen es demasiado grande. Usá una de hasta 40 megapíxeles.",
    en: "The image is too large. Use one of up to 40 megapixels.",
  },
  "Envie uma imagem.": { "es-AR": "Subí una imagen.", en: "Upload an image." },
  "Use JPG, PNG ou WebP.": { "es-AR": "Usá JPG, PNG o WebP.", en: "Use JPG, PNG or WebP." },
  "Esse arquivo já foi usado.": {
    "es-AR": "Ese archivo ya se usó. Subilo de nuevo.",
    en: "That file was already used. Upload it again.",
  },
  "Informe ao menos um ponto-chave.": { "es-AR": "Poné al menos un punto clave.", en: "Add at least one key point." },
  "Adicione ao menos uma pergunta.": { "es-AR": "Agregá al menos una pregunta.", en: "Add at least one question." },
  "Responda a pergunta.": { "es-AR": "Respondé la pregunta.", en: "Answer the question." },
  "Nenhum par para importar.": { "es-AR": "No hay nada para importar.", en: "Nothing to import." },
  "Matéria inválida para o curso.": { "es-AR": "Materia inválida para la carrera.", en: "Invalid subject for the course." },
  "Sua conta tem acesso vitalício. Não precisa assinar.": {
    "es-AR": "Tu cuenta tiene acceso de por vida. No hace falta suscribirte.",
    en: "Your account has lifetime access. No need to subscribe.",
  },
  "Você já assina este plano. Atualize o cartão em Gerenciar assinatura.": {
    "es-AR": "Ya tenés este plan. Actualizá la tarjeta en Gestionar suscripción.",
    en: "You're already on this plan. Update your card in Manage subscription.",
  },
  "Origem não autorizada.": { "es-AR": "Origen no autorizado.", en: "Origin not allowed." },

  // Campos.
  "Cursor inválido. Recarregue a lista.": { "es-AR": "Recargá la lista.", en: "Reload the list." },
  "Cursor inválido para esta ordem. Recarregue a lista.": { "es-AR": "Recargá la lista.", en: "Reload the list." },
  "Identificador inválido.": { "es-AR": "Identificador inválido.", en: "Invalid identifier." },
  "Use um número inteiro.": { "es-AR": "Usá un número entero.", en: "Use a whole number." },
  "Escolha um dia dentro da agenda.": { "es-AR": "Elegí un día dentro de la agenda.", en: "Choose a day within the schedule." },
  "A revisão de hoje usa todos os decks; não envie deckIds nem subjectIds.": {
    "es-AR": "El repaso de hoy usa todos los mazos.",
    en: "Today's review uses every deck.",
  },
  "Escolha ao menos um deck ou uma matéria.": {
    "es-AR": "Elegí al menos un mazo o una materia.",
    en: "Choose at least one deck or subject.",
  },
  "Campo não permitido.": { "es-AR": "Campo no permitido.", en: "Field not allowed." },
  "Campo obrigatório.": { "es-AR": "Campo obligatorio.", en: "Required field." },
  "Use um texto.": { "es-AR": "Usá un texto.", en: "Use text." },
  "Use um número.": { "es-AR": "Usá un número.", en: "Use a number." },
  "Use verdadeiro ou falso.": { "es-AR": "Usá verdadero o falso.", en: "Use true or false." },
  "Use uma lista.": { "es-AR": "Usá una lista.", en: "Use a list." },
  "Valor inválido.": { "es-AR": "Valor inválido.", en: "Invalid value." },
  "Email inválido.": { "es-AR": "Email inválido.", en: "Invalid email." },
  "Email longo demais.": { "es-AR": "El email es demasiado largo.", en: "Email is too long." },
  "Fuso horário inválido.": { "es-AR": "Zona horaria inválida.", en: "Invalid time zone." },
  "Data inválida.": { "es-AR": "Fecha inválida.", en: "Invalid date." },
  "Data inválida. Use AAAA-MM-DD.": { "es-AR": "Fecha inválida. Usá AAAA-MM-DD.", en: "Invalid date. Use YYYY-MM-DD." },
  "Formato inválido.": { "es-AR": "Formato inválido.", en: "Invalid format." },
  "Ano inválido.": { "es-AR": "Año inválido.", en: "Invalid year." },
  "Limite inválido.": { "es-AR": "Límite inválido.", en: "Invalid limit." },
  "Senha longa demais.": { "es-AR": "La contraseña es demasiado larga.", en: "Password is too long." },
  "Matéria inválida.": { "es-AR": "Materia inválida.", en: "Invalid subject." },
  "Matérias inválidas.": { "es-AR": "Materias inválidas.", en: "Invalid subjects." },
  "Matérias demais.": { "es-AR": "Demasiadas materias.", en: "Too many subjects." },
  "Muitas matérias.": { "es-AR": "Demasiadas materias.", en: "Too many subjects." },
  "Informe um nome.": { "es-AR": "Ingresá un nombre.", en: "Enter a name." },
  "Informe seu nome.": { "es-AR": "Ingresá tu nombre.", en: "Enter your first name." },
  "Informe seu sobrenome.": { "es-AR": "Ingresá tu apellido.", en: "Enter your last name." },
  "Informe a pergunta.": { "es-AR": "Ingresá la pregunta.", en: "Enter the question." },
  "Informe a pergunta ou adicione uma imagem.": {
    "es-AR": "Ingresá la pregunta o agregá una imagen.",
    en: "Enter the question or add an image.",
  },
  "Imagem inválida.": { "es-AR": "Imagen inválida.", en: "Invalid image." },
  "Informe a resposta.": { "es-AR": "Ingresá la respuesta.", en: "Enter the answer." },
  "Informe uma senha.": { "es-AR": "Ingresá una contraseña.", en: "Enter a password." },
  "Informe a senha.": { "es-AR": "Ingresá la contraseña.", en: "Enter your password." },
  "Informe a senha atual.": { "es-AR": "Ingresá la contraseña actual.", en: "Enter your current password." },
  "Informe a nova senha.": { "es-AR": "Ingresá la nueva contraseña.", en: "Enter the new password." },
  "Escolha ao menos uma matéria.": { "es-AR": "Elegí al menos una materia.", en: "Choose at least one subject." },
  "Token inválido.": { "es-AR": "Enlace inválido.", en: "Invalid link." },
  "Visibilidade inválida.": { "es-AR": "Visibilidad inválida.", en: "Invalid visibility." },
  "Tempo inválido.": { "es-AR": "Tiempo inválido.", en: "Invalid time." },
  "Quantidade de dias inválida.": { "es-AR": "Cantidad de días inválida.", en: "Invalid number of days." },
  "Use no máximo 30 dias.": { "es-AR": "Usá como máximo 30 días.", en: "Use at most 30 days." },
  "Ordem inválida.": { "es-AR": "Orden inválido.", en: "Invalid order." },
  "Importação inválida.": { "es-AR": "Importación inválida.", en: "Invalid import." },
  "Tema inválido.": { "es-AR": "Tema inválido.", en: "Invalid theme." },
  "Idioma inválido.": { "es-AR": "Idioma inválido.", en: "Invalid language." },
  "Modo inválido.": { "es-AR": "Modo inválido.", en: "Invalid mode." },
  "Filtro inválido.": { "es-AR": "Filtro inválido.", en: "Invalid filter." },
  "Escopo inválido.": { "es-AR": "Alcance inválido.", en: "Invalid scope." },
  "Escolha um motivo.": { "es-AR": "Elegí un motivo.", en: "Choose a reason." },
  "Escolha o plano mensal ou anual.": { "es-AR": "Elegí el plan mensual o anual.", en: "Choose the monthly or yearly plan." },
  "Escolha 10, 20, 30 ou todos.": { "es-AR": "Elegí 10, 20, 30 o todas.", en: "Choose 10, 20, 30 or all." },
  "Detalhes inválidos.": { "es-AR": "Detalles inválidos.", en: "Invalid details." },
  "Decks inválidos.": { "es-AR": "Mazos inválidos.", en: "Invalid decks." },
  "Decks demais.": { "es-AR": "Demasiados mazos.", en: "Too many decks." },
  "Deck inválido.": { "es-AR": "Mazo inválido.", en: "Invalid deck." },
  "Card inválido.": { "es-AR": "Tarjeta inválida.", en: "Invalid card." },
  "Avaliação inválida.": { "es-AR": "Evaluación inválida.", en: "Invalid rating." },
};

/** Mensagens com o limite da regra no meio ("Use no máximo 120 caracteres."). */
const BY_PATTERN: ReadonlyArray<[RegExp, (n: string) => Translated]> = [
  [/^Use pelo menos (\d+) caracteres\.$/, (n) => ({ "es-AR": `Usá al menos ${n} caracteres.`, en: `Use at least ${n} characters.` })],
  [/^Use no máximo (\d+) caracteres\.$/, (n) => ({ "es-AR": `Usá como máximo ${n} caracteres.`, en: `Use at most ${n} characters.` })],
  [/^Use um valor a partir de (-?[\d.]+)\.$/, (n) => ({ "es-AR": `Usá un valor desde ${n}.`, en: `Use a value of ${n} or more.` })],
  [/^Use um valor de no máximo (-?[\d.]+)\.$/, (n) => ({ "es-AR": `Usá un valor de hasta ${n}.`, en: `Use a value of ${n} or less.` })],
  [/^Escolha pelo menos (\d+)\.$/, (n) => ({ "es-AR": `Elegí al menos ${n}.`, en: `Choose at least ${n}.` })],
  [/^Escolha no máximo (\d+)\.$/, (n) => ({ "es-AR": `Elegí como máximo ${n}.`, en: `Choose at most ${n}.` })],
];

function byText(message: string, locale: OtherLocale): string | undefined {
  const exact = BY_MESSAGE[message];
  if (exact) return exact[locale];
  for (const [re, make] of BY_PATTERN) {
    const m = re.exec(message);
    if (m) return make(m[1]!)[locale];
  }
  return undefined;
}

export type ApiErrorText = { message: string; fields: Record<string, string> };

/** Mensagem e campos de um erro da API no idioma dado. */
export function translateApiError(
  locale: AppLocale,
  status: number,
  body: { code: string; message: string; fields?: Record<string, string> },
): ApiErrorText {
  const fields = body.fields ?? {};
  if (locale === "pt-BR") return { message: body.message, fields };

  const generic = BY_CODE[BY_STATUS[status] ?? "UNKNOWN"] ?? BY_CODE.UNKNOWN!;
  const message = byText(body.message, locale) ?? BY_CODE[body.code]?.[locale] ?? generic[locale];
  const translatedFields = Object.fromEntries(
    Object.entries(fields).map(([k, v]) => [k, byText(v, locale) ?? BY_MESSAGE["Valor inválido."]![locale]]),
  );
  return { message, fields: translatedFields };
}

/** O idioma da página no navegador (o `lang` do <html>); no servidor, null. */
export function documentLocale(): AppLocale | null {
  if (typeof document === "undefined") return null;
  const lang = document.documentElement.lang;
  return isLocale(lang) ? lang : null;
}
