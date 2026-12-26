import { TransactionInput, UploadTransactionFile } from "../transactions/transaction.types";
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