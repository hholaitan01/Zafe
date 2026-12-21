import TopBar from "./TopBar";

export interface LegalSection {
  title: string;
  body: (string | string[])[];
}

export default function Legal({ title, updated, intro, sections }: { title: string; updated: string; intro: string; sections: LegalSection[] }) {
  return (
    <>
      <TopBar />
      <main className="page">
        <div className="wrap narrow stack-lg">
          <div className="stack" style={{ gap: 8 }}>
            <h1>{title}</h1>
            <p className="small muted">Draft of {updated}</p>
          </div>
          <div className="note note-gold">
            Draft. This document has not been reviewed by a lawyer and is not in force. Text in [square brackets] still needs to be filled in.
          </div>
          <p>{intro}</p>
          {sections.map((s, i) => (
            <section key={s.title} className="stack" style={{ gap: 8 }}>
              <h2>
                {i + 1}. {s.title}
              </h2>
              {s.body.map((part, j) =>
                Array.isArray(part) ? (
                  <ul key={j} className="stack" style={{ gap: 4, paddingLeft: 20 }}>
                    {part.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                ) : (
                  <p key={j}>{part}</p>
                ),
              )}
            </section>
          ))}
        </div>
      </main>
    </>
  );
}
