"use client";

import {
  ArrowRight,
  Check,
  Clock3,
  PlayCircle,
  Trophy,
  Users,
} from "lucide-react";
import { useEffect, useState } from "react";
import {
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from "framer-motion";
import { rootUrl } from "../lib/urls";
import Link from "next/link";

const liveQuestions = [
  {
    round: 3,
    category: "QUICK-FIRE TRIVIA",
    question: "Which planet is known as the Red Planet?",
    answers: ["Venus", "Mars", "Jupiter"],
    percentages: [18, 64, 18],
    correctIndex: 1,
    answered: 2486,
  },
  {
    round: 4,
    category: "WORLD HISTORY",
    question: "Which ancient civilization built Machu Picchu?",
    answers: ["The Maya", "The Romans", "The Inca"],
    percentages: [17, 12, 71],
    correctIndex: 2,
    answered: 3114,
  },
  {
    round: 5,
    category: "POP CULTURE",
    question: "Who painted The Starry Night?",
    answers: ["Vincent van Gogh", "Claude Monet", "Pablo Picasso"],
    percentages: [82, 11, 7],
    correctIndex: 0,
    answered: 1898,
  },
];

function AnimatedCounter({
  target,
  duration,
  delay = 0,
  padLength,
}: {
  target: number;
  duration: number;
  delay?: number;
  padLength?: number;
}) {
  const count = useMotionValue(0);
  const displayedCount = useTransform(count, (value) => {
    const rounded = Math.round(value);
    return padLength
      ? String(rounded).padStart(padLength, "0")
      : rounded.toLocaleString("en-US");
  });
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    const controls = animate(count, target, {
      duration: reduceMotion ? 0 : duration,
      delay: reduceMotion ? 0 : delay,
      ease: "easeOut",
    });

    return () => controls.stop();
  }, [count, delay, duration, reduceMotion, target]);

  return <motion.span>{displayedCount}</motion.span>;
}

function AnimatedCountdown() {
  const [seconds, setSeconds] = useState(5);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    if (reduceMotion) return;

    const intervalId = window.setInterval(() => {
      setSeconds((current) => (current === 0 ? 5 : current - 1));
    }, 1000);

    return () => window.clearInterval(intervalId);
  }, [reduceMotion]);

  return (
    <motion.span
      key={seconds}
      initial={reduceMotion ? false : { opacity: 0, y: -5 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: reduceMotion ? 0 : 0.18 }}
    >
      00:{String(seconds).padStart(2, "0")}
    </motion.span>
  );
}

