"use client";

import { useEffect, useState } from "react";
import {
  BarChart3,
  Check,
  Code2,
  Crown,
  Gamepad2,
  Headset,
  Minus,
  Palette,
  Sparkles,
  Users,
  Zap,
  type LucideIcon,
} from "lucide-react";
import toast from "react-hot-toast";
import {
  hostApi,
  type OrganizationSubscription,
  type SubscriptionPlan,
} from "@/app/lib/host-api";
import { SubscriptionCheckout } from "@/app/components/common/SubscriptionCheckout";
import { useAuthStore } from "@/app/stores/use-auth-store";

type PlanFeature = {
  icon: LucideIcon;
  label: string;
  included: boolean;
};

function formatCurrency(amount: number, currency: string) {
  try {
    return new Intl.NumberFormat(undefined, {
      style: "currency",
      currency: currency.toUpperCase(),
      maximumFractionDigits: 2,
    }).format(amount);
  } catch {
    return `${currency.toUpperCase()} ${amount.toFixed(2)}`;
  }
}

function formatPlanPrice(plan: SubscriptionPlan) {
  const amount = plan.converted_price ?? plan.price;
  if (amount === 0) return "Free";
  return formatCurrency(
    amount,
    plan.converted_currency ?? plan.currency,
  );
}

function formatLimit(value: number | null, unit: string) {
  return value === null ? `Unlimited ${unit}` : `${value.toLocaleString()} ${unit}`;
}

function getPlanFeatures(plan: SubscriptionPlan): PlanFeature[] {
  return [
    { icon: Users, label: formatLimit(plan.max_players, "players"), included: true },
    { icon: Gamepad2, label: formatLimit(plan.max_arenas, "arenas"), included: true },
    {
      icon: Palette,
      label: formatLimit(plan.max_custom_themes, "custom themes"),
      included: true,
    },
    {
      icon: Sparkles,
      label: `${plan.ai_tokens.toLocaleString()} AI tokens per month`,
      included: true,
    },
    { icon: Code2, label: "API access", included: plan.api_access },
    { icon: BarChart3, label: "Advanced analytics", included: plan.analytics },
    { icon: Palette, label: "White labeling", included: plan.white_label },
    { icon: Headset, label: "Priority support", included: plan.priority_support },
  ];
}

