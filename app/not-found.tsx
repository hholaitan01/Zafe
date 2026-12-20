import Link from "next/link";
import TopBar from "./_ui/TopBar";

export default function NotFound() {
  return (
    <>
      <TopBar />
      <main className="page">
        <div className="wrap stack" style={{ maxWidth: 480, alignItems: "flex-start" }}>
          <h1>Page not found</h1>
          <p className="muted">The link may be old or mistyped.</p>
          <Link href="/" className="btn btn-primary">Go home</Link>
        </div>
      </main>
    </>
  );
}
