import Joi from "joi";
import { uuidSchema } from "../../common/validation";

export const deviceIdParamSchema = Joi.object({
    id: uuidSchema().required(),
});