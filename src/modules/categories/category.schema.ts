import Joi from "joi";
import {
    paginationQueryFields,
    uuidSchema,
} from "../../common/validation";

export const createCategorySchema = Joi.object({
    name: Joi.string().trim().max(100).required(),

    transactionType: Joi.string()
        .valid("INCOME", "EXPENSE")
        .required(),

    icon: Joi.string().max(50).allow(null).optional(),

    color: Joi.string().max(20).allow(null).optional(),
});

export const updateCategorySchema = Joi.object({
    name: Joi.string().trim().max(100),

    transactionType: Joi.string()
        .valid("INCOME", "EXPENSE"),

    icon: Joi.string().max(50).allow(null),

    color: Joi.string().max(20).allow(null),

    isActive: Joi.boolean(),
}).min(1);

export const getCategoriesQuerySchema = Joi.object({
    transactionType: Joi.string()
        .valid("INCOME", "EXPENSE"),

    includeInactive: Joi.boolean().default(false),
    ...paginationQueryFields(),
});

export const categoryIdParamSchema = Joi.object({
    id: uuidSchema().required(),
});