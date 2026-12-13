"use client";

import { useEffect, useState } from "react";
import axios from "axios";
import { ArrowLeft, LoaderCircle } from "lucide-react";
import {
  hostApi,
  type SubscriptionPaymentIntent,
  type SubscriptionPlan,
} from "@/app/lib/host-api";
import {
  StripePaymentElementCheckout,
  stripePromise,
} from "@/app/components/common/StripePaymentElementCheckout";

type SubscriptionCheckoutProps = {
  plan: SubscriptionPlan;
  organizationId: number;
  onSuccess: (accessToken: string) => Promise<void>;
  onCancel: () => void;
};

function getCheckoutError(error: unknown) {
  if (axios.isAxiosError<{ detail?: unknown }>(error)) {
    const detail = error.response?.data?.detail;
    if (typeof detail === "string") return detail;
    if (error.code === "ECONNABORTED" || error.code === "ETIMEDOUT") {
      return "Payment setup timed out. Please try again.";
    }
    if (!error.response) {
      return "Could not reach payment services. Check your connection and try again.";
    }
  }
  return "Could not prepare checkout. Please try again.";
}

export function SubscriptionCheckout({
  plan,
  organizationId,
  onSuccess,
  onCancel,
}: SubscriptionCheckoutProps) {
  const [paymentIntent, setPaymentIntent] =
    useState<SubscriptionPaymentIntent | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    if (!stripePromise) {
      return () => {
        active = false;
      };
    }

    hostApi
      .createSubscriptionPaymentIntent(organizationId, plan.id)
      .then((intent) => {
        if (active) setPaymentIntent(intent);
      })
      .catch((caught) => {
        if (active) setError(getCheckoutError(caught));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [attempt, organizationId, plan.id]);

  if (!stripePromise) {
    return (
      <section className="billing-checkout">
        <p className="billing-checkout__error">
          Secure checkout is not configured. Please contact support.
        </p>
        <button className="billing-secondary-button" type="button" onClick={onCancel}>
          <ArrowLeft aria-hidden="true" />
          Back to plans
        </button>
      </section>
    );
  }

  if (loading || error || !paymentIntent) {
    return (
      <section className="billing-checkout" aria-live="polite">
        {loading ? (
          <div className="host-loading">
            <LoaderCircle className="billing-spinner" aria-hidden="true" />
            Preparing secure checkout...
          </div>
        ) : (
          <p className="billing-checkout__error">{error}</p>
        )}
        <div className="billing-checkout__actions">
          {!loading && (
            <button
              className="host-primary-button"
              type="button"
              onClick={() => {
                setError("");
                setLoading(true);
                setAttempt((current) => current + 1);
              }}
            >
              Try again
            </button>
          )}
          <button
            className="billing-secondary-button"
            type="button"
            onClick={onCancel}
            disabled={loading}
          >
            <ArrowLeft aria-hidden="true" />
            Back to plans
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="billing-checkout">
      <div className="billing-checkout__summary">
        <span className="host-eyebrow">Order summary</span>
        <h2>{plan.name} plan</h2>
        <p>
          {new Intl.NumberFormat("en-GB", {
            style: "currency",
            currency: paymentIntent.currency.toUpperCase(),
          }).format(paymentIntent.amount)}{" "}
          / {plan.interval}
        </p>
      </div>
      <StripePaymentElementCheckout
        clientSecret={paymentIntent.client_secret}
        amount={paymentIntent.amount}
        currency={paymentIntent.currency}
        cancelLabel="Back"
        onCancel={onCancel}
        onErrorMessage="Could not activate this subscription. Please contact support if you were charged."
        onConfirm={async (paymentIntentId) => {
          const activation = await hostApi.confirmSubscriptionPayment(
            organizationId,
            plan.id,
            paymentIntentId,
          );
          await onSuccess(activation.access_token);
        }}
      />
    </section>
  );
}
