"use client";

import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ChevronDown, MessageCircle } from "lucide-react";

const faqs = [
  {
    question: "How do I know there won't be any lag?",
    answer:
      "Greenlight is built for split-second moments. Every player sees the same question and every timer runs in sync, whether they are in the same room or across the world.",
  },
  {
    question: "Will this keep my audience's attention?",
    answer:
      "Yes. Fast rounds, live rankings, and a dramatic five-second countdown turn a regular quiz into a show players cannot look away from.",
  },
  {
    question: "Can I reward winners instantly?",
    answer:
      "You can set up winner payouts and prizes for the final podium. That turns every win from a simple high-five into something players will remember.",
  },
  {
    question: "Can it handle thousands of players?",
    answer:
      "The platform is designed to scale from a private team to a large live event. You stay focused on hosting while the arena handles the crowd.",
  },
  {
    question: "Can I customize it for my brand?",
    answer:
      "You can customize colors, branding, themes, and quiz content so the full experience feels like it belongs to your organization.",
  },
  {
    question: "Can I control the game while it is running?",
    answer:
      "The host has master controls to start rounds, pause play, manage the leaderboard, and guide the energy of the whole arena.",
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
          <p>Answers before you play</p>
          <h2 id="faq-heading">
            Frequently Asked <span>Questions</span>
          </h2>
          <span>Everything you need to start your first live session.</span>
        </div>

        <div className="landing-faq__list">
          {faqs.map((faq, index) => {
            const isOpen = activeIndex === index;

            return (
              <motion.div
                id="faq-support"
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
            <h3>Still have questions?</h3>
            <p>Our team is ready to help you host.</p>
          </div>
          <a href="mailto:hello@greenlightquiz.com">Chat with us</a>
        </motion.div>
      </div>
    </section>
  );
}
