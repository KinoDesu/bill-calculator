import { ApiError, ErrorLevel } from "@/models/ErrorResponse";

/**
 * Origem da falha:
 * - network: a requisição não chegou ao servidor (sem internet, servidor fora do ar)
 * - timeout: o servidor demorou demais para responder
 * - http: o servidor respondeu com um status de erro
 * - unknown: qualquer outra falha
 */
export type ApiExceptionKind = "network" | "timeout" | "http" | "unknown";

type ApiExceptionParams = {
    kind: ApiExceptionKind;
    /** Mensagem já pronta para ser exibida ao usuário. */
    message: string;
    status?: number;
    errors?: ApiError[];
    level?: ErrorLevel;
    originalError?: unknown;
};

export class ApiException extends Error {
    public readonly kind: ApiExceptionKind;
    public readonly status?: number;
    public readonly errors: ApiError[];
    public readonly level: ErrorLevel;
    public readonly originalError?: unknown;

    constructor({
        kind,
        message,
        status,
        errors = [],
        level = "ERROR",
        originalError,
    }: ApiExceptionParams) {
        super(message);

        this.name = "ApiException";
        this.kind = kind;
        this.status = status;
        this.errors = errors;
        this.level = level;
        this.originalError = originalError;
    }

    get isNotFound() {
        return this.status === 404;
    }
}
