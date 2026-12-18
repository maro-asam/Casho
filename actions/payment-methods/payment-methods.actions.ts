"use server";

import { revalidatePath } from "next/cache";
import { revalidateStorefront } from "@/lib/store/storefront-cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { dashboardStoreWhere, getDashboardStoreFor } from "@/lib/store/store-guard";
import type { StorePermission } from "@/lib/store/permissions";
import { prisma } from "@/lib/prisma";
import { storePublicUrl } from "@/helpers/BuildStoreURL";
import { decryptSecret, encryptSecret, maskSecret } from "@/lib/secrets";
import { PaymobError, createPaymobCheckout, paymobKeyMode, type PaymobMode } from "@/lib/paymob";
import { PAYMENT_METHODS, isAvailablePaymentMethod, type PaymentMethodKey } from "@/constants/welcome/payment-methods";
import { proofRules } from "@/lib/payments/manual-proof";
import { supportsOnlinePayment } from "@/lib/store/currency";
import {
  COD_DEPOSIT_AUDIENCES,
  COD_DEPOSIT_MODES,
  DEPOSIT_AMOUNT_LIMIT,
  DEPOSIT_NOTE_MAX_LENGTH,
  DEPOSIT_ONLINE_METHOD,
  readCodDepositConfig,
  type CodDepositAudience,
  type CodDepositMode,
} from "@/lib/payments/cod-deposit";
import { paymobReady } from "@/lib/payments/cod-deposit-server";

const manualPaymentMethodKeys = PAYMENT_METHODS.filter((method) => method.manual).map((method) => method.key);

export type ManualPaymentDetails = Record<string, string>;

export type PaymentMethodsSettingsData = {
  storeId: string;
  storeName: string;
  storeSlug: string;
  /** Public address — the custom domain once it's live. */
  storeUrl: string;

  /** Ordered — the first one is preselected at checkout. */
  enabledPaymentMethods: PaymentMethodKey[];
  manualPaymentDetails: ManualPaymentDetails;
  /** What a manual transfer must come with at checkout (the other is optional). */
  transferProof: { payer: boolean; screenshot: boolean };
  /** Where the money lands (transfer details, Paymob keys) is the owner's; a team member only turns methods on/off and orders them. */
  canEditDestinations: boolean;

  /** Deposit on cash on delivery (lib/payments/cod-deposit.ts); amounts in EGP here. */
  codDeposit: CodDepositSettings;
  /** Store currency is EGP: Paymob can take a deposit. */
  onlineCurrency: boolean;

  paymob: {
    connected: boolean;
    /** From the saved keys' prefix. */
    mode: PaymobMode | null;
    secretKeyHint: string | null;
    publicKey: string;
    hasHmacSecret: boolean;
    cardIntegrationId: number | null;
    walletIntegrationId: number | null;
  };
};

export type CodDepositSettings = {
  mode: CodDepositMode;
  /** FIXED: EGP. PERCENT: percent. */
  value: number;
  min: number | null;
  max: number | null;
  minOrder: number | null;
  audience: CodDepositAudience;
  methods: string[];
  note: string;
};

// Retired methods (Kashier) silently drop out of every list.
const isPaymentMethodKey = isAvailablePaymentMethod;

function normalizeEnabledPaymentMethods(paymentMethods: string[] | null | undefined): PaymentMethodKey[] {
  const normalized = [...new Set((paymentMethods ?? []).filter(isPaymentMethodKey))];
  return normalized.length > 0 ? normalized : ["cash_on_delivery"];
}

function normalizeManualPaymentDetails(value: unknown): ManualPaymentDetails {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  const details: ManualPaymentDetails = {};
  for (const [key, rawValue] of Object.entries(value)) {
    if (typeof rawValue === "string") details[key] = rawValue;
  }
  return details;
}

function emptyToNull(value?: string | null) {
  const trimmed = value?.trim() ?? "";
  return trimmed.length ? trimmed : null;
}

function revalidateStorePayments(slug: string) {
  revalidatePath("/dashboard/payment-methods");
  revalidateStorefront(slug);
}

