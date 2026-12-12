"use client";

import { FormEvent, useState } from "react";
import { Building2, Mail, Phone, Send, ShieldCheck } from "lucide-react";

export default function ContactUsPage() {
  const [submitted, setSubmitted] = useState(false);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitted(true);
    event.currentTarget.reset();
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
          <label>Full name<input name="fullName" required minLength={2} placeholder="Your name" /></label>
          <label>Email address<input name="email" required type="email" placeholder="you@example.com" /></label>
          <label>Department
            <select name="category" required defaultValue="">
              <option value="" disabled>Select a department</option>
              <option value="general">General</option>
              <option value="business">Business</option>
              <option value="school">School</option>
              <option value="billing">Billing</option>
              <option value="technical">Technical support</option>
            </select>
          </label>
          <label>Subject<input name="subject" required minLength={4} placeholder="How can we help?" /></label>
          <label>Message<textarea name="message" required minLength={10} rows={6} placeholder="Share a few details..." /></label>
          <button className="marketing-button" type="submit">Send inquiry <Send /></button>
        </form>
      </div>
    </main>
  );
}