export function HomeHero() {
  const reduceMotion = useReducedMotion();
  const [questionIndex, setQuestionIndex] = useState(0);
  const entrance = reduceMotion ? false : { opacity: 0, y: 22 };
  const liveQuestion = liveQuestions[questionIndex];

  useEffect(() => {
    if (reduceMotion) return;

    const intervalId = window.setInterval(() => {
      setQuestionIndex((current) => (current + 1) % liveQuestions.length);
    }, 5000);

    return () => window.clearInterval(intervalId);
  }, [reduceMotion]);

  return (
    <section id="live-arena" className="home-hero" aria-labelledby="home-title">
      <div className="home-hero__backdrop" aria-hidden="true">
        <span className="home-hero__glow home-hero__glow--primary" />
        <span className="home-hero__glow home-hero__glow--secondary" />
        <span className="home-hero__spark home-hero__spark--one" />
        <span className="home-hero__spark home-hero__spark--two" />
        <span className="home-hero__spark home-hero__spark--three" />
      </div>

      <div className="home-hero__layout">
        <motion.div
          className="home-hero__content"
          initial={reduceMotion ? false : { opacity: 0, x: -28 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.65, ease: "easeOut" }}
        >
          <h1 id="home-title">
            <span className="home-hero__headline-line">Run a</span>
            <span className="home-hero__headline-highlight">Live</span>
            <span className="home-hero__headline-line">Arena</span>
          </h1>

          <p className="home-hero__description">
            Fast rounds, zero boredom, real rewards.
          </p>

          <div className="home-hero__actions">
            <Link
              className="btn-quiz home-hero__primary"
              href={rootUrl("/signup?role=host")}
            >
              <PlayCircle size={19} aria-hidden="true" />
              <span>Go Live Now</span>
              <ArrowRight size={18} aria-hidden="true" />
            </Link>
            <Link className="home-hero__secondary" href={rootUrl("/login")}>
              <Trophy size={18} aria-hidden="true" />
              <span>See the Champions</span>
            </Link>
          </div>

        </motion.div>

        <div className="home-hero__visual" aria-hidden="true">
          <motion.div
            className="home-hero__quiz-card"
            initial={entrance}
            animate={
              reduceMotion
                ? { opacity: 1, y: 0, rotate: 0 }
                : {
                    opacity: 1,
                    y: [0, -16, 0],
                    rotate: [1, -2, 1],
                    rotateY: [8, -6, 8],
                    scale: [1, 1.015, 1],
                  }
            }
            transition={
              reduceMotion
                ? { duration: 0.45 }
                : {
                    opacity: { duration: 0.45, delay: 0.12 },
                    y: { duration: 5, repeat: Infinity, ease: "easeInOut" },
                    rotate: {
                      duration: 6,
                      repeat: Infinity,
                      ease: "easeInOut",
                    },
                    rotateY: {
                      duration: 8,
                      repeat: Infinity,
                      ease: "easeInOut",
                    },
                    scale: {
                      duration: 5,
                      repeat: Infinity,
                      ease: "easeInOut",
                    },
                  }
            }
          >
            <div className="home-hero__quiz-top">
              <span className="home-hero__round-label">
                <span className="home-hero__live-dot" />
                LIVE ROUND
              </span>
              <span className="home-hero__round-count">
                <AnimatedCounter
                  key={`round-${questionIndex}`}
                  target={liveQuestion.round}
                  duration={1.1}
                  delay={0.2}
                  padLength={2}
                />
                <span> / 20</span>
              </span>
            </div>

            <motion.div
              key={`question-${questionIndex}`}
              initial={reduceMotion ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.28 }}
            >
              <div className="home-hero__question">
                <span>{liveQuestion.category}</span>
                <h2>{liveQuestion.question}</h2>
              </div>

              <div className="home-hero__answers">
                {liveQuestion.answers.map((answer, answerIndex) => {
                  const isCorrect = answerIndex === liveQuestion.correctIndex;
                  const percentage = liveQuestion.percentages[answerIndex];

                  return (
                    <motion.div
                      className={`home-hero__answer ${
                        isCorrect ? "home-hero__answer--correct" : ""
                      }`}
                      key={answer}
                      initial={reduceMotion ? false : { opacity: 0, x: 14 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{
                        duration: 0.35,
                        delay: reduceMotion ? 0 : 0.35 + answerIndex * 0.15,
                      }}
                    >
                      <span className="home-hero__answer-letter">
                        {String.fromCharCode(65 + answerIndex)}
                      </span>
                      <span>{answer}</span>
                      {isCorrect && (
                        <span className="home-hero__answer-result">
                          <Check size={14} strokeWidth={3} />
                          <AnimatedCounter
                            key={`percentage-${questionIndex}-${answerIndex}`}
                            target={percentage}
                            duration={1.1}
                            delay={0.55 + answerIndex * 0.08}
                          />
                          %
                        </span>
                      )}
                    </motion.div>
                  );
                })}
              </div>
            </motion.div>

            <div className="home-hero__quiz-footer">
              <div className="home-hero__players">
                <Users size={15} aria-hidden="true" />
                <span>
                  <AnimatedCounter
                    key={`players-${questionIndex}`}
                    target={liveQuestion.answered}
                    duration={1.6}
                    delay={0.4}
                  />{" "}
                  answered
                </span>
              </div>
              <div className="home-hero__timer">
                <Clock3 size={15} aria-hidden="true" />
                <AnimatedCountdown key={`timer-${questionIndex}`} />
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
