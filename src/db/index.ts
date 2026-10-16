import { neon, NeonQueryFunction } from '@neondatabase/serverless';
import { drizzle, NeonHttpDatabase } from 'drizzle-orm/neon-http';
import * as schema from './schema.ts';

let currentUrl: string | null = null;
let sqlClient: NeonQueryFunction<false, false> | null = null;
let dbInstance: NeonHttpDatabase<typeof schema> | null = null;

/**
 * Initialize or retrieve the Drizzle ORM instance connected to Neon PostgreSQL.
 */
export function getDb(url?: string): NeonHttpDatabase<typeof schema> | null {
  const databaseUrl = url || (typeof process !== 'undefined' ? process.env?.DATABASE_URL : undefined);
  if (!databaseUrl) {
    return null;
  }

  if (typeof process !== 'undefined' && !process.env.DATABASE_URL && url) {
    process.env.DATABASE_URL = url;
  }

  if (!dbInstance || currentUrl !== databaseUrl) {
    try {
      currentUrl = databaseUrl;
      sqlClient = neon(databaseUrl);
      dbInstance = drizzle(sqlClient, { schema });
    } catch (err) {
      console.error('Failed to initialize Neon PostgreSQL connection:', err);
      return null;
    }
  }

  return dbInstance;
}

/**
 * Versioned schema initialisation and migration helper.
 * In production, automated ad-hoc DDL at runtime is completely disabled.
 * Instead, schema is governed by versioned migrations and explicit administrative deployment.
 */