/**
 * The dashboard's store, for a team member only with finance.payment_methods.
 * Where the store's money lands (the merchant's own Paymob keys) stays the
 * owner's: pass "store.ownership", which no member ever has.
 */
async function getOwnedStore(permission: StorePermission = "finance.payment_methods") {
  return prisma.store.findFirst({
    where: await dashboardStoreWhere(permission),
    select: {
      id: true,
      name: true,
      slug: true,
      customDomain: true,
      customDomainStatus: true,
      paymentMethods: true,
      settings: { select: { primaryColor: true, storeCurrency: true } },
      storePaymentSettings: {
        select: {
          enabledPaymentMethods: true,
          manualPaymentDetails: true,
          vodafoneCashNumber: true,
          instapayAddress: true,
          bankTransferDetails: true,
          requireTransferPayer: true,
          requireTransferScreenshot: true,
          paymobSecretKeyEncrypted: true,
          paymobSecretKeyHint: true,
          paymobPublicKey: true,
          paymobHmacSecretEncrypted: true,
          paymobCardIntegrationId: true,
          paymobWalletIntegrationId: true,
          codDepositMode: true,
          codDepositValue: true,
          codDepositMin: true,
          codDepositMax: true,
          codDepositMinOrder: true,
          codDepositAudience: true,
          codDepositMethods: true,
          codDepositNote: true,
        },
      },
    },
  });
}

const toEgp = (piasters: number | null) => (piasters === null ? null : piasters / 100);

export async function GetPaymentMethodsSettingsAction(): Promise<PaymentMethodsSettingsData> {
  const ctx = await getDashboardStoreFor("finance.payment_methods");
  const store = await getOwnedStore();
  if (!store || !ctx) redirect("/");

  const settings = store.storePaymentSettings;
  const enabledPaymentMethods = normalizeEnabledPaymentMethods(
    settings?.enabledPaymentMethods?.length ? settings.enabledPaymentMethods : store.paymentMethods,
  );

  // Legacy columns predate the JSON map — fold them in so nothing typed before is lost.
  const manualPaymentDetails = normalizeManualPaymentDetails(settings?.manualPaymentDetails);
  if (settings?.vodafoneCashNumber && !manualPaymentDetails.vodafone_cash) manualPaymentDetails.vodafone_cash = settings.vodafoneCashNumber;
  if (settings?.instapayAddress && !manualPaymentDetails.instapay) manualPaymentDetails.instapay = settings.instapayAddress;
  if (settings?.bankTransferDetails && !manualPaymentDetails.bank_transfer) manualPaymentDetails.bank_transfer = settings.bankTransferDetails;

  return {
    storeId: store.id,
    storeName: store.name,
    storeSlug: store.slug,
    storeUrl: storePublicUrl(store),
    enabledPaymentMethods,
    manualPaymentDetails,
    transferProof: proofRules(settings),
    canEditDestinations: ctx.isOwner,
    codDeposit: depositSettingsFrom(settings),
    onlineCurrency: supportsOnlinePayment(store.settings?.storeCurrency),
    paymob: {
      connected: paymobReady(settings),
      mode: settings?.paymobPublicKey ? paymobKeyMode(settings.paymobPublicKey, "public") : null,
      secretKeyHint: settings?.paymobSecretKeyEncrypted ? (settings.paymobSecretKeyHint ?? "••••") : null,
      publicKey: settings?.paymobPublicKey ?? "",
      hasHmacSecret: Boolean(settings?.paymobHmacSecretEncrypted),
      cardIntegrationId: settings?.paymobCardIntegrationId ?? null,
      walletIntegrationId: settings?.paymobWalletIntegrationId ?? null,
    },
  };
}

