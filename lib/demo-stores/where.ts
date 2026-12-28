import { Prisma } from "@prisma/client";

/**
 * Casho's own demo stores (the theme examples). Each lives on its own account,
 * `<slug>-demo@casho.store`, made by the seeders in scripts/. A merchant can't
 * have one: signup needs the code we email to the address.
 *
 * The admin lists them on /admin/demo-stores only. Every other list, count and
 * total about merchants uses the REAL_* filters. Money screens (ledger,
 * top-ups, profit) are never filtered: a payment must always be visible.
 */
export const DEMO_EMAIL_SUFFIX = "-demo@casho.store";

export const isDemoEmail = (email: string | null | undefined) => !!email && email.toLowerCase().endsWith(DEMO_EMAIL_SUFFIX);

export const DEMO_STORES: Prisma.StoreWhereInput = { user: { email: { endsWith: DEMO_EMAIL_SUFFIX } } };
export const REAL_STORES: Prisma.StoreWhereInput = { NOT: DEMO_STORES };
export const REAL_USERS: Prisma.UserWhereInput = { NOT: { email: { endsWith: DEMO_EMAIL_SUFFIX } } };
export const REAL_STORE_ORDERS: Prisma.OrderWhereInput = { store: REAL_STORES };

/** `column` (a store id, may be null) isn't a demo store's. For raw SQL. */
export const notDemoStoreSql = (column: Prisma.Sql) =>
  Prisma.sql`(${column} IS NULL OR ${column} NOT IN (SELECT ds."id" FROM "Store" ds JOIN "User" du ON du."id" = ds."userId" WHERE du."email" LIKE ${`%${DEMO_EMAIL_SUFFIX}`}))`;

/** `column` (an email) isn't a demo account's. For raw SQL. */
export const notDemoEmailSql = (column: Prisma.Sql) => Prisma.sql`${column} NOT LIKE ${`%${DEMO_EMAIL_SUFFIX}`}`;
