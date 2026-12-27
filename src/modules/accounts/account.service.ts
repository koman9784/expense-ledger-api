import { AppDataSource } from "../../data-source";
import { Account } from "../../entities/Account";
import { createPaginatedResponse } from "../../common/pagination";

const accountRepository = AppDataSource.getRepository(Account);

export async function createAccount(
    userId: string,
    data: {
        name: string;
        accountType: Account["accountType"];
        initialBalance: string;
        currency: string;
    },
) {
    const account = accountRepository.create({
        userId,
        name: data.name,
        accountType: data.accountType,
        initialBalance: data.initialBalance,
        currency: data.currency,
        isActive: true,
    });

    return accountRepository.save(account);
}

export async function getAccounts(
    userId: string,
    filters: {
        includeInactive?: boolean;
        page: number;
        limit: number;
    },
) {
    const [data, total] = await accountRepository.findAndCount({
        where: {
            userId,
            ...(filters.includeInactive ? {} : { isActive: true }),
        },
        order: {
            createdAt: "DESC",
        },
        skip: (filters.page - 1) * filters.limit,
        take: filters.limit,
    });

    return createPaginatedResponse(
        data,
        filters.page,
        filters.limit,
        total,
    );
}

export async function getAccountById(
    userId: string,
    accountId: string,
) {
    return accountRepository.findOne({
        where: {
            id: accountId,
            userId,
        },
    });
}

export async function updateAccount(
    userId: string,
    accountId: string,
    data: {
        name?: string;
        accountType?: Account["accountType"];
        currency?: string;
        isActive?: boolean;
    },
) {
    const account = await accountRepository.findOne({
        where: {
            id: accountId,
            userId,
        },
    });

    if (!account) {
        return null;
    }

    Object.assign(account, data);

    return accountRepository.save(account);
}

export async function deactivateAccount(
    userId: string,
    accountId: string,
) {
    const account = await accountRepository.findOne({
        where: {
            id: accountId,
            userId,
        },
    });

    if (!account) {
        return null;
    }

    account.isActive = false;

    return accountRepository.save(account);
}