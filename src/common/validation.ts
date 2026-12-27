import Joi from "joi";

export function uuidSchema() {
    return Joi.string().uuid();
}

export function paginationQueryFields() {
    return {
        page: Joi.number()
            .integer()
            .min(1)
            .default(1),
        limit: Joi.number()
            .integer()
            .valid(10, 20, 50, 100)
            .default(10),
    };
}
