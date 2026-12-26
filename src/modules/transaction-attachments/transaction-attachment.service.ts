// src/modules/transaction-attachments/transaction-attachment.service.ts

import { randomUUID } from "node:crypto";
import { mkdir, writeFile, unlink } from "node:fs/promises";
import path from "node:path";

import { Transaction } from "../../entities/Transaction";
import { TransactionAttachment } from "../../entities/TransactionAttachment";
import { AppDataSource } from "../../data-source";
import { EntityManager } from "typeorm";
import { saveStoredFile } from "./transaction-attachment.storage";
import { UploadTransactionFile } from "../transactions/transaction.types";

const attachmentRepository =
    AppDataSource.getRepository(TransactionAttachment);

const uploadDirectory = path.resolve(
    process.cwd(),
    "uploads",
    "slips"
);

const allowedMimeTypes = [
    "image/jpeg",
    "image/png",
    "image/webp",
];

export interface UploadAttachmentInput {
    transactionId: string;
    userId: string;
    fileName: string;
    mimeType: string;
    buffer: Buffer;
}

export async function uploadAttachment(
    data: UploadAttachmentInput
) {
    const transactionRepository =
        AppDataSource.getRepository(Transaction);

    const transaction = await transactionRepository.findOne({
        where: {
            id: data.transactionId,
            userId: data.userId,
        },
    });

    if (!transaction) {
        throw new Error("TRANSACTION_NOT_FOUND");
    }

    if (!allowedMimeTypes.includes(data.mimeType)) {
        throw new Error("INVALID_FILE_TYPE");
    }

    if (data.buffer.length > 5 * 1024 * 1024) {
        throw new Error("FILE_TOO_LARGE");
    }

    await mkdir(uploadDirectory, {
        recursive: true,
    });

    const extension = path.extname(data.fileName).toLowerCase();

    const storageKey = `slips/${randomUUID()}${extension}`;

    const filePath = path.resolve(
        process.cwd(),
        "uploads",
        storageKey
    );

    await mkdir(path.dirname(filePath), {
        recursive: true,
    });

    await writeFile(filePath, data.buffer, {
        flag: "wx",
    });

    try {
        const attachment = attachmentRepository.create({
            transactionId: transaction.id,
            fileName: path.basename(data.fileName),
            storageKey,
            mimeType: data.mimeType,
            fileSize: String(data.buffer.length),
        });

        return await attachmentRepository.save(attachment);
    } catch (error) {
        await unlink(filePath).catch(() => undefined);
        throw error;
    }
}

export async function getAttachmentList(
    transactionId: string,
    userId: string
) {
    const transactionRepository =
        AppDataSource.getRepository(Transaction);

    const transaction = await transactionRepository.findOne({
        where: {
            id: transactionId,
            userId,
        },
    });

    if (!transaction) {
        throw new Error("TRANSACTION_NOT_FOUND");
    }

    return attachmentRepository.find({
        where: {
            transactionId,
        },
        order: {
            createdAt: "DESC",
        },
    });
}

export async function getAttachmentById(
    id: string,
    userId: string
) {
    const attachment = await attachmentRepository
        .createQueryBuilder("attachment")
        .innerJoin(
            "attachment.transaction",
            "transaction"
        )
        .where("attachment.id = :id", { id })
        .andWhere("transaction.userId = :userId", {
            userId,
        })
        .getOne();

    if (!attachment) {
        throw new Error("ATTACHMENT_NOT_FOUND");
    }

    return attachment;
}

export async function deleteAttachment(
    id: string,
    userId: string
) {
    const attachment = await getAttachmentById(
        id,
        userId
    );

    await attachmentRepository.remove(attachment);

    const filePath = path.resolve(
        process.cwd(),
        "uploads",
        attachment.storageKey
    );

    await unlink(filePath).catch(error => {
        if (error.code !== "ENOENT") {
            console.error("Failed to remove attachment file", error);
        }
    });

    return true;
}

/* Save transaction attachments to the database and upload files to the server */
export async function saveTransactionAttachments(
    manager: EntityManager,
    transactionId: string,
    files: UploadTransactionFile[],
    uploadedStorageKeys?: string[]
): Promise<TransactionAttachment[]> {
    if (files.length === 0) {
        return [];
    }

    const repository = manager.getRepository(
        TransactionAttachment
    );

    const attachments: TransactionAttachment[] = [];

    for (const file of files) {
        const storageKey = await saveStoredFile(
            file.buffer,
            file.mimeType
        );

        // เก็บทันทีหลังไฟล์ถูกเขียนสำเร็จ
        // เพื่อให้ Transaction Service Cleanup ได้เมื่อ DB Rollback
        uploadedStorageKeys?.push(storageKey);

        const attachment = repository.create({
            transactionId,
            fileName: file.fileName,
            storageKey,
            mimeType: file.mimeType,
            fileSize: String(file.buffer.length),
        });

        attachments.push(attachment);
    }

    return repository.save(attachments);
}