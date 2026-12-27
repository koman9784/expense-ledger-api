import { FastifyInstance } from "fastify";

import {
    createCategory,
    getCategories,
    getCategoryById,
    updateCategory,
    deactivateCategory,
} from "./category.service";

import {
    createCategorySchema,
    updateCategorySchema,
    getCategoriesQuerySchema,
    categoryIdParamSchema,
} from "./category.schema";

import { authPreHandler } from "../auth/auth.middleware";

export async function categoryRoutes(app: FastifyInstance) {
    app.addHook("preHandler", authPreHandler);

    // Create Category
    app.post("/create", async (request, reply) => {
        const { error, value } = createCategorySchema.validate(
            request.body,
            {
                abortEarly: false,
                stripUnknown: true,
            },
        );

        if (error) {
            return reply.code(400).send({
                message: error.message,
            });
        }

        const userId = request.currentUser!.id;

        const category = await createCategory(userId, value);

        return reply.code(201).send(category);
    });

    // Get Categories
    app.get("/list", async (request, reply) => {
        const { error, value } = getCategoriesQuerySchema.validate(
            request.query,
            {
                abortEarly: false
            },
        );

        if (error) {
            return reply.code(400).send({
                message: error.message,
            });
        }

        const userId = request.currentUser!.id;

        const categories = await getCategories(userId, value);

        return reply.send({
            success: true,
            ...categories
        });
    });

    // Get Category by ID
    app.get<{ Params: { id: string } }>(
        "/detail/:id",
        async (request, reply) => {
            const { error } = categoryIdParamSchema.validate(request.params);
            if (error) {
                return reply.code(400).send({
                    message: "Invalid category ID",
                });
            }

            const { id } = request.params;
            const userId = request.currentUser!.id;

            const category = await getCategoryById(userId, id);

            if (!category) {
                return reply.code(404).send({
                    message: "Category not found",
                });
            }

            return reply.send(category);
        },
    );

    // Update Category
    app.patch<{ Params: { id: string } }>(
        "/update/:id",
        async (request, reply) => {
            const { error: paramError } = categoryIdParamSchema.validate(
                request.params,
            );
            if (paramError) {
                return reply.code(400).send({
                    message: "Invalid category ID",
                });
            }

            const { id } = request.params;

            const { error, value } = updateCategorySchema.validate(
                request.body,
                {
                    abortEarly: false,
                    stripUnknown: true,
                },
            );

            if (error) {
                return reply.code(400).send({
                    message: error.message,
                });
            }

            const userId = request.currentUser!.id;

            const category = await updateCategory(userId, id, value);

            if (!category) {
                return reply.code(404).send({
                    message: "Category not found",
                });
            }

            return reply.send(category);
        },
    );

    // Deactivate Category
    app.delete<{ Params: { id: string } }>(
        "/deactivate/:id",
        async (request, reply) => {
            const { error } = categoryIdParamSchema.validate(request.params);
            if (error) {
                return reply.code(400).send({
                    message: "Invalid category ID",
                });
            }

            const { id } = request.params;
            const userId = request.currentUser!.id;

            const category = await deactivateCategory(userId, id);

            if (!category) {
                return reply.code(404).send({
                    message: "Category not found",
                });
            }

            return reply.send({
                message: "Category deactivated successfully",
            });
        },
    );
}