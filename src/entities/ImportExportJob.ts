import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, ManyToOne, JoinColumn } from "typeorm";
import { User } from "./User";

@Entity({ name: "import_export_jobs" })
export class ImportExportJob {
  @PrimaryGeneratedColumn("uuid") id!: string;
  @Column({ name: "user_id", type: "uuid" }) userId!: string;
  @Column({ name: "job_type", type: "varchar", length: 20 }) jobType!: "IMPORT" | "EXPORT";
  @Column({ name: "file_format", type: "varchar", length: 20 }) fileFormat!: "CSV" | "XLSX" | "JSON" | "GOOGLE_SHEETS";
  @Column({ type: "varchar", length: 20, default: "PENDING" }) status!: "PENDING" | "PROCESSING" | "COMPLETED" | "FAILED";
  @Column({ type: "jsonb", default: () => "'{}'::jsonb" }) filters!: Record<string, unknown>;
  @Column({ type: "jsonb", default: () => "'{}'::jsonb" }) result!: Record<string, unknown>;
  @CreateDateColumn({ name: "created_at", type: "timestamptz" }) createdAt!: Date;
  @Column({ name: "completed_at", type: "timestamptz", nullable: true }) completedAt!: Date | null;
  @ManyToOne(() => User, x => x.importExportJobs, { onDelete: "CASCADE" }) @JoinColumn({ name: "user_id" }) user!: User;
}
