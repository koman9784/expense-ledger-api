// src/modules/profanity/profanity.routes.ts

import { FastifyInstance, FastifyReply } from "fastify";

import {
    createProfanity,
    getProfanityList,
    getProfanityById,
    updateProfanity,
    deactivateProfanity,
} from "./profanity.service";

import {
    createProfanitySchema,
    updateProfanitySchema,
    profanityIdParamSchema,
    getProfanityListQuerySchema,
} from "./profanity.schema";

import { authPreHandler } from "../auth/auth.middleware";

export async function profanityRoutes(
    app: FastifyInstance
) {
    // ถ้ามี Admin Middleware ให้เพิ่มตรงนี้
    app.addHook("preHandler", authPreHandler);

    // CREATE
    app.post("/create", async (request, reply) => {
        const { error, value } = createProfanitySchema.validate(
            request.body
        );

        if (error) {
            return reply.status(400).send({
                message: "Validation failed",
                errors: error.details.map(detail => detail.message),
            });
        }

        try {
            const profanity = await createProfanity(value);

            return reply.status(201).send({
                message: "Profanity created successfully",
                data: profanity,
            });
        } catch (error) {
            return handleProfanityError(error, reply);
        }
    });

    // LIST
    app.get("/list", async (request, reply) => {
        const { error, value } = getProfanityListQuerySchema.validate(
            request.query
        );

        if (error) {
            return reply.status(400).send({
                message: "Validation failed",
                errors: error.details.map(detail => detail.message),
            });
        }

        try {
            const profanityList = await getProfanityList(value);

            return reply.send({
                success: true,
                ...profanityList
            });
        } catch (error) {
            return handleProfanityError(error, reply);
        }
    });

    // DETAIL
    app.get("/detail/:id", async (request, reply) => {
        const { error, value } = profanityIdParamSchema.validate(
            request.params
        );

        if (error) {
            return reply.status(400).send({
                message: "Validation failed",
                errors: error.details.map(detail => detail.message),
            });
        }

        try {
            const profanity = await getProfanityById(value.id);

            return reply.send({
                data: profanity,
            });
        } catch (error) {
            return handleProfanityError(error, reply);
        }
    });

    // UPDATE
    app.patch("/update/:id", async (request, reply) => {
        const paramsResult = profanityIdParamSchema.validate(
            request.params
        );

        if (paramsResult.error) {
            return reply.status(400).send({
                message: "Invalid ID",
                errors: paramsResult.error.details.map(
                    detail => detail.message
                ),
            });
        }

        const bodyResult = updateProfanitySchema.validate(
            request.body
        );

        if (bodyResult.error) {
            return reply.status(400).send({
                message: "Validation failed",
                errors: bodyResult.error.details.map(
                    detail => detail.message
                ),
            });
        }

        try {
            const profanity = await updateProfanity(
                paramsResult.value.id,
                bodyResult.value
            );

            return reply.send({
                message: "Profanity updated successfully",
                data: profanity,
            });
        } catch (error) {
            return handleProfanityError(error, reply);
        }
    });

    // DELETE deactivate
    app.delete("/deactivate/:id", async (request, reply) => {
        const { error, value } = profanityIdParamSchema.validate(
            request.params
        );

        if (error) {
            return reply.status(400).send({
                message: "Invalid ID",
                errors: error.details.map(detail => detail.message),
            });
        }

        try {
            const profanity = await deactivateProfanity(value.id);

            return reply.send({
                message: "Profanity deactivated successfully",
                data: profanity,
            });
        } catch (error) {
            return handleProfanityError(error, reply);
        }
    });
}

function handleProfanityError(
    error: unknown,
    reply: FastifyReply
) {
    if (error instanceof Error) {
        switch (error.message) {
            case "PROFANITY_ALREADY_EXISTS":
                return reply.status(409).send({
                    message: "Profanity term already exists",
                });

            case "PROFANITY_NOT_FOUND":
                return reply.status(404).send({
                    message: "Profanity term not found",
                });
        }
    }

    console.error(error);

    return reply.status(500).send({
        message: "Internal Server Error",
    });
}