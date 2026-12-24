import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, OneToOne, JoinColumn } from "typeorm";
import { AuthSession } from "./AuthSession";

@Entity({ name: "user_devices" })
export class UserDevice {
  @PrimaryGeneratedColumn("uuid") id!: string;
  @Column({ name: "session_id", type: "uuid", unique: true }) sessionId!: string;
  @Column({ name: "device_name", type: "varchar", length: 255 }) deviceName!: string;
  @Column({ name: "device_type", type: "varchar", length: 50, default: "UNKNOWN" }) deviceType!: "DESKTOP" | "MOBILE" | "TABLET" | "UNKNOWN";
  @Column({ name: "last_active_at", type: "timestamptz", default: () => "NOW()" }) lastActiveAt!: Date;
  @OneToOne(() => AuthSession, x => x.device, { onDelete: "CASCADE" }) @JoinColumn({ name: "session_id" }) session!: AuthSession;
}
