import { AppDataSource } from "../../data-source";
import { Account } from "../../entities/Account";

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
    includeInactive: boolean = false
) {
    return accountRepository.find({
        where: {
            userId,
            ...(includeInactive ? {} : { isActive: true }),
        },
        order: {
            createdAt: "DESC",
        },
    });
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