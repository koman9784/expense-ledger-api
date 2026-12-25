import { FastifyInstance } from "fastify";
import { authPreHandler } from "../auth/auth.middleware";

import {
    createAccount,
    getAccounts,
    getAccountById,
    updateAccount,
    deactivateAccount,
} from "./account.service";

import {
    createAccountSchema,
    updateAccountSchema,
} from "./account.schema";
import Joi from "joi";

export async function accountRoutes(app: FastifyInstance) {
    app.addHook("preHandler", authPreHandler);

    // POST /api/accounts
    app.post("/create", async (request, reply) => {
        const { error, value } = createAccountSchema.validate(request.body, {
            abortEarly: false,
            stripUnknown: true,
        });

        if (error) {
            return reply.code(400).send({
                success: false,
                message: "Validation failed",
                errors: error.details.map((detail) => detail.message),
            });
        }

        const userId = request.currentUser!.id;

        const account = await createAccount(userId, value);


        return reply.code(201).send({
            success: true,
            data: account,
        });
    });

    // GET /api/accounts
    app.get("/list", async (request, reply) => {
        const userId = request.currentUser!.id;
        const querySchema = Joi.object({
            includeInactive: Joi.boolean().default(false),
        });

        const { error, value } = querySchema.validate(request.query);

        if (error) {
            return reply.code(400).send({
                message: error.message,
            });
        }

        const accounts = await getAccounts(
            userId,
            value.includeInactive,
        );


        return reply.send({
            success: true,
            data: accounts,
        });
    });

    // GET /api/accounts/:id
    app.get<{ Params: { id: string } }>(
        "/detail/:id",
        async (request, reply) => {
            const { id } = request.params as { id: string };
            const userId = request.currentUser!.id;

            const account = await getAccountById(userId, id);


            if (!account) {
                return reply.code(404).send({
                    success: false,
                    message: "Account not found",
                });
            }

            return reply.send({
                success: true,
                data: account,
            });
        },
    );

    // PATCH /api/accounts/:id
    app.patch<{ Params: { id: string } }>(
        "/update/:id",
        async (request, reply) => {
            const { id } = request.params as { id: string };

            const { error, value } = updateAccountSchema.validate(
                request.body,
                {
                    abortEarly: false,
                    stripUnknown: true,
                },
            );

            if (error) {
                return reply.code(400).send({
                    success: false,
                    message: "Validation failed",
                    errors: error.details.map((detail) => detail.message),
                });
            }

            const userId = request.currentUser!.id;

            const account = await updateAccount(userId, id, value);

            if (!account) {
                return reply.code(404).send({
                    success: false,
                    message: "Account not found",
                });
            }

            return reply.send({
                success: true,
                data: account,
            });
        },
    );

    // DELETE /api/accounts/:id
    app.delete<{ Params: { id: string } }>(
        "/delete/:id",
        async (request, reply) => {
            const { id } = request.params as { id: string };
            const userId = request.currentUser!.id;

            const account = await deactivateAccount(userId, id);


            if (!account) {
                return reply.code(404).send({
                    success: false,
                    message: "Account not found",
                });
            }

            return reply.send({
                success: true,
                message: "Account deactivated successfully",
            });
        },
    );
}