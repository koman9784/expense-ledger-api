import Joi from "joi";
import { uuidSchema } from "../../common/validation";

export const registerSchema = Joi.object({
  name: Joi.string().trim().min(2).max(100).required(),

  email: Joi.string().trim().lowercase().email().max(255).required(),

  password: Joi.string().min(8).max(72).required(),
});

export const loginSchema = Joi.object({
  email: Joi.string().trim().lowercase().email().max(255).required(),

  password: Joi.string().min(1).max(72).required(),

  deviceId: uuidSchema().required(),

  deviceName: Joi.string().trim().min(2).max(100).required()
});