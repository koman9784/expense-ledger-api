// import { AppDataSource } from "../../config/database";
import { AppDataSource } from "../../data-source";
import { ProfanityTerm } from "../../entities/ProfanityTerm";
import type { EntityManager } from "typeorm";
import { createPaginatedResponse } from "../../common/pagination";

const profanityRepository =
    AppDataSource.getRepository(ProfanityTerm);

/* Manage Active Profanity */
export async function getActiveProfanityWords(
    manager?: EntityManager
): Promise<string[]> {
    const repository = manager
        ? manager.getRepository(ProfanityTerm)
        : AppDataSource.getRepository(ProfanityTerm);

    const terms = await repository.find({
        where: {
            isActive: true,
        },
        select: {
            term: true,
        },
    });

    return terms.map(item => item.term);
}

/* Manage CRUD Profanity */
export async function createProfanity(
    data: CreateProfanityInput
) {
    const term = data.term.trim();
    const normalizedTerm = normalizeTerm(term);

    const existingTerm = await profanityRepository.findOne({
        where: {
            normalizedTerm,
        },
    });

    if (existingTerm) {
        throw new Error("PROFANITY_ALREADY_EXISTS");
    }

    const profanity = profanityRepository.create({
        term,
        normalizedTerm,
        isActive: true,
    });

    return profanityRepository.save(profanity);
}

export async function getProfanityList(
    options: GetProfanityListOptions
) {
    const { page, limit } = options;
    const query = profanityRepository
        .createQueryBuilder("profanity")
        .orderBy("profanity.createdAt", "DESC");

    if (!options.includeInactive) {
        query.where("profanity.isActive = :isActive", {
            isActive: true,
        });
    }

    const [data, total] = await query
        .skip((page - 1) * limit)
        .take(limit)
        .getManyAndCount();

    return createPaginatedResponse(data, page, limit, total);
}

export async function getProfanityById(id: string) {
    const profanity = await profanityRepository.findOne({
        where: {
            id,
        },
    });

    if (!profanity) {
        throw new Error("PROFANITY_NOT_FOUND");
    }

    return profanity;
}

export async function updateProfanity(
    id: string,
    data: UpdateProfanityInput
) {
    const profanity = await profanityRepository.findOne({
        where: {
            id,
        },
    });

    if (!profanity) {
        throw new Error("PROFANITY_NOT_FOUND");
    }

    if (data.term !== undefined) {
        const term = data.term.trim();
        const normalizedTerm = normalizeTerm(term);

        const existingTerm = await profanityRepository.findOne({
            where: {
                normalizedTerm,
            },
        });

        if (existingTerm && existingTerm.id !== id) {
            throw new Error("PROFANITY_ALREADY_EXISTS");
        }

        profanity.term = term;
        profanity.normalizedTerm = normalizedTerm;
    }

    if (data.isActive !== undefined) {
        profanity.isActive = data.isActive;
    }

    return profanityRepository.save(profanity);
}

export async function deactivateProfanity(id: string) {
    const profanity = await profanityRepository.findOne({
        where: {
            id,
        },
    });

    if (!profanity) {
        throw new Error("PROFANITY_NOT_FOUND");
    }

    profanity.isActive = false;

    return profanityRepository.save(profanity);
}

export interface CreateProfanityInput {
    term: string;
}

export interface UpdateProfanityInput {
    term?: string;
    isActive?: boolean;
}

export interface GetProfanityListOptions {
    includeInactive?: boolean;
    page: number;
    limit: number;
}

function normalizeTerm(term: string): string {
    return term.trim().toLowerCase();
}
