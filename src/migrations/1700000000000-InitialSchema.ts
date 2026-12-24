import { MigrationInterface, QueryRunner } from "typeorm";

export class InitialSchema1700000000000 implements MigrationInterface {
  name = "InitialSchema1700000000000";

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`CREATE EXTENSION IF NOT EXISTS pgcrypto`);

    await queryRunner.query(`
      CREATE TABLE users (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        email VARCHAR(255) NOT NULL,
        password_hash VARCHAR(255) NOT NULL,
        name VARCHAR(100) NOT NULL,
        preferred_locale VARCHAR(10) NOT NULL DEFAULT 'th',
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        deleted_at TIMESTAMPTZ NULL
      );
      CREATE UNIQUE INDEX uq_users_email_active ON users (LOWER(email)) WHERE deleted_at IS NULL;

      CREATE TABLE accounts (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
        name VARCHAR(100) NOT NULL,
        account_type VARCHAR(30) NOT NULL CHECK (account_type IN ('CASH','BANK','CREDIT_CARD','OTHER')),
        initial_balance NUMERIC(14,2) NOT NULL DEFAULT 0,
        currency VARCHAR(3) NOT NULL DEFAULT 'THB',
        is_active BOOLEAN NOT NULL DEFAULT TRUE,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        UNIQUE (id, user_id)
      );
      CREATE UNIQUE INDEX uq_accounts_user_name_active ON accounts(user_id, LOWER(name)) WHERE is_active = TRUE;
      CREATE INDEX idx_accounts_user_active ON accounts(user_id, is_active);

      CREATE TABLE categories (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
        name VARCHAR(100) NOT NULL,
        transaction_type VARCHAR(10) NOT NULL CHECK (transaction_type IN ('INCOME','EXPENSE')),
        icon VARCHAR(50) NULL,
        color VARCHAR(20) NULL,
        is_active BOOLEAN NOT NULL DEFAULT TRUE,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        UNIQUE (id, user_id, transaction_type)
      );
      CREATE UNIQUE INDEX uq_categories_user_name_type_active ON categories(user_id, LOWER(name), transaction_type) WHERE is_active = TRUE;
      CREATE INDEX idx_categories_user_type_active ON categories(user_id, transaction_type, is_active);

      CREATE TABLE transactions (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
        account_id UUID NOT NULL,
        category_id UUID NOT NULL,
        transaction_type VARCHAR(10) NOT NULL CHECK (transaction_type IN ('INCOME','EXPENSE')),
        amount NUMERIC(14,2) NOT NULL CHECK (amount > 0),
        transaction_date DATE NOT NULL,
        note VARCHAR(1000) NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        deleted_at TIMESTAMPTZ NULL,
        CONSTRAINT fk_transactions_account_owner FOREIGN KEY (account_id, user_id) REFERENCES accounts(id, user_id) ON DELETE RESTRICT,
        CONSTRAINT fk_transactions_category_owner_type FOREIGN KEY (category_id, user_id, transaction_type) REFERENCES categories(id, user_id, transaction_type) ON DELETE RESTRICT
      );
      CREATE INDEX idx_transactions_user_date ON transactions(user_id, transaction_date DESC, id DESC) WHERE deleted_at IS NULL;
      CREATE INDEX idx_transactions_user_account_date ON transactions(user_id, account_id, transaction_date DESC) WHERE deleted_at IS NULL;
      CREATE INDEX idx_transactions_user_category_date ON transactions(user_id, category_id, transaction_date DESC) WHERE deleted_at IS NULL;
      CREATE INDEX idx_transactions_user_type_date ON transactions(user_id, transaction_type, transaction_date DESC) WHERE deleted_at IS NULL;

      CREATE TABLE transaction_attachments (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        transaction_id UUID NOT NULL REFERENCES transactions(id) ON DELETE RESTRICT,
        file_name VARCHAR(255) NOT NULL,
        storage_key VARCHAR(500) NOT NULL UNIQUE,
        mime_type VARCHAR(100) NOT NULL CHECK (mime_type IN ('image/jpeg','image/png','image/webp')),
        file_size BIGINT NOT NULL CHECK (file_size > 0 AND file_size <= 5242880),
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
      CREATE INDEX idx_attachments_transaction ON transaction_attachments(transaction_id);

      CREATE TABLE auth_sessions (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        token_hash VARCHAR(255) NOT NULL UNIQUE,
        device_id UUID NOT NULL,
        device_name VARCHAR(255) NULL,
        ip_address INET NULL,
        last_active_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        expires_at TIMESTAMPTZ NOT NULL,
        revoked_at TIMESTAMPTZ NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
      CREATE INDEX idx_sessions_user_active ON auth_sessions(user_id, expires_at) WHERE revoked_at IS NULL;

      CREATE TABLE user_devices (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        session_id UUID NOT NULL UNIQUE REFERENCES auth_sessions(id) ON DELETE CASCADE,
        device_name VARCHAR(255) NOT NULL,
        device_type VARCHAR(50) NOT NULL DEFAULT 'UNKNOWN' CHECK (device_type IN ('DESKTOP','MOBILE','TABLET','UNKNOWN')),
        last_active_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );

      CREATE TABLE user_settings (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id UUID NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
        locale VARCHAR(10) NOT NULL DEFAULT 'th',
        currency VARCHAR(3) NOT NULL DEFAULT 'THB',
        timezone VARCHAR(50) NOT NULL DEFAULT 'Asia/Bangkok',
        month_start_day INTEGER NOT NULL DEFAULT 1 CHECK (month_start_day BETWEEN 1 AND 28),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );

      CREATE TABLE import_export_jobs (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        job_type VARCHAR(20) NOT NULL CHECK (job_type IN ('IMPORT','EXPORT')),
        file_format VARCHAR(20) NOT NULL CHECK (file_format IN ('CSV','XLSX','JSON','GOOGLE_SHEETS')),
        status VARCHAR(20) NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING','PROCESSING','COMPLETED','FAILED')),
        filters JSONB NOT NULL DEFAULT '{}'::jsonb,
        result JSONB NOT NULL DEFAULT '{}'::jsonb,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        completed_at TIMESTAMPTZ NULL
      );
      CREATE INDEX idx_import_export_user_created ON import_export_jobs(user_id, created_at DESC);

      CREATE TABLE audit_logs (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
        transaction_id UUID NULL REFERENCES transactions(id) ON DELETE SET NULL,
        action VARCHAR(30) NOT NULL CHECK (action IN ('CREATE','UPDATE','DELETE','RESTORE')),
        changes JSONB NOT NULL DEFAULT '{}'::jsonb,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
      CREATE INDEX idx_audit_user_created ON audit_logs(user_id, created_at DESC);
      CREATE INDEX idx_audit_transaction ON audit_logs(transaction_id);

      CREATE TABLE profanity_terms (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        term VARCHAR(100) NOT NULL,
        normalized_term VARCHAR(100) NOT NULL UNIQUE,
        is_active BOOLEAN NOT NULL DEFAULT TRUE,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
      CREATE INDEX idx_profanity_active ON profanity_terms(is_active);

      CREATE OR REPLACE FUNCTION set_updated_at()
      RETURNS TRIGGER AS $$
      BEGIN
        NEW.updated_at = NOW();
        RETURN NEW;
      END;
      $$ LANGUAGE plpgsql;

      CREATE TRIGGER trg_users_updated_at BEFORE UPDATE ON users FOR EACH ROW EXECUTE FUNCTION set_updated_at();
      CREATE TRIGGER trg_accounts_updated_at BEFORE UPDATE ON accounts FOR EACH ROW EXECUTE FUNCTION set_updated_at();
      CREATE TRIGGER trg_categories_updated_at BEFORE UPDATE ON categories FOR EACH ROW EXECUTE FUNCTION set_updated_at();
      CREATE TRIGGER trg_transactions_updated_at BEFORE UPDATE ON transactions FOR EACH ROW EXECUTE FUNCTION set_updated_at();
      CREATE TRIGGER trg_user_settings_updated_at BEFORE UPDATE ON user_settings FOR EACH ROW EXECUTE FUNCTION set_updated_at();
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DROP TRIGGER IF EXISTS trg_user_settings_updated_at ON user_settings;
      DROP TRIGGER IF EXISTS trg_transactions_updated_at ON transactions;
      DROP TRIGGER IF EXISTS trg_categories_updated_at ON categories;
      DROP TRIGGER IF EXISTS trg_accounts_updated_at ON accounts;
      DROP TRIGGER IF EXISTS trg_users_updated_at ON users;
      DROP FUNCTION IF EXISTS set_updated_at();
      DROP TABLE IF EXISTS profanity_terms;
      DROP TABLE IF EXISTS audit_logs;
      DROP TABLE IF EXISTS import_export_jobs;
      DROP TABLE IF EXISTS user_settings;
      DROP TABLE IF EXISTS user_devices;
      DROP TABLE IF EXISTS auth_sessions;
      DROP TABLE IF EXISTS transaction_attachments;
      DROP TABLE IF EXISTS transactions;
      DROP TABLE IF EXISTS categories;
      DROP TABLE IF EXISTS accounts;
      DROP TABLE IF EXISTS users;
    `);
  }
}
