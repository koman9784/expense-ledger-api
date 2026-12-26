
import { AppDataSource } from "../../data-source";
import { Transaction } from "../../entities/Transaction";
import { Account } from "../../entities/Account";
import { Category } from "../../entities/Category";
import { maskProfanity } from "../profanity/profanity.util";
import { getActiveProfanityWords } from "../profanity/profanity.service";
import { saveTransactionAttachments } from "../transaction-attachments/transaction-attachment.service";
import { TransactionInput, UpdateTransactionRequest, UploadTransactionFile } from "../transaction-attachments/transaction-attachment.types";
import { TransactionAttachment } from "../../entities/TransactionAttachment";
import { In } from "typeorm";
import { deleteStoredFiles } from "../transaction-attachments/transaction-attachment.storage";


// type TransactionInput = {
//     accountId: string;
//     categoryId: string;
//     transactionType: Transaction["transactionType"];
//     amount: string;
//     transactionDate: string;
//     note?: string | null;
// };

// export interface UploadTransactionFile {
//     fileName: string;
//     mimeType: string;
//     buffer: Buffer;
// }

async function validateRelations(
    manager: typeof AppDataSource.manager,
    userId: string,
    data: Pick<
        TransactionInput,
        "accountId" | "categoryId" | "transactionType"
    >,
) {
    const account = await manager.findOne(Account, {
        where: {
            id: data.accountId,
            userId,
            isActive: true,
        },
    });

    if (!account) {
        throw new Error("ACCOUNT_NOT_FOUND");
    }

    const category = await manager.findOne(Category, {
        where: {
            id: data.categoryId,
            userId,
            isActive: true,
        },
    });

    if (!category) {
        throw new Error("CATEGORY_NOT_FOUND");
    }

    if (category.transactionType !== data.transactionType) {
        throw new Error("TRANSACTION_TYPE_MISMATCH");
    }
}

export async function createTransaction(
    userId: string,
    data: TransactionInput,
    files: UploadTransactionFile[] = []
) {
    return AppDataSource.transaction(async manager => {

        // 1. ตรวจสอบ Account และ Category
        await validateRelations(manager, userId, data);

        // 2. Profanity Filter
        const profanityWords =
            await getActiveProfanityWords(manager);

        const filteredNote = maskProfanity(
            data.note,
            profanityWords
        );

        // 3. สร้าง Transaction
        const transaction = manager.create(Transaction, {
            ...data,
            userId,
            note: filteredNote,
        });

        const savedTransaction = await manager.save(
            Transaction,
            transaction
        );

        // 4. Upload Attachments และบันทึก Metadata
        const attachments = await saveTransactionAttachments(
            manager,
            savedTransaction.id,
            files
        );

        // 5. ส่งข้อมูลกลับ
        return {
            ...savedTransaction,
            attachments,
        };
    });
}

export async function getTransactions(
    userId: string,
    filters: {
        accountId?: string;
        categoryId?: string;
        transactionType?: Transaction["transactionType"];
        includeDeleted?: boolean;
        startDate?: string;
        endDate?: string;
        page: number;
        limit: number;
    },
) {
    const query = AppDataSource
        .getRepository(Transaction)
        .createQueryBuilder("transaction")
        .leftJoinAndSelect("transaction.account", "account")
        .leftJoinAndSelect("transaction.category", "category")
        .leftJoinAndSelect("transaction.attachments", "attachments")
        .where("transaction.userId = :userId", { userId });

    if (filters.includeDeleted) {
        query.withDeleted();
    }

    if (filters.accountId) {
        query.andWhere("transaction.accountId = :accountId", {
            accountId: filters.accountId,
        });
    }

    if (filters.categoryId) {
        query.andWhere("transaction.categoryId = :categoryId", {
            categoryId: filters.categoryId,
        });
    }

    if (filters.transactionType) {
        query.andWhere(
            "transaction.transactionType = :transactionType",
            { transactionType: filters.transactionType },
        );
    }

    if (filters.startDate) {
        query.andWhere(
            "transaction.transactionDate >= :startDate",
            { startDate: filters.startDate },
        );
    }

    if (filters.endDate) {
        query.andWhere(
            "transaction.transactionDate <= :endDate",
            { endDate: filters.endDate },
        );
    }

    const [data, total] = await query
        .orderBy("transaction.transactionDate", "DESC")
        .addOrderBy("transaction.createdAt", "DESC")
        .skip((filters.page - 1) * filters.limit)
        .take(filters.limit)
        .getManyAndCount();

    return {
        data,
        pagination: {
            page: filters.page,
            limit: filters.limit,
            total,
            totalPages: Math.ceil(total / filters.limit),
        },
    };
}

