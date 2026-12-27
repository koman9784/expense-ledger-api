import { AppDataSource } from "../../data-source";
import { AuthSession } from "../../entities/AuthSession";
import { UserDevice } from "../../entities/UserDevice";

export async function getUserDevices(userId: string) {
    const sessions = await AppDataSource
        .getRepository(AuthSession)
        .createQueryBuilder("session")
        .leftJoin(
            UserDevice,
            "device",
            "device.sessionId = session.id"
        )
        .where("session.userId = :userId", { userId })
        .andWhere("session.revokedAt IS NULL")
        .select([
            "session.id AS \"sessionId\"",
            "session.deviceId AS \"deviceId\"",
            "session.deviceName AS \"deviceName\"",
            "session.ipAddress AS \"ipAddress\"",
            "session.lastActiveAt AS \"lastActiveAt\"",
            "session.expiresAt AS \"expiresAt\"",
            "session.revokedAt AS \"revokedAt\"",
            "session.createdAt AS \"loginAt\"",
            "device.deviceType AS \"deviceType\"",
        ])
        .orderBy("session.createdAt", "DESC")
        .getRawMany();

    return sessions;
}

export async function getDeviceDetail(
    userId: string,
    deviceId: string
) {
    const sessionRepository =
        AppDataSource.getRepository(AuthSession);

    const session = await sessionRepository.findOne({
        where: {
            userId,
            deviceId,
        },
    });

    if (!session) {
        throw new Error("Device not found");
    }

    const device = await AppDataSource
        .getRepository(UserDevice)
        .findOne({
            where: {
                id: session.deviceId,
                sessionId: session.id,
            },
        });

    return {
        sessionId: session.id,
        deviceId: session.deviceId,
        deviceName: session.deviceName,
        deviceType: device?.deviceType ?? "UNKNOWN",
        ipAddress: session.ipAddress,
        lastActiveAt: session.lastActiveAt,
        expiresAt: session.expiresAt,
        revokedAt: session.revokedAt,
        loginAt: session.createdAt,
    };
}
export async function logoutDevice(
    userId: string,
    deviceId: string
) {
    return AppDataSource.transaction(async (manager) => {
        const sessionRepository =
            manager.getRepository(AuthSession);

        const sessions = await sessionRepository
            .createQueryBuilder("session")
            .where("session.userId = :userId", {
                userId,
            })
            .andWhere("session.deviceId = :deviceId", {
                deviceId,
            })
            .andWhere("session.revokedAt IS NULL")
            .getMany();

        if (sessions.length === 0) {
            throw new Error("Device session not found");
        }

        const revokedAt = new Date();

        for (const session of sessions) {
            session.revokedAt = revokedAt;
        }

        await sessionRepository.save(sessions);

        return {
            deviceId,
            revokedSessions: sessions.length,
            revokedAt,
        };
    });
}
export async function logoutAllDevices(
    userId: string
) {
    const result = await AppDataSource
        .getRepository(AuthSession)
        .createQueryBuilder()
        .update(AuthSession)
        .set({
            revokedAt: new Date(),
        })
        .where("userId = :userId", {
            userId,
        })
        .andWhere("revokedAt IS NULL")
        .execute();

    return {
        revokedSessions: result.affected ?? 0,
    };
}