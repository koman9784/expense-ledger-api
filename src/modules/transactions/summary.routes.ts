import type {
    FastifyInstance,
    FastifyReply,
    FastifyRequest,
} from "fastify";
import type { PaginatedResponse } from "../../common/pagination";

import { authPreHandler } from "../auth/auth.middleware";

import {
    summaryQuerySchema,
} from "./summary.schema";
import type { SummaryFilter } from "./transaction.types";

import {
    getSummaryOverview,
    getSummaryByDay,
    getSummaryByCategory,
} from "./summary.service";

export async function summaryRoutes(
    app: FastifyInstance
) {
    app.addHook("preHandler", authPreHandler);

    app.get("/overview", async (request, reply) => {
        return handleSummaryRequest(
            request,
            reply,
            getSummaryOverview
        );
    });

    app.get("/by-day", async (request, reply) => {
        return handleSummaryRequest(
            request,
            reply,
            getSummaryByDay
        );
    });

    app.get("/by-category", async (request, reply) => {
        return handleSummaryRequest(
            request,
            reply,
            getSummaryByCategory
        );
    });
}

async function handleSummaryRequest<
    T,
    Filter extends SummaryFilter,
>(
    request: FastifyRequest,
    reply: FastifyReply,
    service: (
        userId: string,
        filter: Filter
    ) => Promise<T>
) {
    const { error, value } =
        summaryQuerySchema.validate(request.query, {
            abortEarly: false,
            convert: true,
        });

    if (error) {
        return reply.status(400).send({
            message: "Validation failed",
            errors: error.details.map(
                item => item.message
            ),
        });
    }

    const data = await service(
        request.currentUser!.id,
        value
    );

    if (isPaginatedResponse(data)) {
        return reply.send({
            success: true,
            ...data,
        });
    }

    return reply.send({ success: true, data });
}

function isPaginatedResponse(
    value: unknown,
): value is PaginatedResponse<unknown> {
    return (
        typeof value === "object" &&
        value !== null &&
        "data" in value &&
        Array.isArray(value.data) &&
        "pagination" in value &&
        typeof value.pagination === "object" &&
        value.pagination !== null
    );
}