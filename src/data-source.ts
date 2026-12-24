import "reflect-metadata";
import "dotenv/config";

import { DataSource } from "typeorm";

import {
  User,
  Account,
  Category,
  Transaction,
  TransactionAttachment,
  AuthSession,
  UserDevice,
  UserSettings,
  ImportExportJob,
  AuditLog,
  ProfanityTerm,
} from "./entities";

import { InitialSchema1700000000000 } from "./migrations/1700000000000-InitialSchema";

export const AppDataSource = new DataSource({
  type: "postgres",
  url: process.env.DATABASE_URL,

  entities: [
    User,
    Account,
    Category,
    Transaction,
    TransactionAttachment,
    AuthSession,
    UserDevice,
    UserSettings,
    ImportExportJob,
    AuditLog,
    ProfanityTerm,
  ],

  migrations: [InitialSchema1700000000000],

  synchronize: false,
  migrationsRun: false,
  logging: true,
});