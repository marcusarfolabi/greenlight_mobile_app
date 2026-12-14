"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  Globe2,
  Home,
  Landmark,
  Leaf,
  MessageCircle,
  Palette,
  Star,
  Trophy,
  Brain,
  ChevronRight,
  ListChecks,
  UserRound,
  Cpu,
  type LucideIcon,
} from "lucide-react";
import { playerApi, type PlayerArena } from "@/app/lib/player-api";
import { hostApi } from "@/app/lib/host-api";

interface DiscoveryCategory {
  id?: number;
  name: string;
  slug: string;
  icon: LucideIcon;
  color: string;
}

interface FeaturedQuiz {
  id: string;
  accessCode?: number;
  category: string;
  title: string;
  questions: string;
  author?: string;
}

const categoryVisuals: Record<string, { icon: LucideIcon; color: string }> = {
  "art & literature": { icon: Palette, color: "peach" },
  entertainment: { icon: Star, color: "gold" },
  geography: { icon: Globe2, color: "mint" },
  history: { icon: Landmark, color: "blue" },
  languages: { icon: MessageCircle, color: "cream" },
  "science & nature": { icon: Leaf, color: "lime" },
  sports: { icon: Trophy, color: "orange" },
  trivia: { icon: Brain, color: "lavender" },
  technology: { icon: Cpu, color: "blue" },
};

const startCategory: DiscoveryCategory = {
  name: "Start",
  slug: "start",
  icon: Home,
  color: "pink",
};

function toFeaturedQuiz(arena: PlayerArena): FeaturedQuiz {
  return {
    id: arena.id,
    accessCode: arena.access_code,
    category: arena.category_name ?? arena.category ?? "General",
    title: arena.arena_name,
    questions: `${arena.total_questions} questions`,
    author: arena.creator_name ?? "Greenlight",
  };
}

async function listAllPublicArenas() {
  const pageSize = 100;
  const arenas: PlayerArena[] = [];
  let offset = 0;

  while (true) {
    const page = await playerApi.listArenas(offset, pageSize);
    arenas.push(...page);
    if (page.length < pageSize) return arenas;
    offset += pageSize;
  }
}

