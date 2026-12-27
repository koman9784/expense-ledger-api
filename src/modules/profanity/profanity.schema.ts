// src/modules/profanity/profanity.schema.ts

import Joi from "joi";
import {
    paginationQueryFields,
    uuidSchema,
} from "../../common/validation";

export const createProfanitySchema = Joi.object({
    term: Joi.string()
        .trim()
        .min(1)
        .max(100)
        .required(),
});

export const updateProfanitySchema = Joi.object({
    term: Joi.string()
        .trim()
        .min(1)
        .max(100),

    isActive: Joi.boolean(),
}).min(1);

export const profanityIdParamSchema = Joi.object({
    id: uuidSchema().required(),
});

export const getProfanityListQuerySchema = Joi.object({
    includeInactive: Joi.boolean()
        .default(false),
    ...paginationQueryFields(),
});