/** Methods shown at checkout, in the merchant's order (first = preselected). */
export async function GetStoreCheckoutPaymentMethodsAction(storeSlug: string) {
  const store = await prisma.store.findUnique({
    where: { slug: storeSlug },
    select: {
      paymentMethods: true,
      settings: { select: { storeCurrency: true } },
      storePaymentSettings: {
        select: {
          enabledPaymentMethods: true,
          paymobSecretKeyEncrypted: true,
          paymobPublicKey: true,
          paymobHmacSecretEncrypted: true,
          paymobCardIntegrationId: true,
          paymobWalletIntegrationId: true,
        },
      },
    },
  });

  if (!store) return [];
  const s = store.storePaymentSettings;
  const enabledKeys = normalizeEnabledPaymentMethods(s?.enabledPaymentMethods?.length ? s.enabledPaymentMethods : store.paymentMethods);

  // Paymob charges in EGP — a store priced in another currency can't offer it.
  const online = supportsOnlinePayment(store.settings?.storeCurrency);
  return enabledKeys
    .filter((key) => key !== "paymob" || (online && paymobReady(s)))
    .map((key) => PAYMENT_METHODS.find((m) => m.key === key)!)
    .map((method) => ({ key: method.key, label: method.label }));
}

// ─── Mutations — each change saves on its own ─────────────────────────────

export type PaymentActionResult = {
  success: boolean;
  message: string;
  errors?: Record<string, string>;
  /** The method can't be turned on before it's set up — open its setup panel. */
  needsSetup?: boolean;
};

type OwnedStore = NonNullable<Awaited<ReturnType<typeof getOwnedStore>>>;

function currentEnabled(store: OwnedStore) {
  return normalizeEnabledPaymentMethods(store.storePaymentSettings?.enabledPaymentMethods?.length ? store.storePaymentSettings.enabledPaymentMethods : store.paymentMethods);
}

function currentDetails(store: OwnedStore) {
  const s = store.storePaymentSettings;
  const details = normalizeManualPaymentDetails(s?.manualPaymentDetails);
  if (s?.vodafoneCashNumber && !details.vodafone_cash) details.vodafone_cash = s.vodafoneCashNumber;
  if (s?.instapayAddress && !details.instapay) details.instapay = s.instapayAddress;
  if (s?.bankTransferDetails && !details.bank_transfer) details.bank_transfer = s.bankTransferDetails;
  return details;
}

/** Writes the enabled list + details and keeps the legacy per-method columns in sync. */
async function writeSettings(
  store: OwnedStore,
  enabled: PaymentMethodKey[],
  details: ManualPaymentDetails,
  extra: Record<string, unknown> = {},
) {
  const fields = {
    enabledPaymentMethods: enabled,
    manualPaymentDetails: details,
    cashOnDeliveryEnabled: enabled.includes("cash_on_delivery"),
    vodafoneCashEnabled: enabled.includes("vodafone_cash"),
    vodafoneCashNumber: emptyToNull(details.vodafone_cash),
    instapayEnabled: enabled.includes("instapay"),
    instapayAddress: emptyToNull(details.instapay),
    bankTransferEnabled: enabled.includes("bank_transfer"),
    bankTransferDetails: emptyToNull(details.bank_transfer),
    paymobEnabled: enabled.includes("paymob"),
    // Kashier is retired; saving anything turns it off for good.
    kashierEnabled: false,
    ...extra,
  };
  await prisma.$transaction([
    prisma.store.update({ where: { id: store.id }, data: { paymentMethods: enabled } }),
    prisma.storePaymentSettings.upsert({ where: { storeId: store.id }, update: fields, create: { storeId: store.id, ...fields } }),
  ]);
  revalidateStorePayments(store.slug);
}

