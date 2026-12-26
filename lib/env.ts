const num = (v: string | undefined, fallback: number) => {
  const n = Number(v);
  return v?.trim() && Number.isFinite(n) && n >= 0 ? n : fallback;
};

const cityFees = (v: string) =>
  Object.fromEntries(
    v
      .split(",")
      .map((pair) => pair.split(":").map((x) => x.trim()))
      .filter(([city, fee]) => city && Number(fee) > 0)
      .map(([city, fee]) => [city, Number(fee)]),
  ) as Record<string, number>;

export const env = {
  supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL ?? "",
  supabaseAnonKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "",
  serviceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY ?? "",
  paystackSecret: process.env.PAYSTACK_SECRET_KEY ?? "",
  anthropicKey: process.env.ANTHROPIC_API_KEY ?? "",
  aiModel: process.env.ZAFE_AI_MODEL ?? "",
  appUrl: (process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000").replace(/\/$/, ""),
  cronSecret: process.env.CRON_SECRET ?? "",
  adminEmails: (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean),
  feeBps: num(process.env.ZAFE_FEE_BPS, 100),
  feeMinNgn: num(process.env.ZAFE_FEE_MIN_NGN, 25000),
  fxMarginBps: num(process.env.ZAFE_FX_MARGIN_BPS, 100),
  inspectionFeesUsd: cityFees(process.env.ZAFE_INSPECTION_FEES_USD || "Guangzhou warehouse:60,Yiwu warehouse:60,Guangzhou factory:200,Foshan factory:200,Shenzhen factory:200,Dongguan factory:200,Yiwu factory:200,Other coastal factory:300,Inland or remote factory:350"),
  usdNgnRate: num(process.env.ZAFE_USD_NGN_RATE, 0),
  autoReleaseDays: num(process.env.ZAFE_AUTO_RELEASE_DAYS, 7),
  resendKey: process.env.RESEND_API_KEY ?? "",
  emailFrom: process.env.ZAFE_EMAIL_FROM ?? "",
  emailReplyTo: process.env.ZAFE_EMAIL_REPLY_TO ?? "",
};

export const authLive = () => Boolean(env.supabaseUrl && env.supabaseAnonKey);
export const dbLive = () => Boolean(env.supabaseUrl && env.serviceRoleKey);
export const paystackLive = () => Boolean(env.paystackSecret);
// Demo sign-in, demo admin and demo payments are for a laptop only, never a deployment or a real database.
export const demoAllowed = () => !dbLive() && !process.env.VERCEL;
