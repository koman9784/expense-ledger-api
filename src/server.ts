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
import { summaryRoutes } from "./modules/transactions/summary.routes";
import { deviceRoutes } from "./modules/auth/device.routes";

const app = Fastify({
    logger: true,
});

async function startServer() {
    try {
        await AppDataSource.initialize();

        console.log("Database connected");

        await app.register(cookie);

        await app.register(multipart, { // Configure multipart file upload limits 1 file, 5 MB each
            limits: {
                fileSize: 5 * 1024 * 1024, // 5 MB
                files: 1,
            },
        });

        await app.register(async (v1) => {
            await v1.register(authRoutes, { prefix: "/auth" });
            await v1.register(deviceRoutes, { prefix: "/auth/devices" });
            await v1.register(accountRoutes, { prefix: "/accounts" });
            await v1.register(categoryRoutes, { prefix: "/categories" });
            await v1.register(profanityRoutes, { prefix: "/profanity" });
            await v1.register(transactionAttachmentRoutes, {
                prefix: "/transactions/attachment",
            });
            await v1.register(transactionRoutes, { prefix: "/transactions" });
            await v1.register(summaryRoutes, {
                prefix: "/transactions/summary",
            });
        }, { prefix: "/api/v1" });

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