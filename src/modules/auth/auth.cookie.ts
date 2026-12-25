import type {} from "@fastify/cookie";
import type { FastifyReply } from "fastify";

export const COOKIE_NAME = process.env.SESSION_COOKIE_NAME ?? "session";
const isProduction = process.env.NODE_ENV === "production";

export function setSessionCookie(reply: FastifyReply, token: string, expiresAt: Date) {
    reply.setCookie(COOKIE_NAME, token, {
        httpOnly: true,
        secure: isProduction,
        sameSite: "strict",
        path: "/",
        expires: expiresAt,
    });
}

export function clearSessionCookie(reply: FastifyReply) {
    reply.clearCookie(COOKIE_NAME, {
        path: "/",
        httpOnly: true,
        secure: isProduction,
        sameSite: "strict",
    });
}
