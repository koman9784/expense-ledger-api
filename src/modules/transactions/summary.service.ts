import { AppDataSource } from "../../data-source";
import { Transaction } from "../../entities/Transaction";
import {
    createPaginatedResponse,
    paginate,
} from "../../common/pagination";
import type {
    PaginatedSummaryFilter,
    SummaryFilter,
} from "./transaction.types";


function createSummaryQuery(
    userId: string,
    filter: SummaryFilter
) {
    const query = AppDataSource
        .getRepository(Transaction)
        .createQueryBuilder("transaction")
        .where("transaction.userId = :userId", {
            userId,
        })
        .andWhere("transaction.deletedAt IS NULL");

    if (filter.year) {
        query.andWhere(
            "EXTRACT(YEAR FROM transaction.transactionDate) = :year",
            { year: filter.year }
        );
    }

    if (filter.month) {
        query.andWhere(
            "EXTRACT(MONTH FROM transaction.transactionDate) = :month",
            { month: filter.month }
        );
    }

    if (filter.type) {
        query.andWhere(
            "transaction.transactionType = :type",
            { type: filter.type }
        );
    }

    if (filter.accountId) {
        query.andWhere(
            "transaction.accountId = :accountId",
            { accountId: filter.accountId }
        );
    }

    if (filter.categoryId) {
        query.andWhere(
            "transaction.categoryId = :categoryId",
            { categoryId: filter.categoryId }
        );
    }

    if (filter.startDate) {
        query.andWhere(
            "transaction.transactionDate >= :startDate",
            { startDate: filter.startDate }
        );
    }

    if (filter.endDate) {
        query.andWhere(
            "transaction.transactionDate <= :endDate",
            { endDate: filter.endDate }
        );
    }

    return query;
}

function formatSummaryTransaction(transaction: Transaction) {
    return {
        id: transaction.id,
        transactionType: transaction.transactionType,
        amount: transaction.amount,
        transactionDate: transaction.transactionDate,
        account: transaction.account
            ? {
                id: transaction.account.id,
                name: transaction.account.name,
                currency: transaction.account.currency,
            }
            : null,
        category: transaction.category
            ? {
                id: transaction.category.id,
                name: transaction.category.name,
                icon: transaction.category.icon,
                color: transaction.category.color,
            }
            : null,
        note: transaction.note,
        attachments: transaction.attachments?.map((attachment) => ({
            id: attachment.id,
            fileName: attachment.fileName,
            mimeType: attachment.mimeType,
            fileSize: attachment.fileSize,
        })) ?? [],
    };
}

export async function getSummaryOverview(
    userId: string,
    filter: SummaryFilter
) {
    const query = createSummaryQuery(userId, filter);

    const result = await query
        .select(
            `COALESCE(
                SUM(
                    CASE
                        WHEN transaction.transactionType = 'INCOME'
                        THEN transaction.amount
                        ELSE 0
                    END
                ), 0
            )`,
            "totalIncome"
        )
        .addSelect(
            `COALESCE(
                SUM(
                    CASE
                        WHEN transaction.transactionType = 'EXPENSE'
                        THEN transaction.amount
                        ELSE 0
                    END
                ), 0
            )`,
            "totalExpense"
        )
        .addSelect("COUNT(transaction.id)", "transactionCount")
        .addSelect(
            `COUNT(
                CASE
                    WHEN transaction.transactionType = 'INCOME'
                    THEN 1
                END
            )`,
            "incomeCount"
        )
        .addSelect(
            `COUNT(
                CASE
                    WHEN transaction.transactionType = 'EXPENSE'
                    THEN 1
                END
            )`,
            "expenseCount"
        )
        .getRawOne();

    const transactions = await createSummaryQuery(userId, filter)
        .leftJoinAndSelect("transaction.account", "account")
        .leftJoinAndSelect("transaction.category", "category")
        .leftJoinAndSelect("transaction.attachments", "attachments")
        .orderBy("transaction.transactionDate", "DESC")
        .addOrderBy("transaction.createdAt", "DESC")
        .addOrderBy("transaction.id", "DESC")
        .getMany();

    const totalIncome = Number(result.totalIncome);
    const totalExpense = Number(result.totalExpense);

    return {
        totalIncome: result.totalIncome,
        totalExpense: result.totalExpense,
        netAmount: (totalIncome - totalExpense).toFixed(2),
        transactionCount: Number(result.transactionCount),
        incomeCount: Number(result.incomeCount),
        expenseCount: Number(result.expenseCount),
        transactions: transactions.map(formatSummaryTransaction),
    };
}

