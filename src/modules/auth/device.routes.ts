import type { FastifyInstance } from "fastify";

import { authPreHandler } from "../auth/auth.middleware";

import {
    getUserDevices,
    getDeviceDetail,
    logoutDevice,
    logoutAllDevices,
} from "./device.service";

import {
    deviceIdParamSchema,
} from "./device.schema";
import { clearSessionCookie } from "./auth.cookie";

export async function deviceRoutes(
    app: FastifyInstance
) {
    app.addHook("preHandler", authPreHandler);

    // List Devices
    app.get("/list", async (request, reply) => {
        const devices = await getUserDevices(
            request.currentUser!.id
        );

        return reply.send({
            success: true,
            data: devices,
        });
    });

    // Device Detail
    app.get("/detail/:id", async (request, reply) => {
        const { error, value } =
            deviceIdParamSchema.validate(
                request.params
            );

        if (error) {
            return reply.code(400).send({
                message: "Invalid device ID",
            });
        }

        const device = await getDeviceDetail(
            request.currentUser!.id,
            value.id
        );

        return reply.send({
            success: true,
            data: device,
        });
    });

    // Logout Selected Device
    app.post("/logout/:id", async (request, reply) => {
        const { error, value } =
            deviceIdParamSchema.validate(
                request.params
            );

        if (error) {
            return reply.code(400).send({
                message: "Invalid device ID",
            });
        }

        const result = await logoutDevice(
            request.currentUser!.id,
            value.id
        );

        clearSessionCookie(reply);

        return reply.send({
            success: true,
            message: "Device logged out successfully",
            data: result,
        });
    });

    // Logout All Devices
    app.post("/logout-all", async (request, reply) => {
        const result = await logoutAllDevices(
            request.currentUser!.id
        );

        clearSessionCookie(reply);

        return reply.send({
            success: true,
            message: "All devices logged out successfully",
            data: result,
        });
    });
}