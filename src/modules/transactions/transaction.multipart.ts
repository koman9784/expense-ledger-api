import type { FastifyRequest } from "fastify";
import { ParsedTransactionMultipart } from "../transaction-attachments/transaction-attachment.types";
import type { UploadTransactionFile } from "./transaction.types";


export async function parseTransactionMultipart(
    request: FastifyRequest
): Promise<ParsedTransactionMultipart> {
    const fields: Record<string, string> = {};
    const files: UploadTransactionFile[] = [];
    let removeAttachmentIds: string[] = [];

    for await (const part of request.parts()) {
        if (part.type === "file") {
            if (part.fieldname !== "files") {
                throw new Error(`Unexpected file field: ${part.fieldname}`);
            }

            const buffer = await part.toBuffer();

            files.push({
                fileName: part.filename,
                mimeType: part.mimetype,
                buffer,
            });

            continue;
        }

        if (part.fieldname === "removeAttachmentIds") {
            if (typeof part.value !== "string") {
                throw new Error(`Field ${part.fieldname} must be a string`);
            }
            
            try {
                removeAttachmentIds = JSON.parse(part.value);
            } catch {
                throw new Error("removeAttachmentIds must be a JSON array");
            }

            if (!Array.isArray(removeAttachmentIds)) {
                throw new Error("removeAttachmentIds must be an array");
            }

            continue;
        }

        if (fields[part.fieldname] !== undefined) {
            throw new Error(`Duplicate field: ${part.fieldname}`);
        }

        if (typeof part.value !== "string") {
            throw new Error(`Field ${part.fieldname} must be a string`);
        }

        fields[part.fieldname] = part.value;
    }

    return {
        fields,
        files,
        removeAttachmentIds,
    };
}