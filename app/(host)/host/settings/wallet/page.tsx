"use client";

import { useEffect, useState, type FormEvent } from "react";
import {
  ArrowDownLeft,
  ArrowUpRight,
  Coins,
  CreditCard,
  LoaderCircle,
  Wallet as WalletIcon,
} from "lucide-react";
import axios from "axios";
import toast from "react-hot-toast";
import {
  hostApi,
  type TokenPurchaseQuote,
  type TokenUsageSummary,
  type WalletSummary,
  type WalletTopUpIntent,
} from "@/app/lib/host-api";
import {
  StripePaymentElementCheckout,
  stripePromise,
} from "@/app/components/common/StripePaymentElementCheckout";

const PAGE_SIZE = 10;

function getApiError(error: unknown, fallback: string) {
  if (axios.isAxiosError<{ detail?: unknown }>(error)) {
    const detail = error.response?.data?.detail;
    if (typeof detail === "string") return detail;
    if (!error.response) return "Could not reach the server. Check your connection.";
  }
  return fallback;
}

function formatMinorAmount(
  amount: number,
  currency: string,
  fractionDigits: number,
) {
  const majorAmount = amount / 10 ** fractionDigits;
  return new Intl.NumberFormat("en-GB", {
    style: "currency",
    currency: currency.toUpperCase(),
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  }).format(majorAmount);
}

function formatMajorAmount(
  amount: number,
  currency: string,
  fractionDigits: number,
) {
  return new Intl.NumberFormat("en-GB", {
    style: "currency",
    currency: currency.toUpperCase(),
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  }).format(amount);
}

function formatTransactionDate(value: string) {
  return new Intl.DateTimeFormat("en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "UTC",
  }).format(new Date(value));
}

function formatTokens(amount: number) {
  return new Intl.NumberFormat("en-GB").format(amount);
}

