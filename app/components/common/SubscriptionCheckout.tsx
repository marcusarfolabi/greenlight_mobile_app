"use client";

import { useEffect, useState } from "react";
import {
  Elements,
  PaymentElement,
  useElements,
  useStripe,
} from "@stripe/react-stripe-js";
import { loadStripe } from "@stripe/stripe-js";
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
    if (!stripePromise) return () => {
      active = false;
    };

    hostApi
      .createSubscriptionPaymentIntent(organizationId, plan.id)
      .then((intent) => {
        if (active) setPaymentIntent(intent);
      })
      .catch(() => {
        if (active) setError("Could not prepare checkout. Please try again.");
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
          {formatPrice(paymentIntent.amount, paymentIntent.currency)} /{" "}
          {plan.interval}
        </p>
      </div>
      <Elements
        stripe={stripePromise}
        options={{
          clientSecret: paymentIntent.client_secret,
          appearance: {
            theme: "flat",
            variables: {
              colorPrimary: "#10b981",
              colorText: "#0f172a",
            },
          },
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
      <PaymentElement options={{ layout: "tabs" }} />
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