export async function TogglePaymentMethodAction(key: string, on: boolean): Promise<PaymentActionResult> {
  try {
    if (!isPaymentMethodKey(key)) return { success: false, message: "طريقة دفع مش معروفة" };
    const store = await getOwnedStore();
    if (!store) return { success: false, message: "مش لاقيين متجرك" };

    const enabled = currentEnabled(store);
    const details = currentDetails(store);

    if (on) {
      if (key === "paymob" && !paymobReady(store.storePaymentSettings)) return { success: false, needsSetup: true, message: "اربط حساب Paymob الأول" };
      if (manualPaymentMethodKeys.includes(key) && !details[key]?.trim())
        return { success: false, needsSetup: true, message: "اكتب البيانات اللي العميل هيحوّل عليها الأول" };
      if (!enabled.includes(key)) enabled.push(key);
    } else {
      if (enabled.length === 1 && enabled[0] === key) return { success: false, message: "لازم تسيب طريقة دفع واحدة على الأقل" };
      enabled.splice(enabled.indexOf(key), 1);
    }

    await writeSettings(store, enabled, details);
    const label = PAYMENT_METHODS.find((m) => m.key === key)?.label ?? key;
    return { success: true, message: on ? `${label} ظاهر دلوقتي في صفحة الدفع` : `${label} اتشال من صفحة الدفع` };
  } catch (error) {
    console.error("TogglePaymentMethodAction error:", error);
    return { success: false, message: "مقدرناش نحفظ. جرّب تاني." };
  }
}

export async function SaveManualMethodAction(key: string, value: string): Promise<PaymentActionResult> {
  try {
    if (!isPaymentMethodKey(key) || !manualPaymentMethodKeys.includes(key)) return { success: false, message: "طريقة دفع مش معروفة" };
    const text = value.trim();
    if (!text) return { success: false, message: "اكتب البيانات الأول", errors: { details: "اكتب البيانات اللي العميل هيحوّل عليها" } };
    if (text.length > 1000) return { success: false, message: "التعليمات طويلة أوي", errors: { details: "خليها أقل من ١٠٠٠ حرف" } };

    // The number or account shoppers pay into is where the money lands: the owner's call.
    const store = await getOwnedStore("store.ownership");
    if (!store) return { success: false, message: "بيانات التحويل يغيّرها صاحب المتجر بس" };

    const enabled = currentEnabled(store);
    const details = { ...currentDetails(store), [key]: text };
    if (!enabled.includes(key)) enabled.push(key);

    await writeSettings(store, enabled, details);
    return { success: true, message: "اتحفظ وظاهر في صفحة الدفع" };
  } catch (error) {
    console.error("SaveManualMethodAction error:", error);
    return { success: false, message: "مقدرناش نحفظ. جرّب تاني." };
  }
}

const transferProofSchema = z.object({ payer: z.boolean(), screenshot: z.boolean() });

/** What a manual transfer must come with at checkout: the number paid from, the screenshot, both or neither. */
export async function SaveTransferProofRulesAction(input: z.input<typeof transferProofSchema>): Promise<PaymentActionResult> {
  try {
    const parsed = transferProofSchema.safeParse(input);
    if (!parsed.success) return { success: false, message: "مقدرناش نحفظ. جرّب تاني." };
    const store = await getOwnedStore();
    if (!store) return { success: false, message: "مش لاقيين متجرك" };

    const fields = { requireTransferPayer: parsed.data.payer, requireTransferScreenshot: parsed.data.screenshot };
    await prisma.storePaymentSettings.upsert({ where: { storeId: store.id }, update: fields, create: { storeId: store.id, ...fields } });
    revalidateStorePayments(store.slug);
    return { success: true, message: "اتحفظ وصفحة الدفع اتحدثت" };
  } catch (error) {
    console.error("SaveTransferProofRulesAction error:", error);
    return { success: false, message: "مقدرناش نحفظ. جرّب تاني." };
  }
}

const integrationId = z
  .string()
  .trim()
  .regex(/^\d{1,12}$/, "رقم الـ Integration ID أرقام بس")
  .transform(Number)
  .optional()
  .or(z.literal("").transform(() => undefined));

const paymobSchema = z.object({
  secretKey: z.string().trim().max(300, "المفتاح طويل أوي").optional(),
  publicKey: z.string().trim().min(1, "الصق الـ Public Key").max(300, "المفتاح طويل أوي"),
  hmacSecret: z.string().trim().max(300, "الـ HMAC طويل أوي").optional(),
  cardIntegrationId: integrationId,
  walletIntegrationId: integrationId,
});

/**
 * Saves the merchant's Paymob keys. Before anything is stored we open (and
 * abandon) a real payment intention with them — nothing is charged, but it
 * proves the secret key and integration ids work together.
 */
