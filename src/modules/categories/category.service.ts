import { AppDataSource } from "../../data-source";
import { Category } from "../../entities/Category";

const categoryRepository = AppDataSource.getRepository(Category);

export async function createCategory(
    userId: string,
    data: {
        name: string;
        transactionType: Category["transactionType"];
        icon?: string | null;
        color?: string | null;
    },
) {
    const category = categoryRepository.create({
        userId,
        name: data.name,
        transactionType: data.transactionType,
        icon: data.icon ?? null,
        color: data.color ?? null,
        isActive: true,
    });

    return categoryRepository.save(category);
}

export async function getCategories(
    userId: string,
    filters: {
        transactionType?: Category["transactionType"];
        includeInactive?: boolean;
    },
) {
    const query = categoryRepository
        .createQueryBuilder("category")
        .where("category.userId = :userId", { userId });

    if (filters.transactionType) {
        query.andWhere(
            "category.transactionType = :transactionType",
            { transactionType: filters.transactionType },
        );
    }

    if (!filters.includeInactive) {
        query.andWhere("category.isActive = :isActive", {
            isActive: true,
        });
    }

    return query.orderBy("category.createdAt", "DESC").getMany();

    /* Repository Find */
    // return categoryRepository.find({
    //     where: {
    //         userId,
    //         ...(filters.transactionType
    //             ? { transactionType: filters.transactionType }
    //             : {}),
    //         ...(!filters.includeInactive ? { isActive: true } : {}),
    //     },
    //     order: {
    //         createdAt: "DESC",
    //     },
    // });
}

export async function getCategoryById(
    userId: string,
    categoryId: string,
) {
    return categoryRepository.findOne({
        where: {
            id: categoryId,
            userId,
        },
    });
}

export async function updateCategory(
    userId: string,
    categoryId: string,
    data: {
        name?: string;
        transactionType?: Category["transactionType"];
        icon?: string | null;
        color?: string | null;
        isActive?: boolean;
    },
) {
    const category = await getCategoryById(userId, categoryId);

    if (!category) {
        return null;
    }

    Object.assign(category, data);

    return categoryRepository.save(category);
}

export async function deactivateCategory(
    userId: string,
    categoryId: string,
) {
    const category = await getCategoryById(userId, categoryId);

    if (!category) {
        return null;
    }

    category.isActive = false;

    return categoryRepository.save(category);
}