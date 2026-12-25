import "reflect-metadata";
import "dotenv/config";

import Fastify from "fastify";
import cookie from "@fastify/cookie";

import { AppDataSource } from "./data-source";
import { authRoutes } from "./modules/auth/auth.routes";
import { accountRoutes } from "./modules/accounts/account.routes";
import { categoryRoutes } from "./modules/categories/category.routes";

const app = Fastify({
    logger: true,
});

async function startServer() {
    try {
        await AppDataSource.initialize();

        console.log("Database connected");

        await app.register(cookie);

        await app.register(authRoutes, {
            prefix: "/api/auth",
        });

        await app.register(accountRoutes, {
            prefix: "/api/accounts",
        });

        app.register(categoryRoutes, {
            prefix: "/api/categories",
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