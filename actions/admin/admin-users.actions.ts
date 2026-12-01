"use server";

import { revalidatePath } from "next/cache";
import { UserRole } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireAdmin, requireSuperAdmin } from "@/actions/admin/admin-guard.actions";
import { logSecurityEvent } from "@/lib/auth/security-log";
import { hashPassword } from "@/lib/auth/password";
import { passwordSchema } from "@/validations/auth.schema";

type ActionResult = { success: boolean; message: string };

/** Roles assignable here. SALES is managed from the sales team page (it needs a SalesRep row). */
const ASSIGNABLE_ROLES: UserRole[] = [UserRole.USER, UserRole.MEDIA_BUYER, UserRole.ADMIN, UserRole.SUPER_ADMIN];

/** Signs a user out everywhere (e.g. a stolen device or a compromised account). */
export async function revokeUserSessionsAction(userId: string): Promise<ActionResult> {
  try {
    const admin = await requireAdmin();
    if (admin.id === userId) {
      return { success: false, message: "لإنهاء جلساتك إنت استخدم صفحة الأمان في إعدادات حسابك" };
    }

    const target = await prisma.user.findUnique({ where: { id: userId }, select: { id: true, role: true } });
    if (!target) return { success: false, message: "المستخدم مش موجود" };
    if (target.role === UserRole.SUPER_ADMIN && admin.role !== UserRole.SUPER_ADMIN) {
      return { success: false, message: "مينفعش تنهي جلسات سوبر أدمن" };
    }

    const { count } = await prisma.session.deleteMany({ where: { userId } });
    logSecurityEvent({ event: "ALL_SESSIONS_REVOKED", userId, metadata: { byAdminId: admin.id, count } });

    revalidatePath(`/admin/users/${userId}`);
    return { success: true, message: count ? `اتقفلت ${count} جلسة` : "مكانش فيه جلسات مفتوحة" };
  } catch (error) {
    console.error("revokeUserSessionsAction Error:", error);
    return { success: false, message: "حصل خطأ أثناء إنهاء الجلسات" };
  }
}

/** Super-admin only. Can't change your own role or touch sales reps from here. */
export async function setUserRoleAction(userId: string, role: string): Promise<ActionResult> {
  let admin;
  try {
    admin = await requireSuperAdmin();
  } catch {
    return { success: false, message: "تغيير الصلاحيات للسوبر أدمن بس" };
  }

  try {
    if (!(ASSIGNABLE_ROLES as string[]).includes(role)) {
      return { success: false, message: "الصلاحية دي مش متاحة من هنا" };
    }
    if (admin.id === userId) {
      return { success: false, message: "مينفعش تغيّر صلاحيتك إنت" };
    }

    const target = await prisma.user.findUnique({ where: { id: userId }, select: { id: true, role: true } });
    if (!target) return { success: false, message: "المستخدم مش موجود" };
    if (target.role === UserRole.SALES) {
      return { success: false, message: "صلاحية المندوب بتتدار من صفحة فريق المبيعات" };
    }
    if (target.role === role) return { success: true, message: "الصلاحية زي ما هي" };

    await prisma.$transaction([
      prisma.user.update({ where: { id: userId }, data: { role: role as UserRole } }),
      // Elevated or reduced rights take effect on a fresh sign-in.
      prisma.session.deleteMany({ where: { userId } }),
    ]);
    logSecurityEvent({ event: "ROLE_CHANGED", userId, metadata: { byAdminId: admin.id, from: target.role, to: role } });

    revalidatePath("/admin/users");
    revalidatePath(`/admin/users/${userId}`);
    return { success: true, message: "اتغيرت الصلاحية، والمستخدم هيحتاج يسجّل دخول تاني" };
  } catch (error) {
    console.error("setUserRoleAction Error:", error);
    return { success: false, message: "حصل خطأ أثناء تغيير الصلاحية" };
  }
}

/** Marks an email as verified when the owner confirmed it through support. */
export async function markUserEmailVerifiedAction(userId: string): Promise<ActionResult> {
  try {
    await requireAdmin();
    await prisma.user.update({ where: { id: userId }, data: { emailVerified: true } });
    revalidatePath(`/admin/users/${userId}`);
    return { success: true, message: "البريد بقى متأكد" };
  } catch (error) {
    console.error("markUserEmailVerifiedAction Error:", error);
    return { success: false, message: "حصل خطأ" };
  }
}

/**
 * Super-admin only. Gives an account a password the owner asked for through
 * support — e.g. a Google signup that wants to log in with email + password too.
 * Google sign-in keeps working. Every session and pending reset link is dropped,
 * so the owner signs in again with the new password. Never for admins or yourself.
 */
export async function setUserPasswordAction(userId: string, password: string): Promise<ActionResult> {
  let admin;
  try {
    admin = await requireSuperAdmin();
  } catch {
    return { success: false, message: "تعيين كلمة المرور للسوبر أدمن بس" };
  }

  const parsed = passwordSchema.safeParse(password);
  if (!parsed.success) return { success: false, message: parsed.error.issues[0]?.message ?? "كلمة المرور مش صالحة" };

  try {
    if (admin.id === userId) {
      return { success: false, message: "غيّر كلمة مرورك إنت من إعدادات حسابك" };
    }
    const target = await prisma.user.findUnique({ where: { id: userId }, select: { id: true, role: true, password: true } });
    if (!target) return { success: false, message: "المستخدم مش موجود" };
    if (target.role === UserRole.ADMIN || target.role === UserRole.SUPER_ADMIN) {
      return { success: false, message: "مينفعش تعيّن كلمة مرور لأدمن" };
    }

    const hashed = await hashPassword(parsed.data);
    const [, sessions] = await prisma.$transaction([
      prisma.user.update({ where: { id: userId }, data: { password: hashed, passwordAlgo: "argon2id" } }),
      prisma.session.deleteMany({ where: { userId } }),
      prisma.passwordResetToken.deleteMany({ where: { userId } }),
    ]);
    logSecurityEvent({
      event: "PASSWORD_CHANGED",
      userId,
      metadata: { byAdminId: admin.id, hadPassword: !!target.password, sessionsRevoked: sessions.count },
    });

    revalidatePath(`/admin/users/${userId}`);
    return { success: true, message: "اتحفظت كلمة المرور، والمستخدم يقدر يدخل بيها دلوقتي" };
  } catch (error) {
    console.error("setUserPasswordAction Error:", error);
    return { success: false, message: "حصل خطأ أثناء حفظ كلمة المرور" };
  }
}
