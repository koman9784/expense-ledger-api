import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, ManyToOne, OneToMany, JoinColumn } from "typeorm";
import { User } from "./User";
import { Transaction } from "./Transaction";

@Entity({ name: "accounts" })
export class Account {
  @PrimaryGeneratedColumn("uuid") id!: string;
  @Column({ name: "user_id", type: "uuid" }) userId!: string;
  @Column({ type: "varchar", length: 100 }) name!: string;
  @Column({ name: "account_type", type: "varchar", length: 30 }) accountType!: "CASH" | "BANK" | "CREDIT_CARD" | "OTHER";
  @Column({ name: "initial_balance", type: "numeric", precision: 14, scale: 2, default: 0 }) initialBalance!: string;
  @Column({ type: "varchar", length: 3, default: "THB" }) currency!: string;
  @Column({ name: "is_active", type: "boolean", default: true }) isActive!: boolean;
  @CreateDateColumn({ name: "created_at", type: "timestamptz" }) createdAt!: Date;
  @UpdateDateColumn({ name: "updated_at", type: "timestamptz" }) updatedAt!: Date;
  @ManyToOne(() => User, x => x.accounts, { onDelete: "RESTRICT" }) @JoinColumn({ name: "user_id" }) user!: User;
  @OneToMany(() => Transaction, x => x.account) transactions!: Transaction[];
}