export default function BillingPage() {
  const user = useAuthStore((state) => state.user);
  const refreshToken = useAuthStore((state) => state.refreshToken);
  const setAuth = useAuthStore((state) => state.setAuth);
  const rawOrganizationId = user?.org_id ?? user?.organization_id;
  const organizationId =
    typeof rawOrganizationId === "number" && rawOrganizationId > 0
      ? rawOrganizationId
      : null;

  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
  const [currentSubscription, setCurrentSubscription] =
    useState<OrganizationSubscription | null>(null);
  const [selectedPlan, setSelectedPlan] = useState<SubscriptionPlan | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [submittingPlanId, setSubmittingPlanId] = useState<number | null>(null);

  useEffect(() => {
    let active = true;
    Promise.all([
      hostApi.getSubscriptionPlans(),
      organizationId
        ? hostApi.getCurrentSubscription()
        : Promise.resolve(null),
    ])
      .then(([availablePlans, subscription]) => {
        if (!active) return;
        setPlans(
          [...availablePlans].sort(
            (first, second) => first.display_order - second.display_order,
          ),
        );
        setCurrentSubscription(subscription);
      })
      .catch(() => {
        if (active) setLoadError("Could not load plans and subscription details.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [loadAttempt, organizationId]);

  const refreshSubscription = async () => {
    try {
      setCurrentSubscription(await hostApi.getCurrentSubscription());
    } catch {
      toast.error("Plan activated, but subscription details could not be refreshed.");
    }
  };

  const updateAuthAfterActivation = (accessToken: string) => {
    if (user) {
      setAuth(
        { ...user, hasSub: true },
        accessToken,
        refreshToken ?? "",
      );
    }
  };

  const choosePlan = async (plan: SubscriptionPlan) => {
    if (!organizationId) {
      toast.error("Create or join a workspace before subscribing.");
      return;
    }

    if (plan.price > 0) {
      setSelectedPlan(plan);
      return;
    }

    setSubmittingPlanId(plan.id);
    try {
      const activation = await hostApi.subscribeToPlan(organizationId, plan.id);
      updateAuthAfterActivation(activation.access_token);
      toast.success(`${plan.name} plan activated.`);
      await refreshSubscription();
    } catch {
      toast.error("Could not activate this plan. Please try again.");
    } finally {
      setSubmittingPlanId(null);
    }
  };

  const handleCheckoutSuccess = async (accessToken: string) => {
    updateAuthAfterActivation(accessToken);
    setSelectedPlan(null);
    toast.success("Subscription activated successfully.");
    await refreshSubscription();
  };

  return (
    <section id="host-billing" className="host-page">
      <header id="host-billing-header" className="host-page__header">
        <div>
          <span className="host-eyebrow">Billing</span>
          <h1>Plans and subscription</h1>
          <p>Compare the available plans and manage your workspace subscription.</p>
        </div>
      </header>

      {selectedPlan && organizationId ? (
        <section className="host-section">
          <div className="host-section__heading">
            <div>
              <span>Secure payment</span>
              <h2>Subscribe to {selectedPlan.name}</h2>
            </div>
          </div>
          <SubscriptionCheckout
            key={selectedPlan.id}
            plan={selectedPlan}
            organizationId={organizationId}
            onSuccess={handleCheckoutSuccess}
            onCancel={() => setSelectedPlan(null)}
          />
        </section>
      ) : (
        <>
          {currentSubscription && (
            <section className="billing-current-subscription" aria-labelledby="billing-current-title">
              <div className="billing-current-subscription__top">
                <div>
                  <span className="host-eyebrow">Current subscription</span>
                  <h2 id="billing-current-title">
                    {currentSubscription.plan.name}
                  </h2>
                  <p>{currentSubscription.plan.description}</p>
                </div>
                <span className="billing-status">
                  {currentSubscription.status}
                </span>
              </div>
              <div className="billing-current-subscription__details">
                <div>
                  <span>Price</span>
                  <strong>
                    {formatPlanPrice(currentSubscription.plan)}
                    {currentSubscription.plan.price > 0
                      ? ` / ${currentSubscription.plan.interval}`
                      : ""}
                  </strong>
                </div>
                <div>
                  <span>Renews / ends</span>
                  <strong>
                    {currentSubscription.current_period_end
                      ? new Intl.DateTimeFormat(undefined, {
                          dateStyle: "medium",
                        }).format(
                          new Date(currentSubscription.current_period_end),
                        )
                      : "Not provided"}
                  </strong>
                </div>
                <div>
                  <span>AI tokens</span>
                  <strong>
                    {currentSubscription.plan.ai_tokens.toLocaleString()} / month
                  </strong>
                </div>
              </div>
            </section>
          )}

          {!organizationId && (
            <p className="billing-notice">
              Create or join a workspace before subscribing to a plan.
            </p>
          )}

          <section id="host-billing-plans" className="host-section">
            <div className="host-section__heading">
              <div>
                <span>Available from your workspace</span>
                <h2>Choose a plan</h2>
              </div>
            </div>

            {loading ? (
              <div className="host-loading" aria-live="polite">
                Loading plans...
              </div>
            ) : loadError ? (
              <article className="host-empty billing-load-error">
                <p>{loadError}</p>
                <button
                  className="host-primary-button"
                  type="button"
                  onClick={() => {
                    setLoading(true);
                    setLoadError("");
                    setLoadAttempt((attempt) => attempt + 1);
                  }}
                >
                  Try again
                </button>
              </article>
            ) : plans.length === 0 ? (
              <article className="host-empty">
                <Zap aria-hidden="true" />
                <h2>No plans available</h2>
                <p>There are no active subscription plans to show right now.</p>
              </article>
            ) : (
              <div className="billing-plan-grid">
                {plans.map((plan) => {
                  const isCurrent = currentSubscription?.plan_id === plan.id;
                  const PlanIcon = plan.plan_type === "free" ? Zap : Crown;

                  return (
                    <article
                      id={`billing-plan-${plan.id}`}
                      className={`host-plan-card billing-plan-card${isCurrent ? " billing-plan-card--current" : ""}${plan.plan_type === "pro" ? " billing-plan-card--popular" : ""}`}
                      key={plan.id}
                    >
                      <div className="billing-plan-card__heading">
                        <span className="billing-plan-card__icon">
                          <PlanIcon aria-hidden="true" />
                        </span>
                        <div>
                          <span className="host-eyebrow">
                            {plan.plan_type.replaceAll("_", " ")}
                          </span>
                          <h3>{plan.name}</h3>
                        </div>
                        {plan.plan_type === "pro" && (
                          <span className="billing-plan-card__badge">
                            Popular
                          </span>
                        )}
                        {isCurrent && (
                          <span className="billing-plan-card__badge">
                            Current
                          </span>
                        )}
                      </div>

                      <p className="billing-plan-card__description">
                        {plan.description || "Workspace subscription"}
                      </p>

                      <div className="billing-plan-card__price">
                        <strong>{formatPlanPrice(plan)}</strong>
                        {plan.price > 0 && <span>/{plan.interval}</span>}
                      </div>

                      <ul className="billing-plan-card__features">
                        {getPlanFeatures(plan).map((feature) => {
                          const FeatureIcon = feature.icon;
                          const IncludedIcon = feature.included ? Check : Minus;
                          return (
                            <li
                              className={
                                feature.included
                                  ? ""
                                  : "billing-plan-card__feature--excluded"
                              }
                              key={feature.label}
                            >
                              <FeatureIcon aria-hidden="true" />
                              <span>{feature.label}</span>
                              <IncludedIcon aria-hidden="true" />
                            </li>
                          );
                        })}
                      </ul>

                      <button
                        className="host-primary-button billing-plan-card__button"
                        type="button"
                        disabled={
                          !organizationId ||
                          isCurrent ||
                          submittingPlanId !== null
                        }
                        onClick={() => void choosePlan(plan)}
                      >
                        {submittingPlanId === plan.id ? (
                          "Activating..."
                        ) : isCurrent ? (
                          "Current plan"
                        ) : plan.price === 0 ? (
                          "Activate free plan"
                        ) : (
                          "Choose plan"
                        )}
                      </button>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        </>
      )}
    </section>
  );
}
