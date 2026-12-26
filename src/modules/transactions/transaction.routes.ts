
import type { FastifyInstance, FastifyReply } from "fastify";

import { authPreHandler } from "../auth/auth.middleware";

import {
    createTransaction,
    getTransactions,
    getTransactionById,
    updateTransaction,
    deleteTransaction,
    restoreTransaction,
} from "./transaction.service";

import {
    createTransactionSchema,
    updateTransactionSchema,
    getTransactionsQuerySchema,
    transactionIdParamSchema,
    removeAttachmentIdsSchema,
} from "./transaction.schema";
import { parseTransactionMultipart } from "./transaction.multipart";

export async function transactionRoutes(app: FastifyInstance) {
    app.addHook("preHandler", authPreHandler);

    // POST /api/transactions/create
    app.post("/create", async (request, reply) => {
        try {
            const { fields, files } = await parseTransactionMultipart(request);

            const { error, value } =
                createTransactionSchema.validate(fields, {
                    abortEarly: false,
                    stripUnknown: true,
                });

            if (error) {
                return reply.status(400).send({
                    message: "Validation failed",
                    errors: error.details.map(x => x.message),
                });
            }

            const transaction = await createTransaction(
                request.currentUser!.id,
                value,
                files
            );

            return reply.status(201).send({
                success: true,
                data: transaction,
            });

        } catch (error) {
            return handleTransactionError(error, reply, request);
        }
    });

    // GET /api/transactions/list
    app.get("/list", async (request, reply) => {
        const { error, value } = getTransactionsQuerySchema.validate(
            request.query,
            { abortEarly: false },
        );

        if (error) {
            return reply.code(400).send({
                success: false,
                message: "Validation failed",
                errors: error.details.map((x) => x.message),
            });
        }

        const result = await getTransactions(
            request.currentUser!.id,
            value,
        );

        return reply.send({
            success: true,
            ...result,
        });
    });

    // GET /api/transactions/detail/:id
    app.get<{ Params: { id: string } }>(
        "/detail/:id",
        async (request, reply) => {
            const { error } = transactionIdParamSchema.validate(
                request.params,
            );

            if (error) {
                return sendInvalidTransactionId(reply);
            }

            const transaction = await getTransactionById(
                request.currentUser!.id,
                request.params.id,
            );

            if (!transaction) {
                return reply.code(404).send({
                    success: false,
                    message: "Transaction not found",
                });
            }

            return reply.send({
                success: true,
                data: transaction,
            });
        },
    );

    // PATCH /api/transactions/update/:id
    app.patch<{ Params: { id: string } }>(
        "/update/:id",
        async (request, reply) => {
            const paramResult = transactionIdParamSchema.validate(
                request.params,
            );

            if (paramResult.error) {
                return sendInvalidTransactionId(reply);
            }

            try {
                const multipart =
                    await parseTransactionMultipart(request);

                const { error, value } =
                    updateTransactionSchema.validate(
                        multipart.fields,
                        {
                            abortEarly: false,
                            convert: true,
                        }
                    );

                if (error) {
                    return reply.code(400).send({
                        message: "Validation failedff",
                        details: error.details.map(
                            (item) => item.message
                        ),
                    });
                }

                const { error: attachmentError, value: attachmentIds } =
                    removeAttachmentIdsSchema.validate(
                        multipart.removeAttachmentIds
                    );

                if (attachmentError) {
                    return reply.code(400).send({
                        message: "Invalid removeAttachmentIds",
                    });
                }

                const transaction =
                    await updateTransaction(
                        request.currentUser!.id,
                        request.params.id,
                        {
                            data: value,
                            files: multipart.files,
                            removeAttachmentIds: attachmentIds,
                        }
                    );

                return reply.send({
                    message: "Transaction updated successfully",
                    data: transaction,
                });

            } catch (error) {
                return handleTransactionError(error, reply, request);
            }
        },
    );

    // DELETE /api/transactions/delete/:id
    app.delete<{ Params: { id: string } }>(
        "/delete/:id",
        async (request, reply) => {
            const { error } = transactionIdParamSchema.validate(
                request.params,
            );

            if (error) {
                return sendInvalidTransactionId(reply);
            }

            const deleted = await deleteTransaction(
                request.currentUser!.id,
                request.params.id,
            );

            if (!deleted) {
                return reply.code(404).send({
                    success: false,
                    message: "Transaction not found",
                });
            }

            return reply.send({
                success: true,
                message: `Transaction deleted successfully for ID ${request.params.id}`,
            });
        },
    );

    // PATCH /api/transactions/restore/:id
    app.patch<{ Params: { id: string } }>(
        "/restore/:id",
        async (request, reply) => {
            const { error } = transactionIdParamSchema.validate(
                request.params,
            );

            if (error) {
                return sendInvalidTransactionId(reply);
            }

            try {
                const restored = await restoreTransaction(
                    request.currentUser!.id,
                    request.params.id,
                );

                if (!restored) {
                    return reply.code(404).send({
                        success: false,
                        message: "Deleted transaction not found",
                    });
                }

                return reply.send({
                    success: true,
                    message: `Transaction restored successfully for ID ${request.params.id}`,
                });
            } catch (error) {
                return handleTransactionError(error, reply, request);
            }
        },
    );
}

function sendInvalidTransactionId(reply: FastifyReply) {
    return reply.code(400).send({
        success: false,
        message: "Invalid transaction ID",
    });
}

function handleTransactionError(
    error: unknown,
    reply: import("fastify").FastifyReply,
    request: import("fastify").FastifyRequest,
) {
    const messages: Record<string, string> = {
        ACCOUNT_NOT_FOUND: "Account not found or inactive",
        CATEGORY_NOT_FOUND: "Category not found or inactive",
        TRANSACTION_TYPE_MISMATCH:
            "Transaction type does not match category",
    };

    if (error instanceof Error && messages[error.message]) {
        return reply.code(400).send({
            success: false,
            message: messages[error.message],
        });
    }

    request.log.error(error);

    return reply.code(500).send({
        success: false,
        message: "Internal server error",
    });
}
