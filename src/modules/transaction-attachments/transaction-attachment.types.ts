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

interface TransactionAttachmentChanges {
    files: UploadTransactionFile[];
    removeAttachmentIds: string[];
}

export interface UpdateTransactionRequest extends TransactionAttachmentChanges {
    data: Partial<TransactionInput>;
}

export interface ParsedTransactionMultipart extends TransactionAttachmentChanges {
    fields: Record<string, string>;
}