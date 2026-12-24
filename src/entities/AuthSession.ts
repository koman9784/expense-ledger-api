import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, ManyToOne, OneToOne, JoinColumn } from "typeorm";
import { User } from "./User";
import { UserDevice } from "./UserDevice";

@Entity({ name: "auth_sessions" })
export class AuthSession {
  @PrimaryGeneratedColumn("uuid") id!: string;
  @Column({ name: "user_id", type: "uuid" }) userId!: string;
  @Column({ name: "token_hash", type: "varchar", length: 255, unique: true, select: false }) tokenHash!: string;
  @Column({ name: "device_id", type: "uuid" }) deviceId!: string;
  @Column({ name: "device_name", type: "varchar", length: 255, nullable: true }) deviceName!: string | null;
  @Column({ name: "ip_address", type: "inet", nullable: true }) ipAddress!: string | null;
  @Column({ name: "last_active_at", type: "timestamptz", default: () => "NOW()" }) lastActiveAt!: Date;
  @Column({ name: "expires_at", type: "timestamptz" }) expiresAt!: Date;
  @Column({ name: "revoked_at", type: "timestamptz", nullable: true }) revokedAt!: Date | null;
  @CreateDateColumn({ name: "created_at", type: "timestamptz" }) createdAt!: Date;
  @ManyToOne(() => User, x => x.sessions, { onDelete: "CASCADE" }) @JoinColumn({ name: "user_id" }) user!: User;
  @OneToOne(() => UserDevice, x => x.session) device!: UserDevice;
}
