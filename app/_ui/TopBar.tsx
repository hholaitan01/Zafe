import Link from "next/link";
import { currentEmail, isAdminEmail } from "@/lib/auth";
import { SignOut } from "./actions";

export default async function TopBar() {
  const email = await currentEmail();
  return (
    <header className="topbar">
      <div className="wrap">
        <Link href={email ? "/orders" : "/"} aria-label="Zafe home">
          <img src="/brand/zafe-lockup.svg" alt="Zafe" height={28} style={{ height: 28, width: "auto" }} />
        </Link>
        <nav>
          {email ? (
            <>
              <Link href="/orders">Orders</Link>
              {isAdminEmail(email) && <Link href="/admin">Admin</Link>}
              <SignOut />
            </>
          ) : (
            <Link href="/login" className="btn btn-ghost btn-sm">Sign in</Link>
          )}
        </nav>
      </div>
    </header>
  );
}
