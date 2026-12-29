"use client";

import { useState } from "react";

export function ShareButton({ menu = false }: { menu?: boolean }) {
  const [status, setStatus] = useState("");
  const label = menu ? "Speisekarte teilen" : "Adria teilen";

  async function share() {
    // Share only the public page, never a tracking token, query or cart.
    const url = new URL(menu ? "/bestellen" : "/", window.location.origin).href;
    setStatus("");
    if (navigator.share) {
      try {
        await navigator.share({ title: menu ? "Speisekarte – Pizzeria Adria" : "Pizzeria Adria Trier-Quint", url });
        return;
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") return;
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setStatus("Link kopiert");
      window.setTimeout(() => setStatus(""), 2400);
    } catch {
      window.prompt("Link kopieren", url);
    }
  }

  return (
    <button type="button" onClick={share} aria-label={label} title={label}
      className="relative inline-flex min-h-11 min-w-11 items-center justify-center gap-2 text-luxury-gold">
      <svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
        <circle cx="18" cy="5" r="3" /><circle cx="6" cy="12" r="3" /><circle cx="18" cy="19" r="3" />
        <path d="M8.6 10.5 15.4 6.5m-6.8 7 6.8 4" />
      </svg>
      {!menu && label}
      <span role="status" className={status ? "absolute right-0 z-50 whitespace-nowrap rounded-lg bg-stone-900 px-3 py-2 text-sm text-white shadow-lg " + (menu ? "top-full" : "bottom-full") : "sr-only"}>{status}</span>
    </button>
  );
}
