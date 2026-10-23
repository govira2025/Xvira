import { pgTable, serial, text, timestamp, jsonb, varchar, integer, boolean, uniqueIndex, index } from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';

/**
 * 1. Users Table (کاربران سامانه Xvira)
 * Compatible with Neon Auth & native authentication.
 */
export const users = pgTable('users', {
  id: varchar('id', { length: 128 }).primaryKey(),
  name: varchar('name', { length: 255 }),
  email: varchar('email', { length: 255 }).notNull().unique(),
  emailVerified: boolean('email_verified').default(false).notNull(),
  image: text('image'),
  title: varchar('title', { length: 100 }).default('محاسب سازه'),
  role: varchar('role', { length: 50 }).default('engineer').notNull(), // 'owner' | 'admin' | 'engineer' | 'reviewer' | 'viewer'
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

/**
 * 2. Accounts Table (مدیریت روش‌های ورود و اعتبارسنجی)
 */
export const accounts = pgTable('accounts', {
  id: varchar('id', { length: 128 }).primaryKey(),
  userId: varchar('user_id', { length: 128 }).references(() => users.id, { onDelete: 'cascade' }).notNull(),
  provider: varchar('provider', { length: 50 }).notNull(), // 'credentials' | 'google'
  providerAccountId: varchar('provider_account_id', { length: 255 }),
  passwordHash: text('password_hash'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

/**
 * 3. Sessions Table (نشست‌های فعال کاربران با توکن هش‌شده و ایندکس)
 */
export const sessions = pgTable('sessions', {
  id: varchar('id', { length: 128 }).primaryKey(),
  userId: varchar('user_id', { length: 128 }).references(() => users.id, { onDelete: 'cascade' }).notNull(),
  token: text('token').notNull().unique(),
  expiresAt: timestamp('expires_at').notNull(),
  ipAddress: varchar('ip_address', { length: 45 }),
  userAgent: text('user_agent'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
}, (table) => [
  index('idx_sessions_token').on(table.token),
  index('idx_sessions_expires_at').on(table.expiresAt),
  index('idx_sessions_user_id').on(table.userId),
]);

/**
 * 4. Tenants Table (دفاتر مهندسی، کارخانه‌های اسکلت و سازمان‌های چندمستأجری)
 */
export const tenants = pgTable('tenants', {
  id: serial('id').primaryKey(),
  name: varchar('name', { length: 255 }).notNull(),
  slug: varchar('slug', { length: 255 }).notNull().unique(),
  plan: varchar('plan', { length: 50 }).default('free').notNull(), // 'free' | 'pro' | 'enterprise'
  ownerId: varchar('owner_id', { length: 128 }).references(() => users.id),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

/**
 * 5. Tenant Members Table (عضویت مهندسان با کنترل دسترسی RBAC و قید یکتایی (tenant_id, user_id))
 */
export const tenantMembers = pgTable('tenant_members', {
  id: serial('id').primaryKey(),
  tenantId: integer('tenant_id').references(() => tenants.id, { onDelete: 'cascade' }).notNull(),
  userId: varchar('user_id', { length: 128 }).references(() => users.id, { onDelete: 'cascade' }).notNull(),
  role: varchar('role', { length: 50 }).default('engineer').notNull(), // 'owner' | 'admin' | 'engineer' | 'reviewer' | 'viewer'
  joinedAt: timestamp('joined_at').defaultNow().notNull(),
}, (table) => [
  uniqueIndex('uq_tenant_user').on(table.tenantId, table.userId),
  index('idx_tenant_members_user_id').on(table.userId),
  index('idx_tenant_members_tenant_id').on(table.tenantId),
]);

/**
 * 6. Projects Table (اتصالات و پروژه‌های محاسباتی مهندسی سازه Xvira همراه نسخه محاسباتی و استاندارد)
 */
export const projects = pgTable('projects', {
  id: serial('id').primaryKey(),
  tenantId: integer('tenant_id').references(() => tenants.id, { onDelete: 'set null' }),
  userId: varchar('user_id', { length: 128 }).references(() => users.id, { onDelete: 'cascade' }).notNull(),
  name: varchar('name', { length: 255 }).notNull(),
  connectionType: varchar('connection_type', { length: 255 }).notNull(),
  inputData: jsonb('input_data').notNull(),
  thumbnailSvg: text('thumbnail_svg'),
  status: varchar('status', { length: 50 }).default('active').notNull(),
  calculationVersion: varchar('calculation_version', { length: 50 }).default('v1.0.0').notNull(),
  standardEdition: varchar('standard_edition', { length: 100 }).default('AISC 360-22 / Iran National Code 10 (1401)').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
}, (table) => [
  index('idx_projects_tenant_id').on(table.tenantId),
  index('idx_projects_user_id').on(table.userId),
  index('idx_projects_created_at').on(table.createdAt),
]);

/**
 * 7. Verification Records Table (ثبت دائم مهرهای دیجیتال و راستی‌آزمایی محاسبات مهندسی - رفع ممیزی C-04 و C-05)
 */
export const verificationRecords = pgTable('verification_records', {
  id: serial('id').primaryKey(),
  verificationHash: varchar('verification_hash', { length: 128 }).notNull().unique(),
  fullDigest: varchar('full_digest', { length: 128 }).notNull(),
  projectId: integer('project_id').references(() => projects.id, { onDelete: 'cascade' }),
  tenantId: integer('tenant_id').references(() => tenants.id, { onDelete: 'set null' }),
  workflowState: varchar('workflow_state', { length: 50 }).notNull(),
  isSafe: boolean('is_safe').default(false).notNull(),
  maxDcr: varchar('max_dcr', { length: 50 }).notNull(),
  designerName: varchar('designer_name', { length: 255 }).notNull(),
  designerLicense: varchar('designer_license', { length: 100 }),
  checkerName: varchar('checker_name', { length: 255 }),
  checkerLicense: varchar('checker_license', { length: 100 }),
  isRevoked: boolean('is_revoked').default(false).notNull(),
  revocationReason: text('revocation_reason'),
  revokedAt: timestamp('revoked_at'),
  issuedAt: timestamp('issued_at').defaultNow().notNull(),
}, (table) => [
  index('idx_verif_hash').on(table.verificationHash),
  index('idx_verif_proj').on(table.projectId),
]);

/**
 * 8. Clients Table (بانک کارفرمایان، کارخانجات اسکلت و طرف‌های قرارداد CRM)
 */
export const clients = pgTable('clients', {
  id: serial('id').primaryKey(),
  tenantId: integer('tenant_id').references(() => tenants.id, { onDelete: 'cascade' }).notNull(),
  name: varchar('name', { length: 255 }).notNull(),
  company: varchar('company', { length: 255 }),
  nationalId: varchar('national_id', { length: 50 }),
  contactPerson: varchar('contact_person', { length: 150 }),
  phone: varchar('phone', { length: 50 }),
  email: varchar('email', { length: 255 }),
  address: text('address'),
  category: varchar('category', { length: 50 }).default('developer').notNull(), // 'developer' | 'contractor' | 'fabricator' | 'individual'
  status: varchar('status', { length: 50 }).default('active').notNull(), // 'active' | 'lead' | 'archived'
  notes: text('notes'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
}, (table) => [
  index('idx_clients_tenant_id').on(table.tenantId),
  index('idx_clients_name').on(table.name),
]);

/**
 * 9. Dossiers Table (پرونده‌های فنی محاسبات سازه، دستور کارها و قراردادها)
 */
export const dossiers = pgTable('dossiers', {
  id: serial('id').primaryKey(),
  tenantId: integer('tenant_id').references(() => tenants.id, { onDelete: 'cascade' }).notNull(),
  clientId: integer('client_id').references(() => clients.id, { onDelete: 'set null' }),
  dossierNumber: varchar('dossier_number', { length: 100 }).notNull(), // e.g. "ENG-1403-8542"
  title: varchar('title', { length: 255 }).notNull(),
  structuralSystem: varchar('structural_system', { length: 150 }).default('قاب خمشی ویژه + مهاربند همگرا'),
  location: varchar('location', { length: 255 }),
  storiesCount: integer('stories_count').default(1),
  totalAreaSqm: integer('total_area_sqm'),
  estimatedTonnage: integer('estimated_tonnage'),
  contractValue: varchar('contract_value', { length: 100 }),
  currency: varchar('currency', { length: 20 }).default('IRR'),
  status: varchar('status', { length: 50 }).default('in_progress').notNull(), // 'in_progress' | 'under_review' | 'approved' | 'completed' | 'on_hold'
  assignedEngineerId: varchar('assigned_engineer_id', { length: 128 }).references(() => users.id, { onDelete: 'set null' }),
  assignedReviewerId: varchar('assigned_reviewer_id', { length: 128 }).references(() => users.id, { onDelete: 'set null' }),
  deadline: timestamp('deadline'),
  notes: text('notes'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
}, (table) => [
  uniqueIndex('uq_dossier_number_tenant').on(table.tenantId, table.dossierNumber),
  index('idx_dossiers_tenant_id').on(table.tenantId),
  index('idx_dossiers_client_id').on(table.clientId),
]);

/**
 * 10. Inventory Items Table (انبار مصالح و قطعات اسکلت فولادی: مقاطع، ورق‌ها، پیچ و مهره، الکترودها)
 */
export const inventoryItems = pgTable('inventory_items', {
  id: serial('id').primaryKey(),
  tenantId: integer('tenant_id').references(() => tenants.id, { onDelete: 'cascade' }).notNull(),
  category: varchar('category', { length: 50 }).notNull(), // 'profile' | 'plate' | 'fastener' | 'electrode' | 'consumable'
  itemCode: varchar('item_code', { length: 100 }).notNull(), // e.g. "PL-20-ST52", "IPE-270-ST37", "BOLT-M24-10.9"
  name: varchar('name', { length: 255 }).notNull(),
  specification: varchar('specification', { length: 255 }), // dimensions, standard, steel grade
  unit: varchar('unit', { length: 50 }).default('kg').notNull(), // 'kg' | 'ton' | 'pcs' | 'meter' | 'box'
  quantity: integer('quantity').default(0).notNull(), // Available stock in unit
  reservedQuantity: integer('reserved_quantity').default(0).notNull(), // Quantity allocated to projects
  minStockLevel: integer('min_stock_level').default(10).notNull(), // Alert trigger threshold
  unitCost: varchar('unit_cost', { length: 100 }), // Unit purchase cost
  heatNumber: varchar('heat_number', { length: 100 }), // شماره ذوب جهت ردگیری MTR
  millCertificateNo: varchar('mill_certificate_no', { length: 100 }), // شماره سرتیفیکیت کارخانه
  location: varchar('location', { length: 100 }), // موقعیت انبار، سوله، یا دپوی باز
  supplier: varchar('supplier', { length: 255 }), // فولاد مبارکه، ذوب‌آهن اصفهان و غیره
  status: varchar('status', { length: 50 }).default('in_stock').notNull(), // 'in_stock' | 'low_stock' | 'out_of_stock' | 'quarantine'
  notes: text('notes'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
}, (table) => [
  uniqueIndex('uq_item_code_tenant').on(table.tenantId, table.itemCode),
  index('idx_inventory_items_tenant_id').on(table.tenantId),
  index('idx_inventory_items_category').on(table.category),
]);

/**
 * 11. Inventory Transactions Table (تراکنش‌ها، ورود به انبار و حواله خروج به خط ساخت سازه)
 */
export const inventoryTransactions = pgTable('inventory_transactions', {
  id: serial('id').primaryKey(),
  tenantId: integer('tenant_id').references(() => tenants.id, { onDelete: 'cascade' }).notNull(),
  itemId: integer('item_id').references(() => inventoryItems.id, { onDelete: 'cascade' }).notNull(),
  dossierId: integer('dossier_id').references(() => dossiers.id, { onDelete: 'set null' }),
  type: varchar('type', { length: 50 }).notNull(), // 'receipt' | 'issue' | 'adjustment' | 'return' | 'reserve' | 'release'
  quantity: integer('quantity').notNull(),
  referenceNo: varchar('reference_no', { length: 100 }), // شماره حواله یا رسید ورود
  performedBy: varchar('performed_by', { length: 128 }).references(() => users.id, { onDelete: 'set null' }),
  notes: text('notes'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
}, (table) => [
  uniqueIndex('uq_inv_trans_tenant_ref').on(table.tenantId, table.referenceNo),
  index('idx_inv_trans_tenant_id').on(table.tenantId),
  index('idx_inv_trans_item_id').on(table.itemId),
  index('idx_inv_trans_dossier_id').on(table.dossierId),
]);

/**
 * 12. Work Orders Table (دستور کارهای ساخت اسکلت فولادی، ردیابی پارت‌ها و ایستگاه‌های کارگاهی)
 */
export const workOrders = pgTable('work_orders', {
  id: serial('id').primaryKey(),
  tenantId: integer('tenant_id').references(() => tenants.id, { onDelete: 'cascade' }).notNull(),
  dossierId: integer('dossier_id').references(() => dossiers.id, { onDelete: 'set null' }),
  orderNumber: varchar('order_number', { length: 100 }).notNull(), // e.g. "WO-1403-101"
  title: varchar('title', { length: 255 }).notNull(),
  station: varchar('station', { length: 50 }).default('cutting').notNull(), // 'cutting' | 'drilling' | 'assembly' | 'welding' | 'sandblast_paint' | 'qc_inspection' | 'ready_dispatch'
  priority: varchar('priority', { length: 50 }).default('normal').notNull(), // 'normal' | 'high' | 'urgent'
  plannedWeightKg: integer('planned_weight_kg').default(0).notNull(),
  completedWeightKg: integer('completed_weight_kg').default(0).notNull(),
  partsCount: integer('parts_count').default(1).notNull(),
  completedPartsCount: integer('completed_parts_count').default(0).notNull(),
  status: varchar('status', { length: 50 }).default('pending').notNull(), // 'pending' | 'in_progress' | 'completed' | 'on_hold'
  assignedLead: varchar('assigned_lead', { length: 255 }),
  targetDate: timestamp('target_date'),
  notes: text('notes'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
}, (table) => [
  uniqueIndex('uq_work_order_tenant').on(table.tenantId, table.orderNumber),
  index('idx_work_orders_tenant_id').on(table.tenantId),
  index('idx_work_orders_dossier_id').on(table.dossierId),
  index('idx_work_orders_station').on(table.station),
]);

/**
 * 13. Invoices Table (صورت‌وضعیت‌های کارکرد ساخت، پیش‌فاکتورها و تسویه‌حساب‌های مالی کارفرما)
 */
export const invoices = pgTable('invoices', {
  id: serial('id').primaryKey(),
  tenantId: integer('tenant_id').references(() => tenants.id, { onDelete: 'cascade' }).notNull(),
  dossierId: integer('dossier_id').references(() => dossiers.id, { onDelete: 'set null' }),
  clientId: integer('client_id').references(() => clients.id, { onDelete: 'set null' }),
  invoiceNumber: varchar('invoice_number', { length: 100 }).notNull(), // e.g. "INV-1403-501"
  title: varchar('title', { length: 255 }).notNull(),
  type: varchar('type', { length: 50 }).default('progress_claim').notNull(), // 'progress_claim' | 'proforma' | 'final'
  totalAmount: varchar('total_amount', { length: 100 }).notNull(),
  currency: varchar('currency', { length: 20 }).default('IRR').notNull(),
  tonnageBilled: integer('tonnage_billed').default(0),
  status: varchar('status', { length: 50 }).default('draft').notNull(), // 'draft' | 'submitted' | 'approved' | 'paid' | 'rejected'
  issueDate: timestamp('issue_date').defaultNow().notNull(),
  dueDate: timestamp('due_date'),
  itemsList: jsonb('items_list'),
  notes: text('notes'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
}, (table) => [
  uniqueIndex('uq_invoice_number_tenant').on(table.tenantId, table.invoiceNumber),
  index('idx_invoices_tenant_id').on(table.tenantId),
  index('idx_invoices_dossier_id').on(table.dossierId),
  index('idx_invoices_client_id').on(table.clientId),
]);

/**
 * 14. Site & Workshop Quality Inspections Table (کنترل کیفیت، تست‌های غیرمخرب جوش NDT و بازرسی نصب سازه)
 */
export const siteInspections = pgTable('site_inspections', {
  id: serial('id').primaryKey(),
  tenantId: integer('tenant_id').references(() => tenants.id, { onDelete: 'cascade' }).notNull(),
  dossierId: integer('dossier_id').references(() => dossiers.id, { onDelete: 'set null' }),
  workOrderId: integer('work_order_id').references(() => workOrders.id, { onDelete: 'set null' }),
  inspectionNumber: varchar('inspection_number', { length: 100 }).notNull(), // e.g. "QC-1403-801"
  title: varchar('title', { length: 255 }).notNull(),
  inspectionType: varchar('inspection_type', { length: 50 }).default('visual_vt').notNull(), // 'visual_vt' | 'ultrasonic_ut' | 'penetrant_pt' | 'magnetic_mt' | 'torque_test' | 'erection_plumb' | 'paint_dft' | 'dimensional'
  location: varchar('location', { length: 150 }).default('workshop').notNull(), // 'workshop' | 'site_erection'
  inspectorName: varchar('inspector_name', { length: 255 }).notNull(),
  inspectorOrg: varchar('inspector_org', { length: 255 }),
  licenseNumber: varchar('license_number', { length: 100 }),
  status: varchar('status', { length: 50 }).default('passed').notNull(), // 'passed' | 'conditional' | 'rejected'
  checklist: jsonb('checklist'),
  defectsSummary: text('defects_summary'),
  reinspectionDate: timestamp('reinspection_date'),
  signedOffAt: timestamp('signed_off_at').defaultNow().notNull(),
  digitalHash: varchar('digital_hash', { length: 128 }),
  notes: text('notes'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
}, (table) => [
  uniqueIndex('uq_inspection_number_tenant').on(table.tenantId, table.inspectionNumber),
  index('idx_inspections_tenant_id').on(table.tenantId),
  index('idx_inspections_dossier_id').on(table.dossierId),
  index('idx_inspections_work_order_id').on(table.workOrderId),
  index('idx_inspections_type').on(table.inspectionType),
  index('idx_inspections_status').on(table.status),
]);

// ==========================================
// Drizzle Relations Definitions
// ==========================================

export const usersRelations = relations(users, ({ many }) => ({
  accounts: many(accounts),
  sessions: many(sessions),
  memberships: many(tenantMembers),
  ownedTenants: many(tenants),
  projects: many(projects),
  engineeredDossiers: many(dossiers, { relationName: 'engineer' }),
  reviewedDossiers: many(dossiers, { relationName: 'reviewer' }),
}));

export const accountsRelations = relations(accounts, ({ one }) => ({
  user: one(users, {
    fields: [accounts.userId],
    references: [users.id],
  }),
}));

export const sessionsRelations = relations(sessions, ({ one }) => ({
  user: one(users, {
    fields: [sessions.userId],
    references: [users.id],
  }),
}));

export const tenantsRelations = relations(tenants, ({ one, many }) => ({
  owner: one(users, {
    fields: [tenants.ownerId],
    references: [users.id],
  }),
  members: many(tenantMembers),
  projects: many(projects),
  clients: many(clients),
  dossiers: many(dossiers),
  inventoryItems: many(inventoryItems),
  inventoryTransactions: many(inventoryTransactions),
  workOrders: many(workOrders),
  invoices: many(invoices),
  siteInspections: many(siteInspections),
}));

export const tenantMembersRelations = relations(tenantMembers, ({ one }) => ({
  tenant: one(tenants, {
    fields: [tenantMembers.tenantId],
    references: [tenants.id],
  }),
  user: one(users, {
    fields: [tenantMembers.userId],
    references: [users.id],
  }),
}));

export const projectsRelations = relations(projects, ({ one }) => ({
  tenant: one(tenants, {
    fields: [projects.tenantId],
    references: [tenants.id],
  }),
  author: one(users, {
    fields: [projects.userId],
    references: [users.id],
  }),
}));

export const clientsRelations = relations(clients, ({ one, many }) => ({
  tenant: one(tenants, {
    fields: [clients.tenantId],
    references: [tenants.id],
  }),
  dossiers: many(dossiers),
  invoices: many(invoices),
}));

export const dossiersRelations = relations(dossiers, ({ one, many }) => ({
  tenant: one(tenants, {
    fields: [dossiers.tenantId],
    references: [tenants.id],
  }),
  client: one(clients, {
    fields: [dossiers.clientId],
    references: [clients.id],
  }),
  assignedEngineer: one(users, {
    fields: [dossiers.assignedEngineerId],
    references: [users.id],
    relationName: 'engineer',
  }),
  assignedReviewer: one(users, {
    fields: [dossiers.assignedReviewerId],
    references: [users.id],
    relationName: 'reviewer',
  }),
  inventoryAllocations: many(inventoryTransactions),
  workOrders: many(workOrders),
  invoices: many(invoices),
  siteInspections: many(siteInspections),
}));

export const inventoryItemsRelations = relations(inventoryItems, ({ one, many }) => ({
  tenant: one(tenants, {
    fields: [inventoryItems.tenantId],
    references: [tenants.id],
  }),
  transactions: many(inventoryTransactions),
}));

export const inventoryTransactionsRelations = relations(inventoryTransactions, ({ one }) => ({
  tenant: one(tenants, {
    fields: [inventoryTransactions.tenantId],
    references: [tenants.id],
  }),
  item: one(inventoryItems, {
    fields: [inventoryTransactions.itemId],
    references: [inventoryItems.id],
  }),
  dossier: one(dossiers, {
    fields: [inventoryTransactions.dossierId],
    references: [dossiers.id],
  }),
  operator: one(users, {
    fields: [inventoryTransactions.performedBy],
    references: [users.id],
  }),
}));

export const workOrdersRelations = relations(workOrders, ({ one, many }) => ({
  tenant: one(tenants, {
    fields: [workOrders.tenantId],
    references: [tenants.id],
  }),
  dossier: one(dossiers, {
    fields: [workOrders.dossierId],
    references: [dossiers.id],
  }),
  siteInspections: many(siteInspections),
}));

export const invoicesRelations = relations(invoices, ({ one }) => ({
  tenant: one(tenants, {
    fields: [invoices.tenantId],
    references: [tenants.id],
  }),
  dossier: one(dossiers, {
    fields: [invoices.dossierId],
    references: [dossiers.id],
  }),
  client: one(clients, {
    fields: [invoices.clientId],
    references: [clients.id],
  }),
}));

export const siteInspectionsRelations = relations(siteInspections, ({ one }) => ({
  tenant: one(tenants, {
    fields: [siteInspections.tenantId],
    references: [tenants.id],
  }),
  dossier: one(dossiers, {
    fields: [siteInspections.dossierId],
    references: [dossiers.id],
  }),
  workOrder: one(workOrders, {
    fields: [siteInspections.workOrderId],
    references: [workOrders.id],
  }),
}));

