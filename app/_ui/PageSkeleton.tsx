// Shown while a page reads its orders. The bar matches TopBar without waiting for the account check.
export default function PageSkeleton() {
  return (
    <>
      <header className="topbar">
        <div className="wrap">
          <img src="/brand/zafe-lockup.svg" alt="Zafe" height={28} style={{ height: 28, width: "auto" }} />
        </div>
      </header>
      <main className="page" aria-busy="true" aria-label="Loading">
        <div className="wrap narrow stack-lg">
          <div className="skeleton" style={{ height: 36, width: "50%" }} />
          {[0, 1, 2].map((i) => (
            <div key={i} className="card stack">
              <div className="skeleton" style={{ height: 20, width: "60%" }} />
              <div className="skeleton" style={{ height: 16, width: "35%" }} />
            </div>
          ))}
        </div>
      </main>
    </>
  );
}