export default function WalletSettingsPage() {
  const [wallet, setWallet] = useState<WalletSummary | null>(null);
  const [tokenUsage, setTokenUsage] = useState<TokenUsageSummary | null>(null);
  const [walletLoading, setWalletLoading] = useState(true);
  const [tokenLoading, setTokenLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [walletError, setWalletError] = useState("");
  const [tokenError, setTokenError] = useState("");
  const [topUpAmount, setTopUpAmount] = useState("10");
  const [topUpIntent, setTopUpIntent] = useState<WalletTopUpIntent | null>(null);
  const [topUpLoading, setTopUpLoading] = useState(false);
  const [tokenAmount, setTokenAmount] = useState("10000");
  const [quote, setQuote] = useState<TokenPurchaseQuote | null>(null);
  const [quoteStatus, setQuoteStatus] = useState<{
    tokenAmount: number;
    error: string | null;
  } | null>(null);
  const [purchaseLoading, setPurchaseLoading] = useState(false);
  const currency = wallet?.currency || "gbp";
  const fractionDigits = wallet?.minor_unit_exponent ?? 2;
  const walletLoaded = wallet !== null && !walletLoading;
  const minTopUp = 50 / 10 ** fractionDigits;
  const topUpStep = 1 / 10 ** fractionDigits;
  const parsedTokenAmount = Number(tokenAmount);
  const tokenAmountIsValid =
    Number.isSafeInteger(parsedTokenAmount) && parsedTokenAmount > 0;
  const currentQuote =
    tokenAmountIsValid && quote?.token_amount === parsedTokenAmount
      ? quote
      : null;
  const quoteError =
    quoteStatus?.tokenAmount === parsedTokenAmount ? quoteStatus.error : null;
  const quoteLoading = tokenAmountIsValid && !currentQuote && !quoteError;

  useEffect(() => {
    let active = true;

    Promise.allSettled([
      hostApi.getWallet(0, PAGE_SIZE),
      hostApi.getTokenUsage(),
    ]).then(([walletResult, tokenResult]) => {
      if (!active) return;
      if (walletResult.status === "fulfilled") {
        setWallet(walletResult.value);
        const minimum =
          50 / 10 ** (walletResult.value.minor_unit_exponent ?? 2);
        setTopUpAmount((current) =>
          Number(current) < minimum ? String(minimum) : current,
        );
      } else {
        setWalletError(getApiError(walletResult.reason, "Could not load wallet."));
      }
      if (tokenResult.status === "fulfilled") {
        setTokenUsage(tokenResult.value);
      } else {
        setTokenError(
          getApiError(tokenResult.reason, "Could not load AI token balance."),
        );
      }
      setWalletLoading(false);
      setTokenLoading(false);
    });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!walletLoaded || !tokenAmountIsValid) return;

    let active = true;
    const timeout = window.setTimeout(() => {
      setQuoteStatus({ tokenAmount: parsedTokenAmount, error: null });
      hostApi
        .getTokenPurchaseQuote(parsedTokenAmount)
        .then((result) => {
          if (active) {
            setQuote(result);
            setQuoteStatus(null);
          }
        })
        .catch((error: unknown) => {
          if (active) {
            setQuote(null);
            setQuoteStatus({
              tokenAmount: parsedTokenAmount,
              error: getApiError(error, "Could not calculate the token price."),
            });
          }
        });
    }, 350);

    return () => {
      active = false;
      window.clearTimeout(timeout);
    };
  }, [parsedTokenAmount, tokenAmountIsValid, walletLoaded]);

  const loadMoreTransactions = async () => {
    if (!wallet || loadingMore) return;
    setLoadingMore(true);
    setWalletError("");
    try {
      const nextPage = await hostApi.getWallet(
        wallet.transactions.length,
        PAGE_SIZE,
      );
      setWallet((current) =>
        current
          ? {
              ...nextPage,
              transactions: [...current.transactions, ...nextPage.transactions],
            }
          : nextPage,
      );
    } catch (error) {
      setWalletError(getApiError(error, "Could not load more transactions."));
    } finally {
      setLoadingMore(false);
    }
  };

  const refreshAfterBalanceChange = async (action: string) => {
    const [walletResult, tokenResult] = await Promise.allSettled([
      hostApi.getWallet(0, PAGE_SIZE),
      hostApi.getTokenUsage(),
    ]);
    if (walletResult.status === "fulfilled") {
      setWallet(walletResult.value);
      setWalletError("");
    } else {
      setWalletError(
        `${action} succeeded, but the latest wallet balance could not be loaded. ${getApiError(walletResult.reason, "Refresh the page to see it.")}`,
      );
    }
    if (tokenResult.status === "fulfilled") {
      setTokenUsage(tokenResult.value);
      setTokenError("");
    } else {
      setTokenError(
        `${action} succeeded, but the latest AI token balance could not be loaded. ${getApiError(tokenResult.reason, "Refresh the page to see it.")}`,
      );
    }
  };

  const startTopUp = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const amount = Number(topUpAmount);
    if (!Number.isFinite(amount) || amount < minTopUp) {
      toast.error(
        `Enter at least ${formatMajorAmount(minTopUp, currency, fractionDigits)} to continue.`,
      );
      return;
    }
    if (!stripePromise) {
      toast.error("Secure payment is not configured. Please contact support.");
      return;
    }

    setTopUpLoading(true);
    try {
      const intent = await hostApi.createWalletTopUp(amount);
      setTopUpIntent(intent);
    } catch (error) {
      toast.error(getApiError(error, "Could not prepare wallet top-up."));
    } finally {
      setTopUpLoading(false);
    }
  };

  const confirmTopUp = async (paymentIntentId: string) => {
    await hostApi.confirmWalletTopUp(paymentIntentId);
    setTopUpIntent(null);
    toast.success("Wallet funded successfully.");
    await refreshAfterBalanceChange("Wallet top-up");
  };

  const purchaseTokens = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (
      !Number.isSafeInteger(parsedTokenAmount) ||
      parsedTokenAmount <= 0 ||
      currentQuote?.token_amount !== parsedTokenAmount
    ) {
      toast.error("Enter a valid token amount and wait for its price.");
      return;
    }

    setPurchaseLoading(true);
    try {
      const result = await hostApi.buyTokens(parsedTokenAmount);
      toast.success(
        `${formatTokens(result.tokens_purchased)} AI tokens added to your balance.`,
      );
      await refreshAfterBalanceChange("Token purchase");
    } catch (error) {
      toast.error(getApiError(error, "Could not purchase AI tokens."));
    } finally {
      setPurchaseLoading(false);
    }
  };

  return (
    <section id="settings-wallet" className="host-page">
      <header id="settings-wallet-header" className="host-page__header">
        <div>
          <span className="host-eyebrow">Funds and AI credits</span>
          <h1>Wallet</h1>
          <p>Fund your wallet, purchase AI tokens, and review your activity.</p>
        </div>
      </header>

      <section
        id="settings-wallet-summary"
        className="host-wallet"
        aria-live="polite"
      >
        <span>
          <WalletIcon aria-hidden="true" />
        </span>
        <div>
          <small>Available wallet balance</small>
          <strong>
            {walletLoading
              ? "Loading..."
              : wallet
                ? formatMinorAmount(wallet.balance, currency, fractionDigits)
                : "Unavailable"}
          </strong>
          {wallet && (
            <small>
              {wallet.pending_withheld > 0
                ? `${formatMinorAmount(wallet.pending_withheld, currency, fractionDigits)} reserved`
                : "Shared wallet balance for token purchases and other wallet activity."}
            </small>
          )}
        </div>
      </section>

      {walletError && (
        <p className="host-wallet__error" role="alert">
          {walletError}
        </p>
      )}

      <div className="host-wallet-grid">
        <section className="host-section host-wallet-panel">
          <div className="host-section__heading">
            <div>
              <span>Top up</span>
              <h2>Add funds</h2>
            </div>
            <CreditCard aria-hidden="true" />
          </div>
          {topUpIntent ? (
            <div className="billing-checkout">
              <div className="billing-checkout__summary">
                <span className="host-eyebrow">Wallet top-up</span>
                <h2>
                  {formatMajorAmount(
                    topUpIntent.amount,
                    topUpIntent.currency,
                    fractionDigits,
                  )}
                </h2>
                <p>Payment is processed securely on this page.</p>
              </div>
              <StripePaymentElementCheckout
                clientSecret={topUpIntent.client_secret}
                amount={topUpIntent.amount}
                currency={topUpIntent.currency}
                cancelLabel="Cancel"
                onCancel={() => setTopUpIntent(null)}
                onConfirm={confirmTopUp}
                onErrorMessage="Payment succeeded but the wallet could not be updated. Retry or contact support if you were charged."
              />
            </div>
          ) : (
            <form className="host-wallet-form" onSubmit={startTopUp}>
              <label htmlFor="wallet-top-up-amount">
                Amount ({currency.toUpperCase()})
              </label>
              <div className="host-wallet-form__input">
                <input
                  id="wallet-top-up-amount"
                  type="number"
                  inputMode="decimal"
                  min={minTopUp}
                  step={topUpStep}
                  value={topUpAmount}
                  onChange={(event) => setTopUpAmount(event.target.value)}
                  required
                />
                <span>{currency.toUpperCase()}</span>
              </div>
              <p>Top up using the secure, on-page card form.</p>
              <button
                className="host-primary-button"
                type="submit"
                disabled={topUpLoading || walletLoading || !wallet || !stripePromise}
              >
                {topUpLoading ? (
                  <LoaderCircle className="billing-spinner" aria-hidden="true" />
                ) : (
                  <CreditCard aria-hidden="true" />
                )}
                {topUpLoading ? "Preparing..." : "Continue to payment"}
              </button>
              {!stripePromise && (
                <p className="host-wallet__error" role="alert">
                  Secure payment is not configured. Please contact support.
                </p>
              )}
            </form>
          )}
        </section>

        <section className="host-section host-wallet-panel">
          <div className="host-section__heading">
            <div>
              <span>AI tokens</span>
              <h2>Purchase tokens</h2>
            </div>
            <Coins aria-hidden="true" />
          </div>
          <div className="host-wallet-token-balance" aria-live="polite">
            <small>Available tokens</small>
            <strong>
              {tokenLoading
                ? "Loading..."
                : tokenUsage
                  ? formatTokens(tokenUsage.remaining_tokens)
                  : "Unavailable"}
            </strong>
            {tokenUsage && (
              <small>
                {tokenUsage.plan_name} ·{" "}
                {formatTokens(tokenUsage.used_tokens)} used
              </small>
            )}
          </div>
          {tokenError && (
            <p className="host-wallet__error" role="alert">
              {tokenError}
            </p>
          )}
          <form className="host-wallet-form" onSubmit={purchaseTokens}>
            <label htmlFor="wallet-token-amount">Tokens to purchase</label>
            <input
              id="wallet-token-amount"
              type="number"
              inputMode="numeric"
              min="1"
              step="1"
              value={tokenAmount}
              onChange={(event) => setTokenAmount(event.target.value)}
              required
            />
            <div className="host-wallet-quote" aria-live="polite">
              {!tokenAmountIsValid ? (
                <span>Enter a valid token amount to see the price.</span>
              ) : quoteLoading ? (
                <span>Calculating price...</span>
              ) : currentQuote ? (
                <span>
                  {formatTokens(currentQuote.token_amount)} tokens for{" "}
                  <strong>
                    {formatMajorAmount(
                      currentQuote.cost,
                      currentQuote.currency,
                      fractionDigits,
                    )}
                  </strong>
                </span>
              ) : quoteError ? (
                <span className="host-wallet__error">{quoteError}</span>
              ) : null}
            </div>
            <button
              className="host-primary-button"
              type="submit"
              disabled={
                purchaseLoading ||
                tokenLoading ||
                walletLoading ||
                !wallet ||
                !tokenUsage ||
                !currentQuote ||
                quoteLoading
              }
            >
              {purchaseLoading ? (
                <LoaderCircle className="billing-spinner" aria-hidden="true" />
              ) : (
                <Coins aria-hidden="true" />
              )}
              {purchaseLoading ? "Purchasing..." : "Purchase with wallet"}
            </button>
          </form>
        </section>
      </div>

      <section id="settings-wallet-transactions" className="host-section">
        <div className="host-section__heading">
          <div>
            <span>Activity</span>
            <h2>Wallet transactions</h2>
          </div>
        </div>
        {walletLoading ? (
          <div className="host-loading" aria-live="polite">
            <LoaderCircle className="billing-spinner" aria-hidden="true" />
            Loading transactions...
          </div>
        ) : wallet?.transactions.length ? (
          <div className="host-wallet-transactions">
            {wallet.transactions.map((transaction) => (
              <article className="host-wallet-transaction" key={transaction.id}>
                <span
                  className={`host-wallet-transaction__icon${transaction.amount >= 0 ? " is-credit" : " is-debit"}`}
                >
                  {transaction.amount >= 0 ? (
                    <ArrowDownLeft aria-hidden="true" />
                  ) : (
                    <ArrowUpRight aria-hidden="true" />
                  )}
                </span>
                <div className="host-wallet-transaction__details">
                  <strong>{transaction.description || transaction.type}</strong>
                  <small>
                    {transaction.type.replaceAll("_", " ")} ·{" "}
                    {formatTransactionDate(transaction.created_at)}
                  </small>
                  <small className="host-wallet-transaction__status">
                    {transaction.status}
                  </small>
                </div>
                <strong
                  className={`host-wallet-transaction__amount${transaction.amount >= 0 ? " is-credit" : " is-debit"}`}
                >
                  {transaction.amount > 0 ? "+" : ""}
                  {formatMinorAmount(
                    transaction.amount,
                    currency,
                    fractionDigits,
                  )}
                </strong>
              </article>
            ))}
          </div>
        ) : wallet ? (
          <article className="host-empty host-empty--compact">
            <p>No wallet transactions yet.</p>
          </article>
        ) : null}
        {wallet?.has_more && (
          <button
            className="billing-secondary-button host-wallet-load-more"
            type="button"
            onClick={loadMoreTransactions}
            disabled={loadingMore}
          >
            {loadingMore && (
              <LoaderCircle className="billing-spinner" aria-hidden="true" />
            )}
            {loadingMore ? "Loading..." : "Load more transactions"}
          </button>
        )}
      </section>
    </section>
  );
}
