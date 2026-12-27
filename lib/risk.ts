import Anthropic from "@anthropic-ai/sdk";
import { env } from "@/lib/env";
import type { RiskFlag, RiskResult } from "@/lib/orders/types";

const RULES: { label: string; detail: string; test: RegExp }[] = [
  {
    label: "Bank details changed",
    detail: "Requests to pay a new or different account are the most common import fraud. Confirm by video call with someone you already know at the company.",
    test: /(new|different|another|changed?|updated?)\s+(bank|account|beneficiary)|account (is|was) (frozen|blocked|under audit)/i,
  },
  {
    label: "Personal account",
    detail: "A factory should be paid into a company account in its registered name, not a personal or relative's account.",
    test: /personal account|my (wife|husband|brother|sister|cousin|friend)'?s? account|private account/i,
  },
  {
    label: "Payment outside escrow",
    detail: "The supplier is steering you to a channel with no protection.",
    test: /western union|moneygram|bitcoin|usdt|crypto|wallet address|gift card|alipay to (my|me)|pay (me )?directly/i,
  },
  {
    label: "Pressure to pay fast",
    detail: "Urgency is used to stop you from checking. A real supplier can wait a day for verification.",
    test: /urgent|immediately|today only|within (an|one|1) hour|price (will|may) (go up|increase) (tomorrow|today)|last chance/i,
  },
  {
    label: "Refuses checks",
    detail: "Unwillingness to allow inspection, a video call, or a sample is a strong warning sign.",
    test: /no (inspection|video|sample)|can'?t (do|show) (a )?video|inspection (is )?not (allowed|possible)/i,
  },
  {
    label: "Price far below market",
    detail: "Prices well under market rates often mean the goods do not exist or will not match the order.",
    test: /(very|extremely|super) (cheap|low price)|lowest price (in|on) (the )?market|factory clearance|\b(70|80|90)% (off|discount)/i,
  },
];

export function ruleCheck(message: string): RiskResult {
  const flags: RiskFlag[] = RULES.filter((r) => r.test.test(message)).map(({ label, detail }) => ({ label, detail }));
  const severe = flags.some((f) => f.label === "Bank details changed" || f.label === "Payment outside escrow");
  const level = severe || flags.length >= 3 ? "high" : flags.length ? "medium" : "low";
  const summary = flags.length
    ? `Found ${flags.length} warning sign${flags.length > 1 ? "s" : ""}. Verify before you pay.`
    : "No common warning signs found. This is not a guarantee: still verify the supplier's bank details by call.";
  return { level, summary, flags, source: "rules" };
}

const SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["level", "summary", "flags"],
  properties: {
    level: { type: "string", enum: ["low", "medium", "high"] },
    summary: { type: "string" },
    flags: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["label", "detail"],
        properties: { label: { type: "string" }, detail: { type: "string" } },
      },
    },
  },
};

const SYSTEM = `You review messages and proforma invoices that Nigerian importers receive from Chinese suppliers, before the importer pays into escrow.
Flag concrete fraud signs only: changed or new bank details, personal or third-party accounts, payment outside escrow (crypto, Western Union, direct transfer), pressure to pay fast, refusal of inspection or video calls, prices far below market, mismatched company names between the invoice and the bank account, and free-mail addresses for a company that claims to be large.
Write for a busy importer: short labels, one plain sentence of detail per flag, and a one-sentence summary of what to do next. Use "low" when nothing concrete is wrong. Never invent facts that are not in the text.`;

let client: Anthropic | null = null;

export async function checkRisk(message: string): Promise<RiskResult> {
  const input = message.trim().slice(0, 8000);
  const rules = ruleCheck(input);
  if (!env.anthropicKey || !env.aiModel || !input) return rules;
  try {
    client ??= new Anthropic();
    const res = await client.beta.messages.create({
      model: env.aiModel,
      max_tokens: 4000,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      system: SYSTEM,
      output_config: { effort: "low", format: { type: "json_schema", schema: SCHEMA } },
      messages: [{ role: "user", content: `<supplier_text>\n${input}\n</supplier_text>` }],
    });
    if (res.stop_reason === "refusal") return rules;
    const text = res.content.flatMap((b) => (b.type === "text" ? [b.text] : [])).join("");
    const ai = JSON.parse(text) as Omit<RiskResult, "source">;
    const labels = new Set(ai.flags.map((f) => f.label.toLowerCase()));
    const flags = [...ai.flags, ...rules.flags.filter((f) => !labels.has(f.label.toLowerCase()))].slice(0, 8);
    const rank = { low: 0, medium: 1, high: 2 } as const;
    const level = rank[rules.level] > rank[ai.level] ? rules.level : ai.level;
    return { level, summary: ai.summary, flags, source: "ai" };
  } catch (err) {
    console.error("Message check fell back to the fixed rules", err);
    return rules;
  }
}
