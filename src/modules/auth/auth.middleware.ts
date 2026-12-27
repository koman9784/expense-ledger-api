
import type { FastifyReply, FastifyRequest } from "fastify";
import { createHash } from "node:crypto";
import { AuthSession } from "../../entities/AuthSession";
import { AppDataSource } from "../../data-source";
import { COOKIE_NAME, clearSessionCookie } from "./auth.cookie";
import { IsNull } from "typeorm";

function rejectInvalidSession(reply: FastifyReply, message: string) {
    clearSessionCookie(reply);
    return reply.code(401).send({ message });
}

export async function authPreHandler(
    request: FastifyRequest,
    reply: FastifyReply,
) {
    const rawToken = request.cookies[COOKIE_NAME];

    if (!rawToken) {
        return reply.code(401).send({
            message: "Unauthorized",
        });
    }

    const tokenHash = createHash("sha256")
        .update(rawToken)
        .digest("hex");

    const sessionRepository = AppDataSource.getRepository(AuthSession);

    let session: AuthSession | null;
    try {
        session = await sessionRepository.findOne({
            where: {
                tokenHash,
                revokedAt: IsNull(),
            },
            relations: {
                user: true,
            },
        });
    } catch {
        request.log.error("Failed to look up authentication session");
        return reply.code(500).send({ message: "Internal server error" });
    }

    if (!session) {
        return rejectInvalidSession(reply, "Invalid session");
    }

    if (session.revokedAt) {
        return rejectInvalidSession(reply, "Session has been revoked");
    }

    if (session.expiresAt <= new Date()) {
        return rejectInvalidSession(reply, "Session expired");
    }

    if (!session.user || session.user.deletedAt) {
        return rejectInvalidSession(reply, "User not found");
    }

    request.currentUser = session.user;
    request.currentSession = session;

    // ผ่านการตรวจสอบแล้ว ให้ Route ทำงานต่อ
}
