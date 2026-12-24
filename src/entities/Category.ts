import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, ManyToOne, OneToMany, JoinColumn } from "typeorm";
import { User } from "./User";
import { Transaction } from "./Transaction";

@Entity({ name: "categories" })
export class Category {
  @PrimaryGeneratedColumn("uuid") id!: string;
  @Column({ name: "user_id", type: "uuid" }) userId!: string;
  @Column({ type: "varchar", length: 100 }) name!: string;
  @Column({ name: "transaction_type", type: "varchar", length: 10 }) transactionType!: "INCOME" | "EXPENSE";
  @Column({ type: "varchar", length: 50, nullable: true }) icon!: string | null;
  @Column({ type: "varchar", length: 20, nullable: true }) color!: string | null;
  @Column({ name: "is_active", type: "boolean", default: true }) isActive!: boolean;
  @CreateDateColumn({ name: "created_at", type: "timestamptz" }) createdAt!: Date;
  @UpdateDateColumn({ name: "updated_at", type: "timestamptz" }) updatedAt!: Date;
  @ManyToOne(() => User, x => x.categories, { onDelete: "RESTRICT" }) @JoinColumn({ name: "user_id" }) user!: User;
  @OneToMany(() => Transaction, x => x.category) transactions!: Transaction[];
}
