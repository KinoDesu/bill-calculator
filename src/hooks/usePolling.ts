import { useFocusEffect } from "expo-router";
import { useCallback, useEffect, useRef } from "react";
import { AppState } from "react-native";

type UsePollingOptions = {
    /** Intervalo entre uma atualização e a próxima, em milissegundos. */
    intervalMs?: number;
    /** Teto do intervalo quando as atualizações começam a falhar. */
    maxIntervalMs?: number;
    /** Quando false, o polling fica pausado (ex.: modal aberto, tela carregando). */
    enabled?: boolean;
};

/**
 * Executa `task` periodicamente enquanto a tela está em foco e o app está
 * aberto (em segundo plano o polling para e, ao voltar, atualiza na hora).
 *
 * - Nunca roda duas execuções ao mesmo tempo.
 * - Se `task` lançar erro, o intervalo dobra (até `maxIntervalMs`) e volta ao
 *   normal no primeiro sucesso. Os erros são engolidos de propósito: uma
 *   atualização automática não deve gerar toast a cada tentativa.
 */
export function usePolling(
    task: () => Promise<void>,
    {
        intervalMs = 5000,
        maxIntervalMs = 30000,
        enabled = true,
    }: UsePollingOptions = {}
) {
    // Guarda a versão mais recente da função sem reiniciar o timer a cada render.
    const taskRef = useRef(task);

    useEffect(() => {
        taskRef.current = task;
    }, [task]);

    useFocusEffect(
        useCallback(() => {
            if (!enabled) {
                return;
            }

            let cancelled = false;
            let running = false;
            let failures = 0;
            let timer: ReturnType<typeof setTimeout> | undefined;

            const clearTimer = () => {
                if (timer !== undefined) {
                    clearTimeout(timer);
                    timer = undefined;
                }
            };

            const schedule = () => {
                clearTimer();

                if (cancelled || AppState.currentState !== "active") {
                    return;
                }

                const delay = Math.min(
                    intervalMs * 2 ** failures,
                    maxIntervalMs
                );

                timer = setTimeout(tick, delay);
            };

            const tick = async () => {
                if (running || cancelled) {
                    return;
                }

                running = true;

                try {
                    await taskRef.current();
                    failures = 0;
                } catch {
                    failures = Math.min(failures + 1, 5);
                } finally {
                    running = false;
                    schedule();
                }
            };

            const subscription = AppState.addEventListener(
                "change",
                (nextState) => {
                    if (nextState === "active") {
                        clearTimer();
                        tick();
                    } else {
                        clearTimer();
                    }
                }
            );

            schedule();

            return () => {
                cancelled = true;
                clearTimer();
                subscription.remove();
            };
        }, [enabled, intervalMs, maxIntervalMs])
    );
}
