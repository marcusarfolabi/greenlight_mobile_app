"use client";

import { FormEvent, useEffect, useState } from "react";
import axios from "axios";
import { Bot, Building2, Mail, Phone, RefreshCw, Send, ShieldCheck } from "lucide-react";
import { ArenaInput } from "../../components/common/ArenaInput";
import { ArenaSelect } from "../../components/common/ArenaSelect";
import { ArenaTextarea } from "../../components/common/ArenaTextarea";
import { API_BASE_URL } from "@/app/lib/api-base-url";

function getContactErrorMessage(error: unknown) {
  if (axios.isAxiosError(error)) {
    const detail = error.response?.data?.detail;
    if (typeof detail === "string") return detail;
    if (!error.response) {
      return "We couldn't reach the contact service. Check your connection and try again.";
    }
  }
  return "Your inquiry could not be sent. Please try again.";
}

export default function ContactUsPage() {
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [category, setCategory] = useState("");
  const [challenge, setChallenge] = useState({ left: 7, right: 5, answer: 12 });
  const [mathAnswer, setMathAnswer] = useState("");
  const [challengeError, setChallengeError] = useState("");

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const left = Math.floor(Math.random() * 8) + 3;
      const right = Math.floor(Math.random() * 8) + 2;
      setChallenge({ left, right, answer: left + right });
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  function createChallenge() {
    const left = Math.floor(Math.random() * 8) + 3;
    const right = Math.floor(Math.random() * 8) + 2;
    setChallenge({ left, right, answer: left + right });
    setMathAnswer("");
    setChallengeError("");
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;

    const answer = Number(mathAnswer.trim());
    if (!mathAnswer.trim() || answer !== challenge.answer) {
      setSubmitted(false);
      setChallengeError("Answer the math check correctly before sending.");
      return;
    }

    setSubmitting(true);
    setSubmitted(false);
    setSubmitError("");
    setChallengeError("");

    const formData = new FormData(form);
    const inquiry = {
      full_name: String(formData.get("fullName") || "").trim(),
      email: String(formData.get("email") || "").trim(),
      category,
      subject: String(formData.get("subject") || "").trim(),
      message: String(formData.get("message") || "").trim(),
      math_left: challenge.left,
      math_right: challenge.right,
      math_answer: answer,
      website: String(formData.get("website") || ""),
    };

    try {
      await axios.post(`${API_BASE_URL}/contact`, inquiry);
      setSubmitted(true);
      form.reset();
      setCategory("");
      setMathAnswer("");
      createChallenge();
    } catch (error: unknown) {
      console.error("Failed to submit contact inquiry", error);
      setSubmitError(getContactErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main id="contact-us" className="marketing-page">
      <header id="contact-us-header" className="marketing-hero">
        <span className="marketing-eyebrow">Communication desk</span>
        <h1>Contact our <em>operations desk</em></h1>
        <p>Questions about classroom licenses, enterprise rooms, or platform scale? We can help.</p>
      </header>

      <div id="contact-us-layout" className="contact-layout">
        <section id="contact-us-channels" className="contact-channels" aria-label="Contact channels">
          <h2>Direct channels</h2>
          <a className="contact-channel" href="mailto:support@greenlightquiz.com">
            <Mail /><span><small>General support</small><strong>support@greenlightquiz.com</strong></span>
          </a>
          <a className="contact-channel" href="mailto:sales@greenlightquiz.com">
            <Building2 /><span><small>Enterprise licensing</small><strong>sales@greenlightquiz.com</strong></span>
          </a>
          <a className="contact-channel" href="mailto:hello@greenlightquiz.com">
            <Phone /><span><small>Operations</small><strong>hello@greenlightquiz.com</strong></span>
          </a>
          <article className="marketing-card"><ShieldCheck /><h3>Secure inquiry</h3><p>We use an anti-spam review process and never publish submitted contact details.</p></article>
        </section>

        <form id="contact-us-form" className="contact-form" onSubmit={handleSubmit} aria-busy={submitting}>
          <div className="contact-form__honeypot" aria-hidden="true">
            <label htmlFor="contact-website">Leave this field empty</label>
            <input id="contact-website" name="website" type="text" tabIndex={-1} autoComplete="off" />
          </div>
          {submitted && <p className="contact-success" role="status">Your inquiry was sent. Our team will reply to the email address you provided.</p>}
          {submitError && <p className="contact-error" role="alert">{submitError}</p>}
          <ArenaInput
            label="Full name"
            name="fullName"
            required
            minLength={2}
            autoComplete="name"
            placeholder="Your name"
          />
          <ArenaInput
            label="Email address"
            name="email"
            required
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
          />
          <ArenaSelect
            label="Department"
            name="category"
            value={category}
            onChange={setCategory}
            required
            placeholder="Select a department"
            options={[
              { value: "general", label: "General" },
              { value: "business", label: "Business" },
              { value: "school", label: "School" },
              { value: "billing", label: "Billing" },
              { value: "technical", label: "Technical support" },
            ]}
          />
          <ArenaInput
            label="Subject"
            name="subject"
            required
            minLength={4}
            placeholder="How can we help?"
          />
          <ArenaTextarea
            label="Message"
            name="message"
            required
            minLength={10}
            rows={6}
            placeholder="Share a few details..."
          />
          <div className="contact-math-check" aria-labelledby="contact-math-check-title">
            <div className="contact-math-check__heading">
              <span className="contact-math-check__icon"><Bot aria-hidden="true" /></span>
              <div>
                <h2 id="contact-math-check-title">Human check</h2>
                <p>Solve this math question to send your message.</p>
              </div>
              <button
                type="button"
                className="contact-math-check__refresh"
                onClick={createChallenge}
                aria-label="Get a different math question"
                title="New question"
              >
                <RefreshCw aria-hidden="true" />
              </button>
            </div>
            <ArenaInput
              label={`${challenge.left} + ${challenge.right} = ?`}
              name="mathAnswer"
              type="number"
              inputMode="numeric"
              value={mathAnswer}
              onChange={(event) => {
                setMathAnswer(event.target.value);
                if (challengeError) setChallengeError("");
              }}
              min={0}
              required
              error={challengeError || undefined}
            />
          </div>
          <button className="marketing-button" type="submit" disabled={submitting}>
            {submitting ? "Sending..." : "Send inquiry"}
            <Send aria-hidden="true" />
          </button>
        </form>
      </div>
    </main>
  );
}
