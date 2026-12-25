import Joi from "joi";

export function uuidSchema() {
    return Joi.string().uuid();
}
