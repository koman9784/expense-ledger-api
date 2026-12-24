import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, DeleteDateColumn, ManyToOne, OneToMany, JoinColumn } from "typeorm";
import { User } from "./User";
import { Account } from "./Account";
import { Category } from "./Category";
import { TransactionAttachment } from "./TransactionAttachment";
import { AuditLog } from "./AuditLog";

@Entity({ name: "transactions" })
export class Transaction {
  @PrimaryGeneratedColumn("uuid") id!: string;
  @Column({ name: "user_id", type: "uuid" }) userId!: string;
  @Column({ name: "account_id", type: "uuid" }) accountId!: string;
  @Column({ name: "category_id", type: "uuid" }) categoryId!: string;
  @Column({ name: "transaction_type", type: "varchar", length: 10 }) transactionType!: "INCOME" | "EXPENSE";
  @Column({ type: "numeric", precision: 14, scale: 2 }) amount!: string;
  @Column({ name: "transaction_date", type: "date" }) transactionDate!: string;
  @Column({ type: "varchar", length: 1000, nullable: true }) note!: string | null;
  @CreateDateColumn({ name: "created_at", type: "timestamptz" }) createdAt!: Date;
  @UpdateDateColumn({ name: "updated_at", type: "timestamptz" }) updatedAt!: Date;
  @DeleteDateColumn({ name: "deleted_at", type: "timestamptz", nullable: true }) deletedAt!: Date | null;
  @ManyToOne(() => User, x => x.transactions, { onDelete: "RESTRICT" }) @JoinColumn({ name: "user_id" }) user!: User;
  @ManyToOne(() => Account, x => x.transactions, { onDelete: "RESTRICT" }) @JoinColumn({ name: "account_id" }) account!: Account;
  @ManyToOne(() => Category, x => x.transactions, { onDelete: "RESTRICT" }) @JoinColumn({ name: "category_id" }) category!: Category;
  @OneToMany(() => TransactionAttachment, x => x.transaction) attachments!: TransactionAttachment[];
  @OneToMany(() => AuditLog, x => x.transaction) auditLogs!: AuditLog[];
}
