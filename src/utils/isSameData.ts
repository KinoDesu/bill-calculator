/**
 * Compara dados vindos da API (objetos simples, sem funções nem datas).
 * Usado pelo polling para só atualizar o estado quando algo mudou de fato,
 * evitando renders e efeitos desnecessários a cada consulta.
 */
export function isSameData(a: unknown, b: unknown): boolean {
    if (a === b) {
        return true;
    }

    return JSON.stringify(a) === JSON.stringify(b);
}
