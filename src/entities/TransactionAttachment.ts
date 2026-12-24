import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, ManyToOne, JoinColumn } from "typeorm";
import { Transaction } from "./Transaction";

@Entity({ name: "transaction_attachments" })
export class TransactionAttachment {
  @PrimaryGeneratedColumn("uuid") id!: string;
  @Column({ name: "transaction_id", type: "uuid" }) transactionId!: string;
  @Column({ name: "file_name", type: "varchar", length: 255 }) fileName!: string;
  @Column({ name: "storage_key", type: "varchar", length: 500, unique: true }) storageKey!: string;
  @Column({ name: "mime_type", type: "varchar", length: 100 }) mimeType!: string;
  @Column({ name: "file_size", type: "bigint" }) fileSize!: string;
  @CreateDateColumn({ name: "created_at", type: "timestamptz" }) createdAt!: Date;
  @ManyToOne(() => Transaction, x => x.attachments, { onDelete: "RESTRICT" }) @JoinColumn({ name: "transaction_id" }) transaction!: Transaction;
}
