"use client";

import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ChevronDown, MessageCircle } from "lucide-react";

const faqs = [
  {
    question: "What does GreenLight Quiz let my team do?",
    answer:
      "Hosts create quiz arenas and run live multiplayer rounds. Participants join with a room code, while anyone can browse public quizzes and practice solo with timed, relaxed, or untimed play.",
  },
  {
    question: "Is the homepage's “LIVE ROUND” a real game?",
    answer:
      "No. The animated “LIVE ROUND” on the homepage is an illustrative demo. It is not a live arena, real participant activity, or a performance benchmark.",
  },
  {
    question: "Does GreenLight provide or guarantee real-money rewards?",
    answer:
      "No reward or payment is automatic or guaranteed by GreenLight. A host can configure eligible finishing positions to submit payout details and decides any amount; the app does not calculate or guarantee it. Confirm the arrangement directly with the host before submitting banking information.",
  },
  {
    question: "How many people can join an arena, and is lag-free play guaranteed?",
    answer:
      "Player limits depend on the plan shown in your account. We do not publish a verified load-test result or guarantee latency-free play; performance can vary with the plan, network, and devices. Confirm the per-arena limit and test your expected setup before a high-stakes event. Contact sales for planning help.",
  },
  {
    question: "What can I customize for my organization?",
    answer:
      "Workspace settings currently include a brand name, brand color, public-profile visibility, and arena display options. Available plan features and limits vary; ask us to confirm a specific branding requirement before purchase.",
  },
  {
    question: "Does GreenLight claim FERPA, COPPA, or a security certification?",
    answer:
      "This FAQ does not make a FERPA or COPPA compliance or security-certification claim. GreenLight's terms do not permit anyone under 13 to participate, including with adult or school supervision. Before school use or entering student information, request a written review of applicable terms and safeguards from GreenLight and your institution.",
  },
  {
    question: "What should a decision-maker confirm before rollout?",
    answer:
      "Confirm your plan's per-arena player limit, the features included, your event's network and device setup, and any privacy or school requirements. For a large or consequential event, run a representative test rather than relying on an illustrative homepage demo.",
  },
] as const;

export function FAQ() {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const reduceMotion = useReducedMotion();

  return (
    <section id="frequently-asked-questions" className="landing-faq" aria-labelledby="faq-heading">
      <div className="landing-faq__glow" aria-hidden="true" />
      <div className="landing-faq__inner">
        <div className="landing-faq__heading">
          <p>For hosts, teams, and decision-makers</p>
          <h2 id="faq-heading">
            Before you <span>launch</span>
          </h2>
          <span>
            Clear answers about the product, event limits, rewards, and school
            use.
          </span>
        </div>

        <div className="landing-faq__list">
          {faqs.map((faq, index) => {
            const isOpen = activeIndex === index;

            return (
              <motion.div
                id={`faq-item-${index}`}
                className={`landing-faq__item${isOpen ? " landing-faq__item--open" : ""}`}
                key={faq.question}
                initial={reduceMotion ? false : { opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.35 }}
                transition={{ duration: 0.35, delay: index * 0.05 }}
              >
                <button
                  type="button"
                  onClick={() => setActiveIndex(isOpen ? null : index)}
                  aria-expanded={isOpen}
                  aria-controls={`faq-answer-${index}`}
                >
                  <span>{faq.question}</span>
                  <motion.span
                    className="landing-faq__chevron"
                    animate={{ rotate: isOpen ? 180 : 0 }}
                    transition={{ duration: reduceMotion ? 0 : 0.2 }}
                  >
                    <ChevronDown size={22} strokeWidth={3} aria-hidden="true" />
                  </motion.span>
                </button>

                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      id={`faq-answer-${index}`}
                      className="landing-faq__answer"
                      initial={reduceMotion ? false : { height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={reduceMotion ? undefined : { height: 0, opacity: 0 }}
                      transition={{ duration: reduceMotion ? 0 : 0.28 }}
                    >
                      <p>{faq.answer}</p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            );
          })}
        </div>

        <motion.div
          className="landing-faq__support"
          initial={reduceMotion ? false : { opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
        >
          <span className="landing-faq__support-icon" aria-hidden="true">
            <MessageCircle size={24} />
          </span>
          <div>
            <h3>Planning a team or school rollout?</h3>
            <p>Confirm capacity, plan details, and school-use requirements before launch.</p>
          </div>
          <a href="mailto:sales@greenlightquiz.com">Contact our team</a>
        </motion.div>
      </div>
    </section>
  );
}
