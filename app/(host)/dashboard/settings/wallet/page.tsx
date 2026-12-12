"use client";

import { useEffect, useState } from "react";
import { Wallet } from "lucide-react";
import { hostApi } from "@/app/lib/host-api";

export default function WalletSettingsPage() {
  const [wallet, setWallet] = useState<Record<string, unknown>>({});
  const [loading, setLoading] = useState(true);
  useEffect(() => { hostApi.getWallet().then(setWallet).catch(() => setWallet({})).finally(() => setLoading(false)); }, []);
  return (
    <main id="settings-wallet" className="host-page host-page--narrow"><header id="settings-wallet-header" className="host-page__header"><div><span className="host-eyebrow">Funds</span><h1>Wallet</h1><p>Review wallet balance and recent activity.</p></div></header>
      <section id="settings-wallet-summary" className="host-wallet"><span><Wallet /></span><div><small>Available balance</small><strong>{loading ? "—" : String(wallet.balance ?? 0)}</strong></div></section>
      <section id="settings-wallet-transactions" className="host-section"><div className="host-section__heading"><div><span>Activity</span><h2>Recent transactions</h2></div></div><article className="host-empty host-empty--compact"><p>No recent transactions.</p></article></section>
    </main>
  );
}
