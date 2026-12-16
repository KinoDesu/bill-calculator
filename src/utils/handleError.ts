import { showToast } from "@/components/CustomToast";
import ErrorEnum from "@/constants/errorEnum";
import { ApiException } from "@/exceptions/ApiException";
import { toApiException } from "@/services/api";

export const DEFAULT_ERROR_MESSAGE = "Algo deu errado. Tente novamente.";

const DEDUPE_WINDOW_MS = 1500;
let lastToast = { text: "", at: 0 };

/**
 * Mostra um toast para o erro capturado.
 *
 * - `context` diz o que o app estava tentando fazer ("Não foi possível criar a mesa").
 *   Sempre que possível, informe-o: é ele que evita mensagens genéricas.
 * - Erros da API trazem a causa (sem conexão, tempo esgotado, mensagem do servidor).
 * - Qualquer outro erro (bug, exceção do JS) não vaza texto técnico para o usuário;
 *   fica apenas no console em desenvolvimento.
 */
export function handleError(error: unknown, context?: string) {
    if (__DEV__) {
        console.warn(`[handleError] ${context ?? ""}`, error);
    }

    const apiError = error instanceof ApiException ? error : null;

    const cause = apiError?.message;
    const text = context
        ? cause
            ? `${context}. ${cause}`
            : `${context}.`
        : cause ?? DEFAULT_ERROR_MESSAGE;

    const level = ErrorEnum[apiError?.level ?? "ERROR"];

    // Evita empilhar o mesmo aviso quando várias chamadas falham juntas.
    const now = Date.now();
    if (text === lastToast.text && now - lastToast.at < DEDUPE_WINDOW_MS) {
        return;
    }
    lastToast = { text, at: now };

    showToast(level.toastType, level.description, text);
}

/** Converte qualquer erro numa ApiException (útil para checar `status`, `kind`...). */
export function asApiException(error: unknown): ApiException | null {
    if (error instanceof ApiException) {
        return error;
    }

    const converted = toApiException(error);

    return converted.kind === "unknown" ? null : converted;
}
