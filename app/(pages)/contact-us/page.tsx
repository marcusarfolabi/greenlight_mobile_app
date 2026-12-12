"use client";

import { FormEvent, useEffect, useState } from "react";
import { Bot, Building2, Mail, Phone, RefreshCw, Send, ShieldCheck } from "lucide-react";
import { ArenaInput } from "../../components/common/ArenaInput";
import { ArenaSelect } from "../../components/common/ArenaSelect";
import { ArenaTextarea } from "../../components/common/ArenaTextarea";

export default function ContactUsPage() {
  const [submitted, setSubmitted] = useState(false);
  const [category, setCategory] = useState("");
  const [challenge, setChallenge] = useState({ left: 7, right: 5, answer: 12 });
  const [mathAnswer, setMathAnswer] = useState("");
  const [challengeError, setChallengeError] = useState("");

  useEffect(() => {
    createChallenge();
  }, []);

  function createChallenge() {
    const left = Math.floor(Math.random() * 8) + 3;
    const right = Math.floor(Math.random() * 8) + 2;
    setChallenge({ left, right, answer: left + right });
    setMathAnswer("");
    setChallengeError("");
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const answer = Number(mathAnswer.trim());
    if (!mathAnswer.trim() || answer !== challenge.answer) {
      setSubmitted(false);
      setChallengeError("Answer the math check correctly before sending.");
      return;
    }

    setSubmitted(true);
    setChallengeError("");
    event.currentTarget.reset();
    setCategory("");
    setMathAnswer("");
    createChallenge();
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

        <form id="contact-us-form" className="contact-form" onSubmit={handleSubmit}>
          {submitted && <p className="contact-success" role="status">Your inquiry is ready for our operations team.</p>}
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
          <button className="marketing-button" type="submit">Send inquiry <Send /></button>
        </form>
      </div>
    </main>
  );
}