export async function getTransactionById(
    userId: string,
    transactionId: string,
) {
    return AppDataSource.getRepository(Transaction).findOne({
        where: {
            id: transactionId,
            userId,
        },
        relations: {
            account: true,
            category: true,
            attachments: true,
        },
    });
}

export async function updateTransaction(
    userId: string,
    transactionId: string,
    input: UpdateTransactionRequest,
) {
    const uploadedStorageKeys: string[] = [];
    let storageKeysToRemove: string[] = [];

    const result = await AppDataSource.transaction(
        async (manager) => {
            const transactionRepository = manager.getRepository(Transaction);

            const transaction = await transactionRepository.findOne({
                where: {
                    id: transactionId,
                    userId,
                },
                relations: {
                    attachments: true,
                },
            });

            if (!transaction) {
                return null;
            }
            const data = input.data;

            const nextData = {
                accountId: data.accountId ?? transaction.accountId,
                categoryId: data.categoryId ?? transaction.categoryId,
                transactionType:
                    data.transactionType ?? transaction.transactionType,
            };

            await validateRelations(manager, userId, nextData);

            Object.assign(transaction, data);

            if (data.note !== undefined) {
                const profanityWords = await getActiveProfanityWords();

                transaction.note = maskProfanity(
                    data.note,
                    profanityWords
                );
            }


            await transactionRepository.save(transaction);

            // ตรวจสอบไฟล์ที่ขอลบว่าเป็นของ Transaction นี้จริง
            if (input.removeAttachmentIds.length > 0) {
                const attachmentRepository =
                    manager.getRepository(TransactionAttachment);

                const attachments = await attachmentRepository.find({
                    where: {
                        transactionId: transaction.id,
                        id: In(input.removeAttachmentIds),
                    },
                });

                if (
                    attachments.length !==
                    input.removeAttachmentIds.length
                ) {
                    throw new Error(
                        "Some attachments do not belong to this transaction"
                    );
                }

                storageKeysToRemove = attachments.map(
                    (attachment) => attachment.storageKey
                );

                await attachmentRepository.remove(attachments);
            }

            // เพิ่มไฟล์ใหม่
            const newAttachments = await saveTransactionAttachments(
                manager,
                transaction.id,
                input.files,
                uploadedStorageKeys
            );

            return {
                ...transaction,
                attachments: [
                    ...transaction.attachments.filter(
                        (attachment) =>
                            !input.removeAttachmentIds.includes(attachment.id)
                    ),
                    ...newAttachments,
                ],
            };
        },
    ).catch(async (error: unknown) => {
        // ลบไฟล์ที่อัปโหลดแล้วในกรณีที่เกิดข้อผิดพลาด
        try {
            await deleteStoredFiles(uploadedStorageKeys);
        } catch (cleanupError) {
            throw new AggregateError(
                [error, cleanupError],
                "Transaction failed and uploaded files could not be cleaned up",
            );
        }
        throw error;
    });

    // ลบไฟล์เดิมหลัง Database Commit สำเร็จ
    await deleteStoredFiles(storageKeysToRemove);

    return result;
}

export async function deleteTransaction(
    userId: string,
    transactionId: string,
) {
    const repository = AppDataSource.getRepository(Transaction);

    const transaction = await repository.findOne({
        where: {
            id: transactionId,
            userId,
        },
    });

    if (!transaction) {
        return false;
    }

    await repository.softRemove(transaction);

    return true;
}

export async function restoreTransaction(
    userId: string,
    transactionId: string,
) {
    return AppDataSource.transaction(async (manager) => {
        const repository = manager.getRepository(Transaction);

        const transaction = await repository
            .createQueryBuilder("transaction")
            .withDeleted()
            .where("transaction.id = :transactionId", { transactionId })
            .andWhere("transaction.userId = :userId", { userId })
            .getOne();

        if (!transaction || !transaction.deletedAt) {
            return false;
        }

        await validateRelations(manager, userId, {
            accountId: transaction.accountId,
            categoryId: transaction.categoryId,
            transactionType: transaction.transactionType,
        });

        await repository.restore({
            id: transactionId,
            userId,
        });

        return true;
    });
}
