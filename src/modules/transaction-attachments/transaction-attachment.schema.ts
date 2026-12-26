// src/modules/transaction-attachments/transaction-attachment.schema.ts

import Joi from "joi";
import { uuidSchema } from "../../common/validation";

export const transactionIdParamSchema = Joi.object({
    transactionId: uuidSchema().required(),
});

export const attachmentIdParamSchema = Joi.object({
    id: uuidSchema().required(),
});