import { randomBytes, randomUUID, createHash } from "node:crypto";
import bcrypt from "bcrypt";
import { AppDataSource } from "../../data-source";
import { User } from "../../entities/User";
import { AuthSession } from "../../entities/AuthSession";
import { UserDevice } from "../../entities/UserDevice";
import { IsNull } from "typeorm";

const userRepository = AppDataSource.getRepository(User);
const sessionRepository = AppDataSource.getRepository(AuthSession);

const SESSION_TTL_DAYS = Number(process.env.SESSION_TTL_DAYS ?? 7);
const UNKNOWN_DEVICE_NAME = "Unknown device";

function hashToken(token: string): string {
    return createHash("sha256").update(token).digest("hex");
}

function createSessionToken(): string {
    return randomBytes(32).toString("hex");
}

export async function registerUser(data: {
    name: string;
    email: string;
    password: string;
}) {
    const existingUser = await userRepository.findOne({
        where: { email: data.email },
    });

    if (existingUser) {
        throw new Error("EMAIL_ALREADY_EXISTS");
    }

    const passwordHash = await bcrypt.hash(data.password, 12);

    const user = userRepository.create({
        name: data.name,
        email: data.email,
        passwordHash, //แบบย่อเมื่อชื่อ key กับตัวแปรตรงกัน
    });

    await userRepository.save(user);

    return {
        id: user.id,
        name: user.name,
        email: user.email,
    };
}

export async function loginUser(
    email: string,
    password: string,
    deviceId: string,
    deviceName: string,
    meta: {
        ipAddress?: string;
        userAgent?: string;
    },
) {
    const user = await userRepository
        .createQueryBuilder("user")
        .addSelect("user.passwordHash")
        .where("user.email = :email", { email })
        .andWhere("user.deleted_at IS NULL")
        .getOne();

    if (!user) {
        throw new Error("INVALID_CREDENTIALS");
    }

    const passwordMatch = await bcrypt.compare(
        password,
        user.passwordHash,
    );

    if (!passwordMatch) {
        throw new Error("INVALID_CREDENTIALS");
    }

    const token = createSessionToken();
    const tokenHash = hashToken(token);

    const expiresAt = new Date(
        Date.now() + SESSION_TTL_DAYS * 24 * 60 * 60 * 1000,
    );

    await AppDataSource.transaction(async (manager) => {
        const deviceNameToUse = deviceName ? deviceName : meta.userAgent ?? UNKNOWN_DEVICE_NAME;
        const session = manager.create(AuthSession, {
            userId: user.id,
            tokenHash,
            deviceId,
            deviceName: deviceNameToUse,
            expiresAt,
            ipAddress: meta.ipAddress ?? null,
        });

        await manager.save(session);
        const device = manager.create(UserDevice, {
            id: deviceId,
            sessionId: session.id,
            deviceName: deviceNameToUse,
            deviceType: "UNKNOWN",
        });
        await manager.save(device);
    });

    return {
        token,
        expiresAt,
        user: {
            id: user.id,
            name: user.name,
            email: user.email,
        },
    };
}

export async function logoutUser(token: string) {
    const tokenHash = hashToken(token);

    const session = await sessionRepository.findOne({
        where: {
            tokenHash: tokenHash,
            revokedAt: IsNull(),
        },
    });

    if (session) {
        session.revokedAt = new Date();
        await sessionRepository.save(session);
    }
}
