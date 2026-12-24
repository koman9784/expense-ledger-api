import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, DeleteDateColumn, OneToMany, OneToOne } from "typeorm";
import { Account } from "./Account";
import { Category } from "./Category";
import { Transaction } from "./Transaction";
import { AuthSession } from "./AuthSession";
import { UserSettings } from "./UserSettings";
import { ImportExportJob } from "./ImportExportJob";
import { AuditLog } from "./AuditLog";

@Entity({ name: "users" })
export class User {
  @PrimaryGeneratedColumn("uuid") id!: string;
  @Column({ type: "varchar", length: 255 }) email!: string;
  @Column({ name: "password_hash", type: "varchar", length: 255, select: false }) passwordHash!: string;
  @Column({ type: "varchar", length: 100 }) name!: string;
  @Column({ name: "preferred_locale", type: "varchar", length: 10, default: "th" }) preferredLocale!: string;
  @CreateDateColumn({ name: "created_at", type: "timestamptz" }) createdAt!: Date;
  @UpdateDateColumn({ name: "updated_at", type: "timestamptz" }) updatedAt!: Date;
  @DeleteDateColumn({ name: "deleted_at", type: "timestamptz", nullable: true }) deletedAt!: Date | null;
  @OneToMany(() => Account, x => x.user) accounts!: Account[];
  @OneToMany(() => Category, x => x.user) categories!: Category[];
  @OneToMany(() => Transaction, x => x.user) transactions!: Transaction[];
  @OneToMany(() => AuthSession, x => x.user) sessions!: AuthSession[];
  @OneToOne(() => UserSettings, x => x.user) settings!: UserSettings;
  @OneToMany(() => ImportExportJob, x => x.user) importExportJobs!: ImportExportJob[];
  @OneToMany(() => AuditLog, x => x.user) auditLogs!: AuditLog[];
}
