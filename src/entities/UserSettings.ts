import { Entity, PrimaryGeneratedColumn, Column, UpdateDateColumn, OneToOne, JoinColumn } from "typeorm";
import { User } from "./User";

@Entity({ name: "user_settings" })
export class UserSettings {
  @PrimaryGeneratedColumn("uuid") id!: string;
  @Column({ name: "user_id", type: "uuid", unique: true }) userId!: string;
  @Column({ type: "varchar", length: 10, default: "th" }) locale!: string;
  @Column({ type: "varchar", length: 3, default: "THB" }) currency!: string;
  @Column({ type: "varchar", length: 50, default: "Asia/Bangkok" }) timezone!: string;
  @Column({ name: "month_start_day", type: "integer", default: 1 }) monthStartDay!: number;
  @UpdateDateColumn({ name: "updated_at", type: "timestamptz" }) updatedAt!: Date;
  @OneToOne(() => User, x => x.settings, { onDelete: "CASCADE" }) @JoinColumn({ name: "user_id" }) user!: User;
}
