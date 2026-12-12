import { prisma } from "@/lib/prisma";

/**
 * A staff account a store created (User.managedByStoreId) exists only to work
 * in stores: with no active membership left (suspended or removed) it can't
 * sign in. A person's own account is never locked here.
 */
export async function staffAccountLocked(userId: string): Promise<boolean> {
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { managedByStoreId: true } });
  if (!user?.managedByStoreId) return false;
  const active = await prisma.storeMember.count({ where: { userId, isActive: true } });
  return active === 0;
}

export const STAFF_LOCKED_MESSAGE = "الحساب ده موقوف. كلّم صاحب المتجر.";