export function CategoryDiscovery() {
  const railRef = useRef<HTMLDivElement>(null);
  const [categories, setCategories] = useState<DiscoveryCategory[]>([startCategory]);
  const [quizzes, setQuizzes] = useState<FeaturedQuiz[]>([]);
  const [activeCategory, setActiveCategory] = useState(startCategory.slug);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    let active = true;

    Promise.all([
      hostApi.listPublicArenaCategories(),
      listAllPublicArenas(),
    ])
      .then(([publicCategories, publicArenas]) => {
        if (!active) return;
        const categoryItems = publicCategories.map((category) => {
          const visual = categoryVisuals[category.name.toLowerCase()];
          return {
            ...category,
            icon: visual?.icon ?? Brain,
            color: visual?.color ?? "lavender",
          };
        });
        setCategories([startCategory, ...categoryItems]);
        setQuizzes(publicArenas.map(toFeaturedQuiz));
      })
      .catch((error: unknown) => {
        console.error("Failed to load public quiz discovery content", error);
        if (active) {
          setLoadError(
            error instanceof Error
              ? error.message
              : "Could not load public practice quizzes.",
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const scrollRail = (direction: "left" | "right") => {
    railRef.current?.scrollBy({
      left: direction === "left" ? -260 : 260,
      behavior: "smooth",
    });
  };

  const selectCategory = (category: DiscoveryCategory) => {
    setActiveCategory(category.slug);
    document
      .getElementById(`category-${category.slug}`)
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <section
      id="quiz-categories"
      className="category-discovery"
      aria-label="Quiz categories"
    >
      <div id="category-navigation" className="category-rail-wrap">
        <button
          className="category-rail__arrow category-rail__arrow--left"
          type="button"
          onClick={() => scrollRail("left")}
          aria-label="Scroll categories left"
        >
          <ArrowLeft size={18} aria-hidden="true" />
        </button>

        <div className="category-rail" ref={railRef}>
          {categories.map((category) => {
            const Icon = category.icon;
            const isActive = activeCategory === category.slug;

            return (
              <button
                className={`category-item${isActive ? " category-item--active" : ""}`}
                type="button"
                key={category.slug}
                onClick={() => selectCategory(category)}
                aria-pressed={isActive}
              >
                <span
                  className={`category-item__icon category-item__icon--${category.color}`}
                >
                  <Icon size={34} strokeWidth={2.1} aria-hidden="true" />
                </span>
                <span className="category-item__name">{category.name}</span>
              </button>
            );
          })}
        </div>

        <button
          className="category-rail__arrow category-rail__arrow--right"
          type="button"
          onClick={() => scrollRail("right")}
          aria-label="Scroll categories right"
        >
          <ArrowRight size={18} aria-hidden="true" />
        </button>
      </div>
 
      {loading && (
        <p className="category-discovery__status" role="status">
          Loading public practice quizzes...
        </p>
      )}
      {loadError && (
        <p className="category-discovery__status" role="alert">
          {loadError}
        </p>
      )}

      <div id="category-quiz-shelves" className="category-sections">
        {categories.map((category) => {
          const CategoryIcon = category.icon;
          const categoryQuizzes =
            category.slug === startCategory.slug
              ? quizzes.slice(0, 12)
              : quizzes
                  .filter(
                    (quiz) =>
                      quiz.category.toLowerCase() === category.name.toLowerCase(),
                  )
                  .slice(0, 12);

          return (
            <section
              className="category-featured"
              id={`category-${category.slug}`}
              key={category.slug}
              aria-labelledby={`category-heading-${category.slug}`}
            >
              <div className="category-featured__heading">
                <div className="category-featured__title">
                  <span
                    className={`category-featured__icon category-item__icon--${category.color}`}
                    aria-hidden="true"
                  >
                    <CategoryIcon size={20} strokeWidth={2.2} />
                  </span>
                  <div>
                    <p>{category.name} collection</p>
                    <h2 id={`category-heading-${category.slug}`}>
                      {category.name}
                    </h2>
                  </div>
                </div>
                <Link
                  className="category-featured__all"
                  href={`/practice?category=${encodeURIComponent(category.slug)}`}
                >
                  View all
                  <ChevronRight size={16} aria-hidden="true" />
                </Link>
              </div>

              <div className="category-featured__grid-wrap">
                <motion.div
                  className="category-featured__grid"
                  key={category.name}
                  initial={reduceMotion ? false : { opacity: 0, x: 18 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.32, ease: "easeOut" }}
                >
                  {categoryQuizzes.map((quiz, index) =>
                    quiz.accessCode ? (
                      <motion.a
                        href={`/play/solo?access_code=${encodeURIComponent(quiz.accessCode)}`}
                        className={`category-card category-card--${index % 4}`}
                        key={quiz.id}
                        aria-label={`Play ${quiz.title} solo`}
                        initial={reduceMotion ? false : { opacity: 0, y: 18, scale: 0.92 }}
                        animate={
                          reduceMotion
                            ? { opacity: 1, y: 0, scale: 1 }
                            : {
                                opacity: 1,
                                y: [0, -9, 0, -4, 0],
                                scale: [0.92, 1.04, 1],
                              }
                        }
                        transition={{
                          duration: reduceMotion ? 0 : 0.9,
                          delay: reduceMotion ? 0 : index * 0.12,
                          y: {
                            duration: reduceMotion ? 0 : 4.2,
                            repeat: reduceMotion ? 0 : Infinity,
                            repeatDelay: 2.1,
                            ease: "easeInOut",
                            delay: reduceMotion ? 0 : 1.2 + index * 0.16,
                          },
                        }}
                      >
                        <div className="category-card__visual" aria-hidden="true">
                          <motion.span
                            animate={
                              reduceMotion
                                ? { scale: 1 }
                                : { scale: [1, 1.08, 1], rotate: [-7, -3, -7] }
                            }
                            transition={{
                              duration: 2.4,
                              repeat: reduceMotion ? 0 : Infinity,
                              repeatDelay: 1.4,
                              ease: "easeInOut",
                              delay: index * 0.18,
                            }}
                          >
                            <CategoryIcon size={34} strokeWidth={2.2} />
                          </motion.span>
                        </div>
                        <div className="category-card__body">
                          <p>{quiz.category}</p>
                          <h3>{quiz.title}</h3>
                          <div className="category-card__meta">
                            <span>
                              <ListChecks size={14} aria-hidden="true" />
                              {quiz.questions}
                            </span>
                            <span>
                              <UserRound size={14} aria-hidden="true" />
                              {quiz.author}
                            </span>
                          </div>
                        </div>
                      </motion.a>
                    ) : null,
                  )}
                  {!loading && categoryQuizzes.length === 0 && (
                    <p className="category-discovery__status">
                      No public practice quizzes are available in this category yet.
                    </p>
                  )}
                </motion.div>
              </div>
            </section>
          );
        })}
      </div>
    </section>
  );
}
