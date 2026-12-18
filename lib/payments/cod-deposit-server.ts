/**
 * DB side of the cash-on-delivery deposit (rules in ./cod-deposit.ts): the
 * store's config and the ways a deposit can actually be paid there right now.
 */
import { MANUAL_PAYMENT_METHOD_KEYS } from "@/constants/payment-methods";
import { prisma } from "@/lib/prisma";
import { supportsOnlinePayment } from "@/lib/store/currency";
import { assessPhoneRisk } from "@/lib/fraud/reputation";
import { canonicalPhone } from "@/lib/fraud/phone";
import {
  DEPOSIT_ONLINE_METHOD,
  depositAmountFor,
  depositMethodsAvailable,
  depositRequiredFor,
  readCodDepositConfig,
  type CodDepositConfig,
} from "./cod-deposit";
import { manualTransferDetail, proofRules, type ProofRules } from "./manual-proof";

type PaymobColumns = {
  paymobSecretKeyEncrypted: string | null;
  paymobPublicKey: string | null;
  paymobHmacSecretEncrypted: string | null;
  paymobCardIntegrationId: number | null;
  paymobWalletIntegrationId: number | null;
};

/** Every piece a Paymob checkout + its callback needs is saved. */
export function paymobReady(s: PaymobColumns | null | undefined) {
  return Boolean(
    s?.paymobSecretKeyEncrypted && s.paymobPublicKey && s.paymobHmacSecretEncrypted && (s.paymobCardIntegrationId || s.paymobWalletIntegrationId),
  );
}

export const COD_DEPOSIT_SELECT = {
  codDepositMode: true,
  codDepositValue: true,
  codDepositMin: true,
  codDepositMax: true,
  codDepositMinOrder: true,
  codDepositAudience: true,
  codDepositMethods: true,
  codDepositNote: true,
  manualPaymentDetails: true,
  vodafoneCashNumber: true,
  instapayAddress: true,
  bankTransferDetails: true,
  requireTransferPayer: true,
  requireTransferScreenshot: true,
  paymobSecretKeyEncrypted: true,
  paymobPublicKey: true,
  paymobHmacSecretEncrypted: true,
  paymobCardIntegrationId: true,
  paymobWalletIntegrationId: true,
} as const;

export type CodDepositSetup = {
  config: CodDepositConfig;
  /** Ways to pay the deposit, in order (manual keys and/or "paymob"). */
  methods: string[];
  /** Where to transfer, per manual method. */
  transferTo: Record<string, string>;
  proof: ProofRules;
};

type SettingsRow =
  | (NonNullable<Parameters<typeof readCodDepositConfig>[0]> & NonNullable<Parameters<typeof manualTransferDetail>[1]> & Partial<PaymobColumns>)
  | null
  | undefined;

/** From a StorePaymentSettings row selected with COD_DEPOSIT_SELECT. */
export function codDepositSetupFrom(settings: SettingsRow, storeCurrency: string | null | undefined): CodDepositSetup {
  const config = readCodDepositConfig(settings);
  const transferTo: Record<string, string> = {};
  for (const key of MANUAL_PAYMENT_METHOD_KEYS) {
    const detail = manualTransferDetail(key, settings);
    if (detail) transferTo[key] = detail;
  }
  const online = supportsOnlinePayment(storeCurrency) && paymobReady(settings as PaymobColumns | null | undefined);
  const methods = depositMethodsAvailable(config, { transferMethods: Object.keys(transferTo), paymobReady: online });
  // A deposit nobody can pay is no deposit: the order goes through as plain cash.
  return { config: methods.length ? config : { ...config, mode: "OFF" }, methods, transferTo, proof: proofRules(settings) };
}

export async function loadCodDepositSetup(storeId: string): Promise<CodDepositSetup> {
  const store = await prisma.store.findUnique({
    where: { id: storeId },
    select: { settings: { select: { storeCurrency: true } }, storePaymentSettings: { select: COD_DEPOSIT_SELECT } },
  });
  return codDepositSetupFrom(store?.storePaymentSettings ?? null, store?.settings?.storeCurrency);
}

/** The deposit a phone must pay on an order (piasters), with the store's own reputation rules. */
export async function quoteDepositForPhone(
  storeId: string,
  setup: CodDepositSetup,
  order: { total: number; shipping: number },
  phone: string,
): Promise<number> {
  if (depositAmountFor(setup.config, order) <= 0) return 0;
  if (setup.config.audience === "ALL") return depositAmountFor(setup.config, order);
  const risk = await assessPhoneRisk(storeId, canonicalPhone(phone));
  return depositRequiredFor(setup.config, order, { riskLevel: risk.level, deliveredHere: risk.store.delivered });
}

export { DEPOSIT_ONLINE_METHOD };
