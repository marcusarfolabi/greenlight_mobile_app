"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Elements,
  PaymentElement,
  useElements,
  useStripe,
} from "@stripe/react-stripe-js";
import { loadStripe, type Appearance } from "@stripe/stripe-js";
import axios from "axios";
import { ArrowLeft, CreditCard, LoaderCircle } from "lucide-react";
import toast from "react-hot-toast";
import {
  hostApi,
  type SubscriptionPaymentIntent,
  type SubscriptionPlan,
} from "@/app/lib/host-api";

const stripeKey = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY;
const stripePromise = stripeKey ? loadStripe(stripeKey) : null;

type SubscriptionCheckoutProps = {
  plan: SubscriptionPlan;
  organizationId: number;
  onSuccess: (accessToken: string) => Promise<void>;
  onCancel: () => void;
};

function formatPrice(amount: number, currency: string) {
  return new Intl.NumberFormat(undefined, {
    style: "currency",
    currency: currency.toUpperCase(),
  }).format(amount);
}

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

function getStripeAppearance(): Appearance | null {
  if (typeof window === "undefined") return null;

  const rootStyles = getComputedStyle(document.documentElement);
  const bodyStyles = getComputedStyle(document.body);
  const readColor = (name: string, fallback: string) =>
    rootStyles.getPropertyValue(name).trim() || fallback;

  return {
    theme: "flat",
    variables: {
      colorPrimary: readColor("--brand-primary", "#22c55e"),
      colorBackground: readColor("--background", "#ffffff"),
      colorText: readColor("--foreground", "#0f172a"),
      colorTextSecondary: readColor("--muted-foreground", "#64748b"),
      colorTextPlaceholder: readColor("--muted-foreground", "#64748b"),
      colorDanger: readColor("--color-destructive", "#ff0000"),
      fontFamily: bodyStyles.fontFamily || "Rubik, sans-serif",
      fontSizeBase: "16px",
      spacingUnit: "4px",
      borderRadius: "10px",
    },
  };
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
  const appearance = useMemo(() => getStripeAppearance(), []);

  useEffect(() => {
    let active = true;
    if (!stripePromise) return () => {
      active = false;
    };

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

  if (loading || !appearance || error || !paymentIntent) {
    return (
      <section className="billing-checkout" aria-live="polite">
        {loading || !appearance ? (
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
            disabled={loading || !appearance}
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
          {formatPrice(paymentIntent.amount, paymentIntent.currency)} /{" "}
          {plan.interval}
        </p>
      </div>
      <Elements
        stripe={stripePromise}
        options={{
          clientSecret: paymentIntent.client_secret,
          appearance,
        }}
      >
        <PaymentForm
          amount={paymentIntent.amount}
          currency={paymentIntent.currency}
          paymentIntentId={paymentIntent.payment_intent_id}
          plan={plan}
          organizationId={organizationId}
          onSuccess={onSuccess}
          onCancel={onCancel}
        />
      </Elements>
    </section>
  );
}

function PaymentForm({
  amount,
  currency,
  paymentIntentId,
  plan,
  organizationId,
  onSuccess,
  onCancel,
}: SubscriptionCheckoutProps & {
  amount: number;
  currency: string;
  paymentIntentId: string;
}) {
  const stripe = useStripe();
  const elements = useElements();
  const [processing, setProcessing] = useState(false);

  const submitPayment = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!stripe || !elements) {
      toast.error("Secure checkout is still loading.");
      return;
    }

    setProcessing(true);
    try {
      const { error: submitError } = await elements.submit();
      if (submitError) {
        toast.error(submitError.message || "Check your payment details.");
        return;
      }

      const { error, paymentIntent } = await stripe.confirmPayment({
        elements,
        redirect: "if_required",
      });
      if (error) {
        toast.error(error.message || "Payment could not be completed.");
        return;
      }
      if (paymentIntent?.status !== "succeeded") {
        toast.error("Payment is not complete yet. Please try again.");
        return;
      }

      const activation = await hostApi.confirmSubscriptionPayment(
        organizationId,
        plan.id,
        paymentIntentId,
      );
      await onSuccess(activation.access_token);
    } catch {
      toast.error("Could not activate this subscription. Please contact support if you were charged.");
    } finally {
      setProcessing(false);
    }
  };

  return (
    <form className="billing-checkout__form" onSubmit={submitPayment}>
      <div className="billing-checkout__payment">
        <PaymentElement options={{ layout: "tabs" }} />
      </div>
      <div className="billing-checkout__actions">
        <button
          className="billing-secondary-button"
          type="button"
          onClick={onCancel}
          disabled={processing}
        >
          <ArrowLeft aria-hidden="true" />
          Back
        </button>
        <button
          className="host-primary-button"
          type="submit"
          disabled={processing || !stripe}
        >
          {processing ? (
            <LoaderCircle className="billing-spinner" aria-hidden="true" />
          ) : (
            <CreditCard aria-hidden="true" />
          )}
          {processing ? "Processing..." : `Pay ${formatPrice(amount, currency)}`}
        </button>
      </div>
    </form>
  );
}
