"use client";

import { useMemo, useState, type FormEvent } from "react";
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

const stripeKey = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY;
export const stripePromise = stripeKey ? loadStripe(stripeKey) : null;

type StripePaymentElementCheckoutProps = {
  clientSecret: string;
  amount: number;
  currency: string;
  cancelLabel: string;
  onCancel: () => void;
  onConfirm: (paymentIntentId: string) => Promise<void>;
  onErrorMessage: string;
};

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

function formatPrice(amount: number, currency: string) {
  return new Intl.NumberFormat("en-GB", {
    style: "currency",
    currency: currency.toUpperCase(),
  }).format(amount);
}

function getPaymentError(error: unknown, fallback: string) {
  if (axios.isAxiosError<{ detail?: unknown }>(error)) {
    const detail = error.response?.data?.detail;
    if (typeof detail === "string") return detail;
    if (!error.response) return "Could not reach payment services. Check your connection.";
  }
  return fallback;
}

export function StripePaymentElementCheckout(
  props: StripePaymentElementCheckoutProps,
) {
  const appearance = useMemo(() => getStripeAppearance(), []);

  if (!stripePromise) {
    return (
      <p className="billing-checkout__error" role="alert">
        Secure payment is not configured. Please contact support.
      </p>
    );
  }

  if (!appearance) {
    return (
      <div className="host-loading" aria-live="polite">
        <LoaderCircle className="billing-spinner" aria-hidden="true" />
        Preparing secure payment...
      </div>
    );
  }

  return (
    <Elements
      stripe={stripePromise}
      options={{ clientSecret: props.clientSecret, appearance }}
    >
      <PaymentForm {...props} />
    </Elements>
  );
}

function PaymentForm({
  amount,
  currency,
  cancelLabel,
  onCancel,
  onConfirm,
  onErrorMessage,
}: StripePaymentElementCheckoutProps) {
  const stripe = useStripe();
  const elements = useElements();
  const [processing, setProcessing] = useState(false);

  const submitPayment = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!stripe || !elements) {
      toast.error("Secure payment is still loading.");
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

      await onConfirm(paymentIntent.id);
    } catch (error) {
      toast.error(getPaymentError(error, onErrorMessage));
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
          {cancelLabel}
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
