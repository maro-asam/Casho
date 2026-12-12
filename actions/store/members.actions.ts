"use server";

// Accepting or declining an invitation to a store's team. Managing the team
// itself (accounts, permissions, branches) lives in actions/team/team.actions.ts.

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/actions/auth/require.actions";
import { SwitchStoreAction } from "./workspace.actions";
import { createNotification } from "@/lib/notifications/in-app";
import { recordStoreAudit } from "@/lib/audit/store-audit";
import { membershipFromInvitation } from "@/lib/team/service";

// ─── AcceptInvitationAction ──────────────────────────────────────────────────

export async function AcceptInvitationAction(
  invitationId: string,
): Promise<{ success: boolean; message: string; storeId?: string }> {
  const user = await requireAuth();

  const invitation = await prisma.storeInvitation.findUnique({
    where: { id: invitationId },
    include: { store: { select: { id: true, name: true } } },
  });

  if (!invitation) return { success: false, message: "الدعوة غير موجودة أو انتهت صلاحيتها" };
  if (invitation.acceptedAt) return { success: false, message: "تم قبول هذه الدعوة مسبقاً" };
  if (invitation.declinedAt) return { success: false, message: "تم رفض هذه الدعوة" };
  if (invitation.expiresAt < new Date()) return { success: false, message: "انتهت صلاحية الدعوة" };

  // Verify email matches (case-insensitive)
  if (invitation.email.toLowerCase() !== user.email.toLowerCase()) {
    return { success: false, message: "هذه الدعوة لبريد إلكتروني مختلف" };
  }

  // Check not already a member
  const existing = await prisma.storeMember.findUnique({
    where: { userId_storeId: { userId: user.id, storeId: invitation.storeId } },
  });
  if (existing) {
    await prisma.storeInvitation.update({
      where: { id: invitationId },
      data: { acceptedAt: new Date() },
    });
    await SwitchStoreAction(invitation.storeId);
    return { success: true, message: "أنت عضو بالفعل في هذا المتجر", storeId: invitation.storeId };
  }

  // The access the invitation carried (role, permissions, branches) becomes the membership.
  // Claiming the invitation first makes a double click accept it once.
  const joined = await prisma.$transaction(async (tx) => {
    const claim = await tx.storeInvitation.updateMany({
      where: { id: invitationId, acceptedAt: null, declinedAt: null },
      data: { acceptedAt: new Date() },
    });
    if (claim.count !== 1) return false;
    const member = await membershipFromInvitation(tx, invitation, user.id);
    await recordStoreAudit(
      {
        storeId: invitation.storeId,
        actorId: user.id,
        action: "member.created",
        resourceType: "member",
        resourceId: member.id,
        metadata: { via: "invitation", invitationId },
      },
      tx,
    );
    return true;
  });
  if (!joined) return { success: false, message: "تم قبول هذه الدعوة مسبقاً" };

  // Notify the store owner
  createNotification({
    storeId: invitation.storeId,
    type: "MEMBER_JOINED",
    title: "انضم عضو جديد",
    message: `${user.name ?? user.email} انضم إلى متجر ${invitation.store.name}`,
    href: "/dashboard/team",
  });

  // Work in the store that invited you from now on (switchable from the POS).
  await SwitchStoreAction(invitation.storeId);

  revalidatePath("/dashboard");
  return { success: true, message: "تم قبول الدعوة بنجاح", storeId: invitation.storeId };
}

// ─── DeclineInvitationAction ─────────────────────────────────────────────────

export async function DeclineInvitationAction(
  invitationId: string,
): Promise<{ success: boolean; message: string }> {
  const user = await requireAuth();

  const invitation = await prisma.storeInvitation.findUnique({
    where: { id: invitationId },
  });

  if (!invitation) return { success: false, message: "الدعوة غير موجودة" };
  if (invitation.email.toLowerCase() !== user.email.toLowerCase()) {
    return { success: false, message: "هذه الدعوة لبريد إلكتروني مختلف" };
  }

  await prisma.storeInvitation.update({
    where: { id: invitationId },
    data: { declinedAt: new Date() },
  });

  return { success: true, message: "تم رفض الدعوة" };
}

// ─── GetInvitationDetailsAction ──────────────────────────────────────────────

export async function GetInvitationDetailsAction(invitationId: string) {
  const invitation = await prisma.storeInvitation.findUnique({
    where: { id: invitationId },
    include: {
      store: { select: { name: true, slug: true } },
      invitedBy: { select: { name: true, email: true } },
    },
  });

  if (!invitation) return null;
  if (invitation.acceptedAt || invitation.declinedAt || invitation.expiresAt < new Date()) {
    return null;
  }

  return {
    id: invitation.id,
    email: invitation.email,
    role: invitation.role,
    storeName: invitation.store.name,
    invitedByName: invitation.invitedBy.name ?? invitation.invitedBy.email,
    expiresAt: invitation.expiresAt,
  };
}
