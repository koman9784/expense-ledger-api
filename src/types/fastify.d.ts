import type { AuthSession } from "../entities/AuthSession";
import type { User } from "../entities/User";

declare module "fastify" {
  interface FastifyRequest {
    currentUser: User | null;
    currentSession: AuthSession | null;
  }
}