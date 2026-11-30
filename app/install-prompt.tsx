"use client";

import { useEffect, useState } from "react";

type InstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
};

export default function InstallPrompt() {
  const [installEvent, setInstallEvent] = useState<InstallPromptEvent | null>(null);
  const [showIOSHelp, setShowIOSHelp] = useState(false);
  const [installed, setInstalled] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch((error) => {
        console.error("LOOTIX service worker registration failed:", error);
      });
    }

    const standalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (navigator as Navigator & { standalone?: boolean }).standalone === true;
    if (standalone) setInstalled(true);

    const onBeforeInstall = (event: Event) => {
      event.preventDefault();
      setInstallEvent(event as InstallPromptEvent);
      setDismissed(false);
    };
    const onInstalled = () => {
      setInstalled(true);
      setInstallEvent(null);
    };
    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  const isIOS =
    typeof navigator !== "undefined" &&
    /iphone|ipad|ipod/i.test(navigator.userAgent);

  if (installed || dismissed) return null;
  if (!installEvent && !isIOS) return null;

  const buttonStyle = {
    marginTop: 12,
    width: "100%",
    border: 0,
    borderRadius: 10,
    padding: "11px 14px",
    background: "#caff52",
    color: "#07111f",
    fontWeight: 900,
    cursor: "pointer",
  } as const;

  return (
    <div
      role="region"
      aria-label="Instalar LOOTIX"
      style={{
        position: "fixed",
        zIndex: 1000,
        right: 16,
        bottom: "max(16px, env(safe-area-inset-bottom))",
        maxWidth: 340,
        width: "calc(100% - 32px)",
        padding: 14,
        borderRadius: 16,
        border: "1px solid rgba(170,255,88,.45)",
        background: "rgba(7,17,31,.96)",
        color: "#f4f7ee",
        boxShadow: "0 14px 48px rgba(0,0,0,.38)",
        backdropFilter: "blur(14px)",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
        <div
          aria-hidden="true"
          style={{
            width: 38,
            height: 38,
            display: "grid",
            placeItems: "center",
            borderRadius: 11,
            background: "linear-gradient(135deg,#d5ff4f,#63ed9b)",
            color: "#07111f",
            fontWeight: 1000,
            fontSize: 21,
          }}
        >
          L
        </div>
        <div style={{ flex: 1 }}>
          <strong style={{ display: "block", fontSize: 14 }}>Leve a LOOTIX com você</strong>
          <span style={{ display: "block", color: "#aebcbd", fontSize: 12 }}>
            Adicione à tela inicial para abrir como aplicativo.
          </span>
        </div>
        <button
          type="button"
          aria-label="Fechar aviso de instalação"
          onClick={() => {
            setDismissed(true);
            setShowIOSHelp(false);
          }}
          style={{ border: 0, background: "transparent", color: "#aebcbd", fontSize: 20 }}
        >
          ×
        </button>
      </div>
      {installEvent ? (
        <button
          type="button"
          style={buttonStyle}
          onClick={async () => {
            const currentEvent = installEvent;
            setInstallEvent(null);
            try {
              await currentEvent.prompt();
              const choice = await currentEvent.userChoice;
              if (choice.outcome === "accepted") setInstalled(true);
            } catch (error) {
              console.error("LOOTIX install prompt failed:", error);
            }
          }}
        >
          INSTALAR LOOTIX
        </button>
      ) : (
        <>
          <button
            type="button"
            style={buttonStyle}
            onClick={() => setShowIOSHelp((value) => !value)}
            aria-expanded={showIOSHelp}
          >
            COMO ADICIONAR
          </button>
          {showIOSHelp && (
            <p style={{ margin: "10px 0 0", color: "#d5dfd7", fontSize: 12, lineHeight: 1.5 }}>
              No Safari, toque em Compartilhar e depois em “Adicionar à Tela de Início”.
            </p>
          )}
        </>
      )}
    </div>
  );
}
