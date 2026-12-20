const num = (v: string | undefined, fallback: number) => {
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? n : fallback;
};

export const env = {
  supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL ?? "",
  supabaseAnonKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "",
  serviceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY ?? "",
  paystackSecret: process.env.PAYSTACK_SECRET_KEY ?? "",
  anthropicKey: process.env.ANTHROPIC_API_KEY ?? "",
  aiModel: process.env.ZAFE_AI_MODEL || "claude-opus-5-5",
  appUrl: (process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000").replace(/\/$/, ""),
  cronSecret: process.env.CRON_SECRET ?? "",
  adminEmails: (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean),
  feeBps: num(process.env.ZAFE_FEE_BPS, 200),
  usdNgnRate: num(process.env.ZAFE_USD_NGN_RATE, 0),
  autoReleaseDays: num(process.env.ZAFE_AUTO_RELEASE_DAYS, 7),
};

export const authLive = () => Boolean(env.supabaseUrl && env.supabaseAnonKey);
export const dbLive = () => Boolean(env.supabaseUrl && env.serviceRoleKey);
export const paystackLive = () => Boolean(env.paystackSecret);
