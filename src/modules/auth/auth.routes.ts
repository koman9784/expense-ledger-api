import { FastifyInstance } from "fastify";
import {
    registerSchema,
    loginSchema,
} from "./auth.schema";

import {
    registerUser,
    loginUser,
    logoutUser,
} from "./auth.service";
import { authPreHandler } from "./auth.middleware";
import { COOKIE_NAME, clearSessionCookie, setSessionCookie } from "./auth.cookie";

export async function authRoutes(app: FastifyInstance) {
    app.post("/register", async (request, reply) => {
        const { error, value } = registerSchema.validate(request.body, {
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

        try {
            const user = await registerUser(value);

            return reply.code(201).send({
                success: true,
                message: "Register successful",
                data: user,
            });
        } catch (error) {
            if (error instanceof Error && error.message === "EMAIL_ALREADY_EXISTS") {
                return reply.code(409).send({
                    success: false,
                    message: "Email already exists",
                });
            }

            request.log.error(error);

            return reply.code(500).send({
                success: false,
                message: "Internal server error",
            });
        }
    });

    app.post("/login", async (request, reply) => {
        const { error, value } = loginSchema.validate(request.body, {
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

        try {
            const result = await loginUser(
                value.email,
                value.password,
                value.deviceId,
                value.deviceName,
                {
                    ipAddress: request.ip,
                    userAgent: request.headers["user-agent"],
                },
            );

            setSessionCookie(reply, result.token, result.expiresAt);

            return reply.send({
                success: true,
                message: "Login successful",
                data: result.user,
            });
        } catch (error) {

            console.log('error login', error)
            if (error instanceof Error && error.message === "INVALID_CREDENTIALS") {
                return reply.code(401).send({
                    success: false,
                    message: "Invalid email or password",
                });
            }

            request.log.error(error);

            return reply.code(500).send({
                success: false,
                message: "Internal server error",
            });
        }
    });

    app.post("/logout",
        {
            preHandler: authPreHandler,
        },
        async (request, reply) => {
            const token = request.cookies[COOKIE_NAME];

            if (token) {
                await logoutUser(token);
            }

            clearSessionCookie(reply);

            return reply.send({
                success: true,
                message: "Logout successful",
            });
        });

    app.get("/me",
        {
            preHandler: authPreHandler,
        },
        async (request, reply) => {
            const user = request.currentUser;
            if (!user) {
                request.log.error("Authenticated request is missing its user");
                return reply.code(500).send({ success: false, message: "Internal server error" });
            }

            return reply.send({
                success: true,
                data: { id: user.id, name: user.name, email: user.email },
            });
        });
}