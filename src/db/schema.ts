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

// ==========================================
// Drizzle Relations Definitions
// ==========================================

export const usersRelations = relations(users, ({ many }) => ({
  accounts: many(accounts),
  sessions: many(sessions),
  memberships: many(tenantMembers),
  ownedTenants: many(tenants),
  projects: many(projects),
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
