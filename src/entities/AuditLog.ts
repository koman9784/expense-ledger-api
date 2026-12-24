import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, ManyToOne, JoinColumn } from "typeorm";
import { User } from "./User";
import { Transaction } from "./Transaction";

@Entity({ name: "audit_logs" })
export class AuditLog {
  @PrimaryGeneratedColumn("uuid") id!: string;
  @Column({ name: "user_id", type: "uuid" }) userId!: string;
  @Column({ name: "transaction_id", type: "uuid", nullable: true }) transactionId!: string | null;
  @Column({ type: "varchar", length: 30 }) action!: "CREATE" | "UPDATE" | "DELETE" | "RESTORE";
  @Column({ type: "jsonb", default: () => "'{}'::jsonb" }) changes!: Record<string, unknown>;
  @CreateDateColumn({ name: "created_at", type: "timestamptz" }) createdAt!: Date;
  @ManyToOne(() => User, x => x.auditLogs, { onDelete: "RESTRICT" }) @JoinColumn({ name: "user_id" }) user!: User;
  @ManyToOne(() => Transaction, x => x.auditLogs, { nullable: true, onDelete: "SET NULL" }) @JoinColumn({ name: "transaction_id" }) transaction!: Transaction | null;
}
