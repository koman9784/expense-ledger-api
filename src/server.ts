import "reflect-metadata";
import "dotenv/config";

import Fastify from "fastify";
import cookie from "@fastify/cookie";

import { AppDataSource } from "./data-source";
import { authRoutes } from "./modules/auth/auth.routes";
import { accountRoutes } from "./modules/accounts/account.routes";
import { categoryRoutes } from "./modules/categories/category.routes";
import { transactionRoutes } from "./modules/transactions/transaction.routes";
import { profanityRoutes } from "./modules/profanity/profanity.routes";
import multipart from "@fastify/multipart";
import { transactionAttachmentRoutes } from "./modules/transaction-attachments/transaction-attachment.routes";

const app = Fastify({
    logger: true,
});

async function startServer() {
    try {
        await AppDataSource.initialize();

        console.log("Database connected");

        await app.register(cookie);

        await app.register(multipart, {
            limits: {
                fileSize: 5 * 1024 * 1024, // 5 MB
                files: 2,
            },
        });

        await app.register(authRoutes, {
            prefix: "/api/auth",
        });

        await app.register(accountRoutes, {
            prefix: "/api/accounts",
        });

        await app.register(categoryRoutes, {
            prefix: "/api/categories",
        });

        await app.register(profanityRoutes, {
            prefix: "/api/profanity",
        });

        app.register(transactionAttachmentRoutes, {
            prefix: "/api/transactions/attachment",
        });

        await app.register(transactionRoutes, {
            prefix: "/api/transactions",
        });

        app.get("/health", async () => {
            return {
                success: true,
                message: "Server is running",
            };
        });

        const port = Number(process.env.PORT ?? 3000);

        await app.listen({
            port,
            host: "0.0.0.0",
        });
    } catch (error) {
        app.log.error(error);
        process.exit(1);
    }
}

startServer();