

import Joi from "joi";
import { uuidSchema } from "../../common/validation";

const transactionTypes = ["INCOME", "EXPENSE"];

export const createTransactionSchema = Joi.object({
    accountId: uuidSchema().required(),

    categoryId: uuidSchema().required(),

    transactionType: Joi.string()
        .valid(...transactionTypes)
        .required(),

    amount: Joi.string()
        .pattern(/^\d{1,12}(\.\d{1,2})?$/)
        .custom((value, helpers) => {
            if (Number(value) <= 0) {
                return helpers.error("number.positive");
            }

            return value;
        })
        .required(),

    transactionDate: Joi.string()
        .isoDate()
        .required(),

    note: Joi.string()
        .max(1000)
        .allow(null, "")
        .optional(),
});

export const updateTransactionSchema = Joi.object({
    accountId: uuidSchema(),

    categoryId: uuidSchema(),

    transactionType: Joi.string().valid(...transactionTypes),

    amount: Joi.string()
        .pattern(/^\d{1,12}(\.\d{1,2})?$/)
        .custom((value, helpers) => {
            if (Number(value) <= 0) {
                return helpers.error("number.positive");
            }

            return value;
        }),

    transactionDate: Joi.string().isoDate(),

    note: Joi.string().max(1000).allow(null, ""),
}).min(1);

export const removeAttachmentIdsSchema = Joi.array()
    .items(Joi.string().uuid())
    .unique()
    .max(5);

export const getTransactionsQuerySchema = Joi.object({
    accountId: uuidSchema(),
    categoryId: uuidSchema(),

    transactionType: Joi.string()
        .valid("INCOME", "EXPENSE"),

    includeDeleted: Joi.boolean().default(false),

    startDate: Joi.string().pattern(/^\d{4}-\d{2}-\d{2}$/),
    endDate: Joi.string().pattern(/^\d{4}-\d{2}-\d{2}$/),

    page: Joi.number().integer().min(1).default(1),

    limit: Joi.number()
        .integer()
        .valid(10, 20, 50, 100)
        .default(10),
}).custom((value, helpers) => {
    if (
        value.startDate &&
        value.endDate &&
        value.startDate > value.endDate
    ) {
        return helpers.error("date.range");
    }

    return value;
});

export const transactionIdParamSchema = Joi.object({
    id: uuidSchema().required(),
});
