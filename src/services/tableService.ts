import { environment } from "@/config/environment";
import { QrCode } from "@/models/QrCode";
import { Table } from "@/models/Table";
import { TableRegisterRequest } from "@/models/TableRegisterRequest";
import { api } from "./api";

export class TableService {
    static async updateTable(request: TableRegisterRequest) {
        const response = await api.post<Table>(
            `/table`,
            request
        );

        return response.data;
    }

    static async getQrCode(tableId: string): Promise<QrCode> {
        const response = await api.get<QrCode>(
            `/table/${tableId}/qrCode`
        );

        return response.data;

    }

    static async registerTable(request: TableRegisterRequest): Promise<Table> {

        console.log("[ENV]", environment.apiBaseUrl);
        console.log("[AXIOS]", api.defaults.baseURL);
        console.log("[REQUEST]", api.getUri({ url: "/table" }));

        const response = await api.post<Table>(
            `/table`,
            request
        );

        return response.data;
    }

    static async getTableDataByCode(tableCode: string): Promise<Table> {
        const response = await api.get<Table>(
            `/table/code/${tableCode}`
        );

        return response.data;
    }
}
