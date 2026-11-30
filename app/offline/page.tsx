export default function OfflinePage() {
  return (
    <main
      style={{
        minHeight: "100svh",
        display: "grid",
        placeItems: "center",
        padding: 24,
        background: "#07111f",
        color: "#f4f7ee",
        textAlign: "center",
      }}
    >
      <section style={{ maxWidth: 440 }}>
        <div style={{ fontSize: 52, fontWeight: 1000, color: "#caff52" }}>LOOTIX</div>
        <h1 style={{ fontSize: 28, margin: "16px 0 8px" }}>Você está offline</h1>
        <p style={{ color: "#aebcbd", lineHeight: 1.6 }}>
          Parece que a conexão caiu. Reconecte-se à internet e tente novamente para explorar a LOOTIX.
        </p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          style={{
            marginTop: 18,
            border: 0,
            borderRadius: 12,
            padding: "12px 20px",
            background: "#caff52",
            color: "#07111f",
            fontWeight: 900,
            cursor: "pointer",
          }}
        >
          TENTAR NOVAMENTE
        </button>
      </section>
    </main>
  );
}
