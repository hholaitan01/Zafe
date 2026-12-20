import { redirect } from "next/navigation";
import { currentEmail } from "@/lib/auth";
import { authLive } from "@/lib/env";
import TopBar from "../_ui/TopBar";
import LoginForm from "./LoginForm";

export const metadata = { title: "Sign in" };

export default async function Login() {
  if (await currentEmail()) redirect("/orders");
  return (
    <>
      <TopBar />
      <main className="page">
        <div className="wrap" style={{ maxWidth: 440 }}>
          <div className="card stack">
            <h1 style={{ fontSize: "var(--t-lg)" }}>Sign in to Zafe</h1>
            <p className="muted">{authLive() ? "We will email you a sign-in link. No password needed." : "Demo mode: enter any email to look around. Nothing is charged."}</p>
            <LoginForm live={authLive()} />
          </div>
        </div>
      </main>
    </>
  );
}
