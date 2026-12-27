import Joi from "joi";
import { paginationQueryFields } from "../../common/validation";

export const summaryQuerySchema = Joi.object({
    year: Joi.number()
        .integer()
        .min(2000)
        .max(2100),

    month: Joi.number()
        .integer()
        .min(1)
        .max(12),

    type: Joi.string()
        .valid("INCOME", "EXPENSE"),

    accountId: Joi.string()
        .uuid(),

    categoryId: Joi.string()
        .uuid(),

    startDate: Joi.string()
        .isoDate(),

    endDate: Joi.string()
        .isoDate(),

    ...paginationQueryFields(),
})
    .with("startDate", "endDate")
    .with("endDate", "startDate")
    .custom((value, helpers) => {
        if (
            value.startDate &&
            value.endDate &&
            value.startDate > value.endDate
        ) {
            return helpers.error("date.range");
        }

        if (value.month && !value.year) {
            return helpers.error("month.requiresYear");
        }

        if (
            value.startDate &&
            (value.year || value.month)
        ) {
            return helpers.error("date.conflict");
        }

        return value;
    })
    .messages({
        "date.range": "startDate must be before or equal to endDate",
        "month.requiresYear": "month requires year",
        "date.conflict": "startDate/endDate cannot be combined with year/month",
    });