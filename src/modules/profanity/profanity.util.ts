function escapeRegExp(value: string): string {
    return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function maskProfanity(
    note: string | null | undefined,
    profanityWords: string[]
): string | null {
    if (note === undefined || note === null) {
        return null;
    }

    const trimmed = note.trim();

    if (trimmed.length === 0) {
        return null;
    }

    if (profanityWords.length === 0) {
        return trimmed;
    }

    const pattern = profanityWords
        .filter(word => word.trim().length > 0)
        .map(escapeRegExp)
        .join("|");

    if (pattern.length === 0) {
        return trimmed;
    }

    const regex = new RegExp(pattern, "gi");

    return trimmed.replace(regex, "***");
}