export async function SavePaymobAction(input: z.input<typeof paymobSchema>): Promise<PaymentActionResult> {
  try {
    const parsed = paymobSchema.safeParse(input);
    if (!parsed.success) {
      const errors: Record<string, string> = {};
      for (const issue of parsed.error.issues) errors[String(issue.path[0])] ??= issue.message;
      return { success: false, message: "في بيانات ناقصة", errors };
    }

    const store = await getOwnedStore("store.ownership");
    if (!store) return { success: false, message: "ربط Paymob لصاحب المتجر بس" };
    const saved = store.storePaymentSettings;
    const data = parsed.data;

    let secretKey: string;
    try {
      secretKey = data.secretKey || (saved?.paymobSecretKeyEncrypted ? decryptSecret(saved.paymobSecretKeyEncrypted) : "");
    } catch {
      secretKey = "";
    }
    if (!secretKey) return { success: false, message: "محتاجين الـ Secret Key", errors: { secretKey: "الصق الـ Secret Key" } };
    if (!data.hmacSecret && !saved?.paymobHmacSecretEncrypted) {
      return { success: false, message: "محتاجين الـ HMAC", errors: { hmacSecret: "الصق الـ HMAC Secret" } };
    }

    const secretMode = paymobKeyMode(secretKey, "secret");
    const publicMode = paymobKeyMode(data.publicKey, "public");
    if (!secretMode) return { success: false, message: "الـ Secret Key مش شكله صح", errors: { secretKey: "بيبدأ بـ egy_sk_live_ أو egy_sk_test_" } };
    if (!publicMode) return { success: false, message: "الـ Public Key مش شكله صح", errors: { publicKey: "بيبدأ بـ egy_pk_live_ أو egy_pk_test_" } };
    if (secretMode !== publicMode) {
      return { success: false, message: "المفتاحين مش من نفس الوضع", errors: { publicKey: "واحد تجربة (test) والتاني لايف (live) — خدهم الاتنين من نفس الصفحة" } };
    }

    const integrationIds = [data.cardIntegrationId, data.walletIntegrationId].filter((id): id is number => !!id);
    if (!integrationIds.length) {
      return { success: false, message: "محتاجين Integration ID واحد على الأقل", errors: { cardIntegrationId: "حط رقم الكروت أو المحافظ (أو الاتنين)" } };
    }

    // One check per id: Paymob silently drops an unknown id when it's sent
    // alongside a valid one, and that method would just never show up.
    const checks = [
      ["cardIntegrationId", data.cardIntegrationId],
      ["walletIntegrationId", data.walletIntegrationId],
    ] as const;
    for (const [field, id] of checks) {
      if (!id) continue;
      try {
        await createPaymobCheckout(
          { secretKey, publicKey: data.publicKey, integrationIds: [id] },
          {
            amountCents: 1000,
            items: [{ name: "Casho connection check", amountCents: 1000, quantity: 1 }],
            billing: { firstName: store.name, phone: "+201000000000" },
          },
        );
      } catch (error) {
        const status = error instanceof PaymobError ? error.status : undefined;
        if (status === 401 || status === 403) {
          return { success: false, message: "Paymob رفض الـ Secret Key", errors: { secretKey: "المفتاح ده مش شغال — انسخه تاني من API Keys" } };
        }
        if (status === 404) {
          return {
            success: false,
            message: "Paymob مش لاقي رقم الـ Integration ده",
            errors: { [field]: "الرقم ده مش موجود أو مش متفعّل على حسابك في نفس الوضع (test/live)" },
          };
        }
        return {
          success: false,
          message:
            status !== undefined && status < 500
              ? "Paymob رفض البيانات — اتأكد من الـ Secret Key وأرقام الـ Integration ID وإنهم من نفس الوضع (test/live)."
              : "مقدرناش نوصل لـ Paymob دلوقتي. جرّب كمان شوية.",
        };
      }
    }

    const enabled = currentEnabled(store);
    if (!enabled.includes("paymob")) enabled.unshift("paymob");

    await writeSettings(store, enabled, currentDetails(store), {
      paymobPublicKey: data.publicKey,
      paymobCardIntegrationId: data.cardIntegrationId ?? null,
      paymobWalletIntegrationId: data.walletIntegrationId ?? null,
      ...(data.secretKey && { paymobSecretKeyEncrypted: encryptSecret(data.secretKey), paymobSecretKeyHint: maskSecret(data.secretKey) }),
      ...(data.hmacSecret && { paymobHmacSecretEncrypted: encryptSecret(data.hmacSecret) }),
    });

    return {
      success: true,
      message: secretMode === "live" ? "Paymob شغال — عملاءك يقدروا يدفعوا بالكارت والمحفظة" : "اتربط في وضع التجربة — لما تجهز حط مفاتيح الـ live",
    };
  } catch (error) {
    console.error("SavePaymobAction error:", error);
    return { success: false, message: "مقدرناش نحفظ. جرّب تاني." };
  }
}

