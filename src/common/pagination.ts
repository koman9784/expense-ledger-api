export interface PaginatedResponse<T> {
    data: T[];
    pagination: {
        page: number;
        limit: number;
        total: number;
        totalPages: number;
    };
}

export function createPaginatedResponse<T>(
    data: T[],
    page: number,
    limit: number,
    total: number,
): PaginatedResponse<T> {
    return {
        data,
        pagination: {
            page,
            limit,
            total,
            totalPages: Math.ceil(total / limit),
        },
    };
}

export function paginate<T>(
    items: T[],
    page: number,
    limit: number,
): PaginatedResponse<T> {
    const offset = (page - 1) * limit;

    return createPaginatedResponse(
        items.slice(offset, offset + limit),
        page,
        limit,
        items.length,
    );
}