export async function ensureDatabaseSchema(url?: string): Promise<{ success: boolean; error?: string }> {
  const isProduction = typeof process !== 'undefined' && process.env?.NODE_ENV === 'production';
  if (isProduction) {
    return {
      success: false,
      error: 'Runtime schema auto-healing is strictly disabled in production. Run database migrations via drizzle-kit migration pipeline.',
    };
  }

  const databaseUrl = url || (typeof process !== 'undefined' ? process.env?.DATABASE_URL : undefined);
  if (!databaseUrl) {
    return { success: false, error: 'DATABASE_URL is not set' };
  }

  try {
    const sql = neon(databaseUrl);

    // 1. Users table
    await sql`
      CREATE TABLE IF NOT EXISTS users (
        id varchar(128) PRIMARY KEY,
        name varchar(255),
        email varchar(255) NOT NULL UNIQUE,
        email_verified boolean DEFAULT false NOT NULL,
        image text,
        title varchar(100) DEFAULT 'محاسب سازه',
        role varchar(50) DEFAULT 'engineer' NOT NULL,
        created_at timestamp DEFAULT now() NOT NULL,
        updated_at timestamp DEFAULT now() NOT NULL
      );
    `;

    // 2. Accounts table
    await sql`
      CREATE TABLE IF NOT EXISTS accounts (
        id varchar(128) PRIMARY KEY,
        user_id varchar(128) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        provider varchar(50) NOT NULL,
        provider_account_id varchar(255),
        password_hash text,
        created_at timestamp DEFAULT now() NOT NULL
      );
    `;

    // 3. Sessions table with token, user_id, expires_at indexes
    await sql`
      CREATE TABLE IF NOT EXISTS sessions (
        id varchar(128) PRIMARY KEY,
        user_id varchar(128) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        token text NOT NULL UNIQUE,
        expires_at timestamp NOT NULL,
        ip_address varchar(45),
        user_agent text,
        created_at timestamp DEFAULT now() NOT NULL
      );
    `;
    await sql`CREATE INDEX IF NOT EXISTS idx_sessions_token ON sessions(token);`;
    await sql`CREATE INDEX IF NOT EXISTS idx_sessions_expires_at ON sessions(expires_at);`;
    await sql`CREATE INDEX IF NOT EXISTS idx_sessions_user_id ON sessions(user_id);`;

    // 4. Tenants table
    await sql`
      CREATE TABLE IF NOT EXISTS tenants (
        id serial PRIMARY KEY,
        name varchar(255) NOT NULL,
        slug varchar(255) NOT NULL UNIQUE,
        plan varchar(50) DEFAULT 'free' NOT NULL,
        owner_id varchar(128) REFERENCES users(id),
        created_at timestamp DEFAULT now() NOT NULL,
        updated_at timestamp DEFAULT now() NOT NULL
      );
    `;

    // 5. Tenant Members table with Unique (tenant_id, user_id)
    await sql`
      CREATE TABLE IF NOT EXISTS tenant_members (
        id serial PRIMARY KEY,
        tenant_id integer NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
        user_id varchar(128) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        role varchar(50) DEFAULT 'engineer' NOT NULL,
        joined_at timestamp DEFAULT now() NOT NULL
      );
    `;
    await sql`CREATE UNIQUE INDEX IF NOT EXISTS uq_tenant_user ON tenant_members(tenant_id, user_id);`;
    await sql`CREATE INDEX IF NOT EXISTS idx_tenant_members_user_id ON tenant_members(user_id);`;
    await sql`CREATE INDEX IF NOT EXISTS idx_tenant_members_tenant_id ON tenant_members(tenant_id);`;

    // 6. Projects table with FK to users(id), indexes, and calculationVersion / standardEdition
    await sql`
      CREATE TABLE IF NOT EXISTS projects (
        id serial PRIMARY KEY,
        tenant_id integer REFERENCES tenants(id) ON DELETE SET NULL,
        user_id varchar(128) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        name varchar(255) NOT NULL,
        connection_type varchar(255) NOT NULL,
        input_data jsonb NOT NULL,
        thumbnail_svg text,
        status varchar(50) DEFAULT 'active' NOT NULL,
        calculation_version varchar(50) DEFAULT 'v1.0.0' NOT NULL,
        standard_edition varchar(100) DEFAULT 'AISC 360-22 / Iran National Code 10 (1401)' NOT NULL,
        created_at timestamp DEFAULT now() NOT NULL,
        updated_at timestamp DEFAULT now() NOT NULL
      );
    `;
    await sql`ALTER TABLE projects ADD COLUMN IF NOT EXISTS tenant_id integer REFERENCES tenants(id) ON DELETE SET NULL;`;
    await sql`ALTER TABLE projects ADD COLUMN IF NOT EXISTS calculation_version varchar(50) DEFAULT 'v1.0.0' NOT NULL;`;
    await sql`ALTER TABLE projects ADD COLUMN IF NOT EXISTS standard_edition varchar(100) DEFAULT 'AISC 360-22 / Iran National Code 10 (1401)' NOT NULL;`;
    await sql`CREATE INDEX IF NOT EXISTS idx_projects_tenant_id ON projects(tenant_id);`;
    await sql`CREATE INDEX IF NOT EXISTS idx_projects_user_id ON projects(user_id);`;
    await sql`CREATE INDEX IF NOT EXISTS idx_projects_created_at ON projects(created_at);`;

    // 7. Verification Records table (Persistent Digital Verification Stamps - C-04 & C-05)
    await sql`
      CREATE TABLE IF NOT EXISTS verification_records (
        id serial PRIMARY KEY,
        verification_hash varchar(128) NOT NULL UNIQUE,
        full_digest varchar(128) NOT NULL,
        project_id integer REFERENCES projects(id) ON DELETE CASCADE,
        tenant_id integer REFERENCES tenants(id) ON DELETE SET NULL,
        workflow_state varchar(50) NOT NULL,
        is_safe boolean DEFAULT false NOT NULL,
        max_dcr varchar(50) NOT NULL,
        designer_name varchar(255) NOT NULL,
        designer_license varchar(100),
        checker_name varchar(255),
        checker_license varchar(100),
        is_revoked boolean DEFAULT false NOT NULL,
        revocation_reason text,
        revoked_at timestamp,
        issued_at timestamp DEFAULT now() NOT NULL
      );
    `;
    await sql`CREATE INDEX IF NOT EXISTS idx_verif_hash ON verification_records(verification_hash);`;
    await sql`CREATE INDEX IF NOT EXISTS idx_verif_proj ON verification_records(project_id);`;

    // 8. Clients table (CRM)
    await sql`
      CREATE TABLE IF NOT EXISTS clients (
        id serial PRIMARY KEY,
        tenant_id integer NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
        name varchar(255) NOT NULL,
        company varchar(255),
        national_id varchar(50),
        contact_person varchar(150),
        phone varchar(50),
        email varchar(255),
        address text,
        category varchar(50) DEFAULT 'developer' NOT NULL,
        status varchar(50) DEFAULT 'active' NOT NULL,
        notes text,
        created_at timestamp DEFAULT now() NOT NULL,
        updated_at timestamp DEFAULT now() NOT NULL
      );
    `;
    await sql`CREATE INDEX IF NOT EXISTS idx_clients_tenant_id ON clients(tenant_id);`;
    await sql`CREATE INDEX IF NOT EXISTS idx_clients_name ON clients(name);`;

    // 9. Dossiers table (CRM Engineering Dossiers)
    await sql`
      CREATE TABLE IF NOT EXISTS dossiers (
        id serial PRIMARY KEY,
        tenant_id integer NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
        client_id integer REFERENCES clients(id) ON DELETE SET NULL,
        dossier_number varchar(100) NOT NULL,
        title varchar(255) NOT NULL,
        structural_system varchar(150) DEFAULT 'قاب خمشی ویژه + مهاربند همگرا',
        location varchar(255),
        stories_count integer DEFAULT 1,
        total_area_sqm integer,
        estimated_tonnage integer,
        contract_value varchar(100),
        currency varchar(20) DEFAULT 'IRR',
        status varchar(50) DEFAULT 'in_progress' NOT NULL,
        assigned_engineer_id varchar(128) REFERENCES users(id) ON DELETE SET NULL,
        assigned_reviewer_id varchar(128) REFERENCES users(id) ON DELETE SET NULL,
        deadline timestamp,
        notes text,
        created_at timestamp DEFAULT now() NOT NULL,
        updated_at timestamp DEFAULT now() NOT NULL
      );
    `;
    await sql`CREATE UNIQUE INDEX IF NOT EXISTS uq_dossier_number_tenant ON dossiers(tenant_id, dossier_number);`;
    await sql`CREATE INDEX IF NOT EXISTS idx_dossiers_tenant_id ON dossiers(tenant_id);`;
    await sql`CREATE INDEX IF NOT EXISTS idx_dossiers_client_id ON dossiers(client_id);`;

    // 10. Inventory Items table (انبار مقاطع، ورق‌ها، پیچ‌ها و الکترودها)
    await sql`
      CREATE TABLE IF NOT EXISTS inventory_items (
        id serial PRIMARY KEY,
        tenant_id integer NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
        category varchar(50) NOT NULL,
        item_code varchar(100) NOT NULL,
        name varchar(255) NOT NULL,
        specification varchar(255),
        unit varchar(50) DEFAULT 'kg' NOT NULL,
        quantity integer DEFAULT 0 NOT NULL,
        reserved_quantity integer DEFAULT 0 NOT NULL,
        min_stock_level integer DEFAULT 10 NOT NULL,
        unit_cost varchar(100),
        heat_number varchar(100),
        mill_certificate_no varchar(100),
        location varchar(100),
        supplier varchar(255),
        status varchar(50) DEFAULT 'in_stock' NOT NULL,
        notes text,
        created_at timestamp DEFAULT now() NOT NULL,
        updated_at timestamp DEFAULT now() NOT NULL
      );
    `;
    await sql`CREATE UNIQUE INDEX IF NOT EXISTS uq_item_code_tenant ON inventory_items(tenant_id, item_code);`;
    await sql`CREATE INDEX IF NOT EXISTS idx_inventory_items_tenant_id ON inventory_items(tenant_id);`;
    await sql`CREATE INDEX IF NOT EXISTS idx_inventory_items_category ON inventory_items(category);`;

    // 11. Inventory Transactions table (حواله‌ها، ورود و خروج به خط تولید)
    await sql`
      CREATE TABLE IF NOT EXISTS inventory_transactions (
        id serial PRIMARY KEY,
        tenant_id integer NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
        item_id integer NOT NULL REFERENCES inventory_items(id) ON DELETE CASCADE,
        dossier_id integer REFERENCES dossiers(id) ON DELETE SET NULL,
        type varchar(50) NOT NULL,
        quantity integer NOT NULL,
        reference_no varchar(100),
        performed_by varchar(128) REFERENCES users(id) ON DELETE SET NULL,
        notes text,
        created_at timestamp DEFAULT now() NOT NULL
      );
    `;
    await sql`CREATE INDEX IF NOT EXISTS idx_inv_trans_tenant_id ON inventory_transactions(tenant_id);`;
    await sql`CREATE INDEX IF NOT EXISTS idx_inv_trans_item_id ON inventory_transactions(item_id);`;
    await sql`CREATE INDEX IF NOT EXISTS idx_inv_trans_dossier_id ON inventory_transactions(dossier_id);`;

    // 12. Work Orders table (دستور کارهای ساخت اسکلت و ردیابی ایستگاه‌های کارگاهی)
    await sql`
      CREATE TABLE IF NOT EXISTS work_orders (
        id serial PRIMARY KEY,
        tenant_id integer NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
        dossier_id integer REFERENCES dossiers(id) ON DELETE SET NULL,
        order_number varchar(100) NOT NULL,
        title varchar(255) NOT NULL,
        station varchar(50) DEFAULT 'cutting' NOT NULL,
        priority varchar(50) DEFAULT 'normal' NOT NULL,
        planned_weight_kg integer DEFAULT 0 NOT NULL,
        completed_weight_kg integer DEFAULT 0 NOT NULL,
        parts_count integer DEFAULT 1 NOT NULL,
        completed_parts_count integer DEFAULT 0 NOT NULL,
        status varchar(50) DEFAULT 'pending' NOT NULL,
        assigned_lead varchar(255),
        target_date timestamp,
        notes text,
        created_at timestamp DEFAULT now() NOT NULL,
        updated_at timestamp DEFAULT now() NOT NULL
      );
    `;
    await sql`CREATE UNIQUE INDEX IF NOT EXISTS uq_work_order_tenant ON work_orders(tenant_id, order_number);`;
    await sql`CREATE INDEX IF NOT EXISTS idx_work_orders_tenant_id ON work_orders(tenant_id);`;
    await sql`CREATE INDEX IF NOT EXISTS idx_work_orders_dossier_id ON work_orders(dossier_id);`;
    await sql`CREATE INDEX IF NOT EXISTS idx_work_orders_station ON work_orders(station);`;

    // 13. Invoices table (صورت‌وضعیت‌های کارکرد و پیش‌فاکتورها)
    await sql`
      CREATE TABLE IF NOT EXISTS invoices (
        id serial PRIMARY KEY,
        tenant_id integer NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
        dossier_id integer REFERENCES dossiers(id) ON DELETE SET NULL,
        client_id integer REFERENCES clients(id) ON DELETE SET NULL,
        invoice_number varchar(100) NOT NULL,
        title varchar(255) NOT NULL,
        type varchar(50) DEFAULT 'progress_claim' NOT NULL,
        total_amount varchar(100) NOT NULL,
        currency varchar(20) DEFAULT 'IRR' NOT NULL,
        tonnage_billed integer DEFAULT 0,
        status varchar(50) DEFAULT 'draft' NOT NULL,
        issue_date timestamp DEFAULT now() NOT NULL,
        due_date timestamp,
        items_list jsonb,
        notes text,
        created_at timestamp DEFAULT now() NOT NULL,
        updated_at timestamp DEFAULT now() NOT NULL
      );
    `;
    await sql`CREATE UNIQUE INDEX IF NOT EXISTS uq_invoice_number_tenant ON invoices(tenant_id, invoice_number);`;
    await sql`CREATE INDEX IF NOT EXISTS idx_invoices_tenant_id ON invoices(tenant_id);`;
    await sql`CREATE INDEX IF NOT EXISTS idx_invoices_dossier_id ON invoices(dossier_id);`;
    await sql`CREATE INDEX IF NOT EXISTS idx_invoices_client_id ON invoices(client_id);`;

    // 14. Site & Workshop Quality Inspections table (کنترل کیفیت جوش، پیچ و مهره و نصب سازه)
    await sql`
      CREATE TABLE IF NOT EXISTS site_inspections (
        id serial PRIMARY KEY,
        tenant_id integer NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
        dossier_id integer REFERENCES dossiers(id) ON DELETE SET NULL,
        work_order_id integer REFERENCES work_orders(id) ON DELETE SET NULL,
        inspection_number varchar(100) NOT NULL,
        title varchar(255) NOT NULL,
        inspection_type varchar(50) DEFAULT 'visual_vt' NOT NULL,
        location varchar(150) DEFAULT 'workshop' NOT NULL,
        inspector_name varchar(255) NOT NULL,
        inspector_org varchar(255),
        license_number varchar(100),
        status varchar(50) DEFAULT 'passed' NOT NULL,
        checklist jsonb,
        defects_summary text,
        reinspection_date timestamp,
        signed_off_at timestamp DEFAULT now() NOT NULL,
        digital_hash varchar(128),
        notes text,
        created_at timestamp DEFAULT now() NOT NULL,
        updated_at timestamp DEFAULT now() NOT NULL
      );
    `;
    await sql`CREATE UNIQUE INDEX IF NOT EXISTS uq_inspection_number_tenant ON site_inspections(tenant_id, inspection_number);`;
    await sql`CREATE INDEX IF NOT EXISTS idx_inspections_tenant_id ON site_inspections(tenant_id);`;
    await sql`CREATE INDEX IF NOT EXISTS idx_inspections_dossier_id ON site_inspections(dossier_id);`;
    await sql`CREATE INDEX IF NOT EXISTS idx_inspections_work_order_id ON site_inspections(work_order_id);`;
    await sql`CREATE INDEX IF NOT EXISTS idx_inspections_type ON site_inspections(inspection_type);`;
    await sql`CREATE INDEX IF NOT EXISTS idx_inspections_status ON site_inspections(status);`;

    return { success: true };
  } catch (err: any) {
    console.error('Failed to initialize database schema:', err);
    return { success: false, error: err?.message || String(err) };
  }
}

/**
 * Check if the Neon database connection is configured and available.
 */
export function isDbConnected(url?: string): boolean {
  const databaseUrl = url || (typeof process !== 'undefined' ? process.env?.DATABASE_URL : undefined);
  return !!databaseUrl;
}

export { schema };