export async function ReorderPaymentMethodsAction(keys: string[]): Promise<PaymentActionResult> {
  try {
    const store = await getOwnedStore();
    if (!store) return { success: false, message: "مش لاقيين متجرك" };

    const enabled = currentEnabled(store);
    const ordered = keys.filter((k): k is PaymentMethodKey => isPaymentMethodKey(k) && enabled.includes(k));
    // Anything enabled but missing from the request keeps its place at the end.
    const next = [...new Set([...ordered, ...enabled])];

    await writeSettings(store, next, currentDetails(store));
    return { success: true, message: "الترتيب اتحفظ" };
  } catch (error) {
    console.error("ReorderPaymentMethodsAction error:", error);
    return { success: false, message: "مقدرناش نحفظ الترتيب" };
  }
}

/** Removes the Paymob keys entirely and takes it off checkout. */
export async function DisconnectPaymobAction(): Promise<PaymentActionResult> {
  try {
    const store = await getOwnedStore("store.ownership");
    if (!store) return { success: false, message: "ربط Paymob لصاحب المتجر بس" };

    const remaining = currentEnabled(store).filter((k) => k !== "paymob");
    const enabled: PaymentMethodKey[] = remaining.length ? remaining : ["cash_on_delivery"];

    await writeSettings(store, enabled, currentDetails(store), {
      paymobSecretKeyEncrypted: null,
      paymobSecretKeyHint: null,
      paymobPublicKey: null,
      paymobHmacSecretEncrypted: null,
      paymobCardIntegrationId: null,
      paymobWalletIntegrationId: null,
    });
    return { success: true, message: "Paymob اتفصل ومش هيظهر في صفحة الدفع" };
  } catch (error) {
    console.error("DisconnectPaymobAction error:", error);
    return { success: false, message: "مقدرناش نفصل Paymob. جرّب تاني." };
  }
}

// ─── Deposit on cash on delivery ─────────────────────────────────────────

function depositSettingsFrom(row: Parameters<typeof readCodDepositConfig>[0]): CodDepositSettings {
  // Shown as saved (even a rule that can't work yet), so the form never loses what was typed.
  const mode = (COD_DEPOSIT_MODES as readonly string[]).includes(row?.codDepositMode ?? "") ? (row!.codDepositMode as CodDepositMode) : "OFF";
  const clean = readCodDepositConfig(row);
  return {
    mode,
    value: mode === "FIXED" ? (row?.codDepositValue ?? 0) / 100 : (row?.codDepositValue ?? 0),
    min: toEgp(row?.codDepositMin ?? null),
    max: toEgp(row?.codDepositMax ?? null),
    minOrder: toEgp(row?.codDepositMinOrder ?? null),
    audience: clean.mode === "OFF" ? ((row?.codDepositAudience as CodDepositAudience) ?? "ALL") : clean.audience,
    methods: row?.codDepositMethods ?? [],
    note: row?.codDepositNote ?? "",
  };
}

const egpAmount = z
  .number()
  .finite()
  .min(0, "المبلغ لازم يكون موجب")
  .max(DEPOSIT_AMOUNT_LIMIT / 100, "المبلغ كبير أوي")
  .nullable();