// export async function getSummaryByDay(
//     userId: string,
//     filter: SummaryFilter
// ) {
//     return createSummaryQuery(userId, filter)
//         .select("transaction.transactionDate", "date")
//         .addSelect(
//             `SUM(
//                 CASE
//                     WHEN transaction.transactionType = 'INCOME'
//                     THEN transaction.amount
//                     ELSE 0
//                 END
//             )`,
//             "income"
//         )
//         .addSelect(
//             `SUM(
//                 CASE
//                     WHEN transaction.transactionType = 'EXPENSE'
//                     THEN transaction.amount
//                     ELSE 0
//                 END
//             )`,
//             "expense"
//         )
//         .addSelect("COUNT(transaction.id)", "count")
//         .groupBy("transaction.transactionDate")
//         .orderBy("transaction.transactionDate", "ASC")
//         .getRawMany();
// }

export async function getSummaryByDay(
    userId: string,
    filters: PaginatedSummaryFilter
) {
    const dates = await createSummaryQuery(userId, filters)
        .select("transaction.transactionDate", "date")
        .groupBy("transaction.transactionDate")
        .orderBy("transaction.transactionDate", "ASC")
        .getRawMany<{ date: string }>();

    const paginatedDates = paginate(
        dates,
        filters.page,
        filters.limit,
    );

    if (paginatedDates.data.length === 0) {
        return createPaginatedResponse(
            [],
            filters.page,
            filters.limit,
            paginatedDates.pagination.total,
        );
    }

    const transactions = await createSummaryQuery(userId, filters)
        .andWhere(
            "transaction.transactionDate IN (:...dates)",
            {
                dates: paginatedDates.data.map(({ date }) => date),
            },
        )
        .leftJoinAndSelect("transaction.account", "account")
        .leftJoinAndSelect("transaction.category", "category")
        .leftJoinAndSelect("transaction.attachments", "attachments")
        .orderBy("transaction.transactionDate", "ASC")
        .getMany();

    const grouped = new Map<string, any>();

    for (const transaction of transactions) {
        const date = new Date(transaction.transactionDate)
            .toISOString()
            .split("T")[0];

        if (!grouped.has(date)) {
            grouped.set(date, {
                date,
                income: 0,
                expense: 0,
                netAmount: 0,
                incomeCount: 0,
                expenseCount: 0,
                count: 0,
                transactions: [],
            });
        }

        const summary = grouped.get(date);
        const amount = Number(transaction.amount);

        if (transaction.transactionType === "INCOME") {
            summary.income += amount;
            summary.incomeCount++;
        } else {
            summary.expense += amount;
            summary.expenseCount++;
        }

        summary.netAmount = summary.income - summary.expense;
        summary.count++;

        summary.transactions.push(formatSummaryTransaction(transaction));
    }

    return createPaginatedResponse(
        Array.from(grouped.values()),
        filters.page,
        filters.limit,
        paginatedDates.pagination.total,
    );
}

export async function getSummaryByCategory(
    userId: string,
    filter: PaginatedSummaryFilter
) {
    const groups = await createSummaryQuery(userId, filter)
        .innerJoin(
            "transaction.category",
            "category"
        )
        .select("category.id", "categoryId")
        .addSelect("category.name", "categoryName")
        .addSelect(
            "transaction.transactionType",
            "transactionType"
        )
        .addSelect(
            "SUM(transaction.amount)",
            "totalAmount"
        )
        .addSelect(
            "COUNT(transaction.id)",
            "transactionCount"
        )
        .groupBy("category.id")
        .addGroupBy("category.name")
        .addGroupBy("transaction.transactionType")
        .orderBy("SUM(transaction.amount)", "DESC")
        .addOrderBy("category.id", "ASC")
        .addOrderBy("transaction.transactionType", "ASC")
        .getRawMany<{
            categoryId: string;
            categoryName: string;
            transactionType: Transaction["transactionType"];
            totalAmount: string;
            transactionCount: string;
        }>();

    const page = paginate(groups, filter.page, filter.limit);

    if (page.data.length === 0) {
        return page;
    }

    const transactions = await createSummaryQuery(userId, filter)
        .andWhere("transaction.categoryId IN (:...categoryIds)", {
            categoryIds: [...new Set(page.data.map(group => group.categoryId))],
        })
        .leftJoinAndSelect("transaction.account", "account")
        .leftJoinAndSelect("transaction.category", "category")
        .leftJoinAndSelect("transaction.attachments", "attachments")
        .orderBy("transaction.transactionDate", "DESC")
        .addOrderBy("transaction.createdAt", "DESC")
        .addOrderBy("transaction.id", "DESC")
        .getMany();

    const groupedTransactions = new Map<string, ReturnType<typeof formatSummaryTransaction>[]>();
    for (const transaction of transactions) {
        const key = `${transaction.categoryId}:${transaction.transactionType}`;
        const group = groupedTransactions.get(key) ?? [];
        group.push(formatSummaryTransaction(transaction));
        groupedTransactions.set(key, group);
    }

    return {
        ...page,
        data: page.data.map(group => ({
            ...group,
            transactions: groupedTransactions.get(
                `${group.categoryId}:${group.transactionType}`
            ) ?? [],
        })),
    };
}