import Joi from "joi";
import {
    paginationQueryFields,
    uuidSchema,
} from "../../common/validation";

const accountTypes = ["CASH", "BANK", "CREDIT_CARD", "OTHER"];

export const createAccountSchema = Joi.object({
    name: Joi.string().max(100).required(),

    accountType: Joi.string()
        .valid(...accountTypes)
        .required(),

    initialBalance: Joi.string()
        .pattern(/^\d{1,12}(\.\d{1,2})?$/)
        .default("0"),

    currency: Joi.string()
        .length(3)
        .uppercase()
        .default("THB"),
});

export const updateAccountSchema = Joi.object({
    name: Joi.string().max(100),

    accountType: Joi.string().valid(...accountTypes),

    currency: Joi.string().length(3).uppercase(),

    isActive: Joi.boolean(),
}).min(1);

export const getAccountsQuerySchema = Joi.object({
    includeInactive: Joi.boolean().default(false),
    ...paginationQueryFields(),
});

export const accountIdParamSchema = Joi.object({
    id: uuidSchema().required(),
});