import fs from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";

const STORAGE_ROOT = path.resolve(
    process.cwd(),
    "uploads"
);

const SLIP_DIRECTORY = path.join(
    STORAGE_ROOT,
    "slips"
);

const MIME_EXTENSION_MAP: Record<string, string> = {
    "image/jpeg": ".jpg",
    "image/png": ".png",
    "image/webp": ".webp",
};

function getFilePath(storageKey: string): string {
    const resolvedPath = path.resolve(
        STORAGE_ROOT,
        storageKey
    );

    if (!resolvedPath.startsWith(STORAGE_ROOT + path.sep)) {
        throw new Error("Invalid storage key");
    }

    return resolvedPath;
}

export async function saveStoredFile(
    buffer: Buffer,
    mimeType: string
): Promise<string> {
    const extension = MIME_EXTENSION_MAP[mimeType];

    if (!extension) {
        throw new Error("Unsupported file type");
    }

    await fs.mkdir(SLIP_DIRECTORY, {
        recursive: true,
    });

    const fileName = `${randomUUID()}${extension}`;
    const storageKey = `slips/${fileName}`;
    const filePath = getFilePath(storageKey);

    await fs.writeFile(filePath, buffer, {
        flag: "wx",
    });

    return storageKey;
}

export async function deleteStoredFiles(
    storageKeys: string[]
): Promise<void> {
    const results = await Promise.allSettled(
        storageKeys.map(async (storageKey) => {
            const filePath = getFilePath(storageKey);

            await fs.unlink(filePath);
        })
    );

    const failed = results.filter(
        (result) =>
            result.status === "rejected"
    );

    if (failed.length > 0) {
        throw new Error(
            `Failed to delete ${failed.length} stored file(s)`
        );
    }
}