import { Transaction } from "../../entities/Transaction";

export interface UploadTransactionFile {
    fileName: string;
    mimeType: string;
    buffer: Buffer;
}

export interface TransactionInput {
    accountId: string;
    categoryId: string;
    transactionType: Transaction["transactionType"];
    amount: string;
    transactionDate: string;
    note?: string | null;
}
export interface SummaryFilter {
    year?: number;
    month?: number;
    type?: Transaction["transactionType"];
    accountId?: string;
    categoryId?: string;
    startDate?: string;
    endDate?: string;
}

export interface PaginatedSummaryFilter extends SummaryFilter {
    page: number;
    limit: number;
}