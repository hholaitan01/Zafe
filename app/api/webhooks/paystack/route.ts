import { confirmPayment } from "@/lib/orders/service";
import { validSignature } from "@/lib/paystack";

export async function POST(req: Request) {
  const raw = await req.text();
  if (!validSignature(raw, req.headers.get("x-paystack-signature"))) return new Response("invalid signature", { status: 401 });
  const event = JSON.parse(raw) as { event?: string; data?: { reference?: string } };
  if (event.event === "charge.success" && event.data?.reference) {
    try {
      await confirmPayment(event.data.reference);
    } catch (err) {
      console.error(err);
      return new Response("retry", { status: 500 });
    }
  }
  return new Response("ok");
}
