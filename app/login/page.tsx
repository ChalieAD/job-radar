export default async function Login({ searchParams }: { searchParams: Promise<{ e?: string }> }) {
  const { e } = await searchParams;
  return (
    <main className="wrap" style={{ minHeight: "100vh", display: "flex", flexDirection: "column", justifyContent: "center" }}>
      <p className="eyebrow" style={{ marginBottom: 20 }}>Private</p>
      <h1 className="serif" style={{ fontSize: 64, margin: "0 0 40px", lineHeight: 1 }}>wegettinthisjob</h1>
      <form action="/api/login" method="post" style={{ display: "flex", gap: 8, flexWrap: "wrap", maxWidth: 480 }}>
        <label htmlFor="password" style={{ position: "absolute", left: -9999 }}>Password</label>
        <input id="password" name="password" type="password" autoComplete="current-password" required placeholder="Password"
          style={{ flex: "1 1 240px", minHeight: 44, padding: "0 18px", border: "1px solid #d4d4d4", borderRadius: 999, fontSize: 15, fontFamily: "inherit" }} />
        <button className="pill dark" type="submit">Enter</button>
      </form>
      {e && <p className="muted" style={{ marginTop: 16, fontSize: 14 }}>{e === "wait" ? "Too many tries. Wait 15 minutes." : "That's not it."}</p>}
    </main>
  );
}
