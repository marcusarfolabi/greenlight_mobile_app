"use client";

import { useEffect, useState } from "react";
import { Check, CreditCard, Wallet } from "lucide-react";
import { hostApi } from "@/app/lib/host-api";

export default function BillingPage() {
  const [plans, setPlans] = useState<Record<string, unknown>[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    hostApi.getSubscriptionPlans().then(setPlans).catch(() => setPlans([])).finally(() => setLoading(false));
  }, []);

  return (
    <main id="host-billing" className="host-page">
      <header id="host-billing-header" className="host-page__header"><div><span className="host-eyebrow">Billing</span><h1>Plans and subscription</h1><p>Manage your workspace plan and payment options.</p></div></header>
      <section id="host-billing-plans" className="host-section">
        {loading ? <div className="host-loading">Loading plans...</div> : plans.length === 0 ? (
          <article className="host-empty"><Wallet /><h2>No plans available</h2><p>Billing plans could not be loaded right now.</p></article>
        ) : (
          <div className="host-card-grid">{plans.map((plan) => (
            <article id={`billing-plan-${String(plan.id)}`} className="host-plan-card" key={String(plan.id)}>
              <span className="host-eyebrow">{String(plan.name || "Plan")}</span>
              <h2>{String(plan.price_text || plan.price || "")}</h2>
              <p>{String(plan.description || "Workspace subscription")}</p>
              <ul>{["Live arena hosting", "Participant analytics", "Workspace controls"].map((feature) => <li key={feature}><Check /> {feature}</li>)}</ul>
              <button className="host-primary-button" type="button"><CreditCard /> Choose plan</button>
            </article>
          ))}</div>
        )}
      </section>
    </main>
  );
}
