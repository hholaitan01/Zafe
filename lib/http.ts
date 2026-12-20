import { currentEmail, isAdminEmail } from "@/lib/auth";
import { OrderError } from "@/lib/orders/rules";
import { ConflictError } from "@/lib/orders/store";

export class HttpError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

export async function body<T = Record<string, unknown>>(req: Request): Promise<T> {
  const raw = await req.text();
  if (raw.length > 100_000) throw new HttpError(413, "Request too large.");
  try {
    return (raw ? JSON.parse(raw) : {}) as T;
  } catch {
    throw new HttpError(400, "Invalid request.");
  }
}

export async function requireEmail(): Promise<string> {
  const email = await currentEmail();
  if (!email) throw new HttpError(401, "Sign in to continue.");
  return email;
}

export async function requireAdmin(): Promise<string> {
  const email = await currentEmail();
  if (!isAdminEmail(email)) throw new HttpError(403, "Admins only.");
  return email!;
}

export function handle<P extends Record<string, string> = Record<string, never>>(fn: (req: Request, params: P) => Promise<unknown>) {
  return async (req: Request, ctx: { params: Promise<P> }) => {
    try {
      return Response.json((await fn(req, await ctx.params)) ?? { ok: true });
    } catch (err) {
      if (err instanceof HttpError) return Response.json({ error: err.message }, { status: err.status });
      if (err instanceof OrderError) return Response.json({ error: err.message }, { status: 400 });
      if (err instanceof ConflictError) return Response.json({ error: err.message }, { status: 409 });
      console.error(err);
      return Response.json({ error: "Something went wrong. Please try again." }, { status: 500 });
    }
  };
}
