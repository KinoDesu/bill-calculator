import { TableSession } from "@/models/TableSession";
import AsyncStorage from "@react-native-async-storage/async-storage";

const KEY = "@calculaconta/table-session";

export const TableSessionService = {
    async save(session: TableSession): Promise<void> {
        await AsyncStorage.setItem(KEY, JSON.stringify(session));
    },

    async get(): Promise<TableSession | null> {
        const value = await AsyncStorage.getItem(KEY);

        if (!value) {
            return null;
        }

        try {
            const session = JSON.parse(value) as Partial<TableSession> | null;

            if (!session?.tableId || !session?.tableCode) {
                throw new Error("Sessão salva incompleta");
            }

            return session as TableSession;
        } catch {
            // Sessão corrompida: descarta para não quebrar as próximas aberturas.
            await AsyncStorage.removeItem(KEY);

            return null;
        }
    },

    async clear(): Promise<void> {
        await AsyncStorage.removeItem(KEY);
    },
};