const codDepositSchema = z
  .object({
    mode: z.enum(COD_DEPOSIT_MODES),
    value: z.number().finite().min(0),
    min: egpAmount,
    max: egpAmount,
    minOrder: egpAmount,
    audience: z.enum(COD_DEPOSIT_AUDIENCES),
    methods: z.array(z.string().max(40)).max(30),
    note: z.string().trim().max(DEPOSIT_NOTE_MAX_LENGTH, `خلي الرسالة أقل من ${DEPOSIT_NOTE_MAX_LENGTH} حرف`),
  })
  .superRefine((d, ctx) => {
    if (d.mode === "FIXED" && (d.value <= 0 || d.value > DEPOSIT_AMOUNT_LIMIT / 100))
      ctx.addIssue({ code: "custom", path: ["value"], message: "اكتب مبلغ العربون" });
    if (d.mode === "PERCENT" && (!Number.isInteger(d.value) || d.value < 1 || d.value > 100))
      ctx.addIssue({ code: "custom", path: ["value"], message: "النسبة رقم صحيح من ١ لـ ١٠٠" });
    if (d.min !== null && d.max !== null && d.min > d.max)
      ctx.addIssue({ code: "custom", path: ["max"], message: "الحد الأقصى أقل من الحد الأدنى" });
  });

const piasters = (egp: number | null) => (egp === null || egp <= 0 ? null : Math.round(egp * 100));

/**
 * The store's deposit rule for cash on delivery: how much, from whom, and how
 * it can be paid. Turning it on needs a way to pay it (a transfer with details
 * or Paymob) — otherwise shoppers would be asked for money they can't send.
 */
export async function SaveCodDepositAction(input: z.input<typeof codDepositSchema>): Promise<PaymentActionResult> {
  try {
    const parsed = codDepositSchema.safeParse(input);
    if (!parsed.success) {
      const errors: Record<string, string> = {};
      for (const issue of parsed.error.issues) errors[String(issue.path[0])] ??= issue.message;
      return { success: false, message: parsed.error.issues[0]?.message ?? "في بيانات ناقصة", errors };
    }
    const store = await getOwnedStore();
    if (!store) return { success: false, message: "مش لاقيين متجرك" };
    const d = parsed.data;

    const details = currentDetails(store);
    const ways = [
      ...manualPaymentMethodKeys.filter((key) => details[key]?.trim()),
      ...(paymobReady(store.storePaymentSettings) && supportsOnlinePayment(store.settings?.storeCurrency) ? [DEPOSIT_ONLINE_METHOD] : []),
    ];
    const methods = d.methods.filter((m) => ways.includes(m));
    if (d.mode !== "OFF") {
      if (!currentEnabled(store).includes("cash_on_delivery"))
        return { success: false, message: "فعّل الدفع عند الاستلام الأول" };
      if (ways.length === 0)
        return { success: false, needsSetup: true, message: "العميل محتاج طريقة يدفع بيها العربون: اربط Paymob أو اكتب بيانات تحويل (InstaPay أو محفظة)" };
    }

    const fields = {
      codDepositMode: d.mode,
      codDepositValue: d.mode === "FIXED" ? Math.round(d.value * 100) : d.mode === "PERCENT" ? Math.round(d.value) : 0,
      codDepositMin: piasters(d.min),
      codDepositMax: piasters(d.max),
      codDepositMinOrder: piasters(d.minOrder),
      codDepositAudience: d.audience,
      codDepositMethods: methods,
      codDepositNote: d.note || null,
    };
    await prisma.storePaymentSettings.upsert({ where: { storeId: store.id }, update: fields, create: { storeId: store.id, ...fields } });
    revalidateStorePayments(store.slug);
    return { success: true, message: d.mode === "OFF" ? "العربون اتقفل — الدفع عند الاستلام كامل زي الأول" : "العربون اتحفظ وظاهر في صفحة الدفع" };
  } catch (error) {
    console.error("SaveCodDepositAction error:", error);
    return { success: false, message: "مقدرناش نحفظ. جرّب تاني." };
  }
}
