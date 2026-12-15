"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import axios from "axios";
import {
  ArrowLeft,
  ArrowRight,
  RotateCw,
  WifiOff,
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

type CachedCategory = Pick<DiscoveryCategory, "id" | "name" | "slug">;

interface CategoryDiscoveryCache {
  cachedAt: number;
  categories: CachedCategory[];
  quizzes: FeaturedQuiz[];
}

const DISCOVERY_CACHE_KEY = "greenlight-quiz:public-discovery:v1";
const DISCOVERY_CACHE_TTL_MS = 12 * 60 * 60 * 1000;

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

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isCachedCategory(value: unknown): value is CachedCategory {
  return (
    isRecord(value) &&
    (value.id === undefined || typeof value.id === "number") &&
    typeof value.name === "string" &&
    typeof value.slug === "string"
  );
}

function isFeaturedQuiz(value: unknown): value is FeaturedQuiz {
  return (
    isRecord(value) &&
    typeof value.id === "string" &&
    (value.accessCode === undefined || typeof value.accessCode === "number") &&
    typeof value.category === "string" &&
    typeof value.title === "string" &&
    typeof value.questions === "string" &&
    (value.author === undefined || typeof value.author === "string")
  );
}

function isCategoryDiscoveryCache(value: unknown): value is CategoryDiscoveryCache {
  return (
    isRecord(value) &&
    typeof value.cachedAt === "number" &&
    Number.isFinite(value.cachedAt) &&
    Array.isArray(value.categories) &&
    value.categories.every(isCachedCategory) &&
    Array.isArray(value.quizzes) &&
    value.quizzes.every(isFeaturedQuiz)
  );
}

function readDiscoveryCache() {
  try {
    const stored = window.localStorage.getItem(DISCOVERY_CACHE_KEY);
    if (!stored) return null;

    const parsed: unknown = JSON.parse(stored);
    if (!isCategoryDiscoveryCache(parsed)) {
      console.warn("Ignoring invalid cached public quiz discovery data");
      return null;
    }

    return parsed;
  } catch (error) {
    console.warn("Could not read cached public quiz discovery data", error);
    return null;
  }
}

function writeDiscoveryCache(cache: CategoryDiscoveryCache) {
  try {
    window.localStorage.setItem(DISCOVERY_CACHE_KEY, JSON.stringify(cache));
  } catch (error) {
    console.warn("Could not cache public quiz discovery data", error);
  }
}

function toDiscoveryCategory(category: CachedCategory): DiscoveryCategory {
  const visual = categoryVisuals[category.name.toLowerCase()];
  return {
    ...category,
    icon: visual?.icon ?? Brain,
    color: visual?.color ?? "lavender",
  };
}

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

function getDiscoveryErrorMessage(error: unknown) {
  if (axios.isAxiosError(error)) {
    if (error.code === "ECONNABORTED" || error.code === "ETIMEDOUT") {
      return "The quiz catalog took too long to respond. Check your connection and try again.";
    }
    if (!error.response) {
      return "We couldn't connect to the quiz catalog. Check your connection and try again.";
    }
    return `The quiz catalog couldn't be loaded (HTTP ${error.response.status}). Please try again.`;
  }
  return "The quiz catalog couldn't be loaded. Please try again.";
}

function CategoryRailSkeleton() {
  return (
    <div className="category-discovery__skeleton-tabs" aria-hidden="true">
      {Array.from({ length: 5 }, (_, index) => (
        <div className="category-discovery__skeleton-tab" key={index}>
          <span className="category-discovery__skeleton-block category-discovery__skeleton-tab-icon" />
          <span className="category-discovery__skeleton-block category-discovery__skeleton-tab-label" />
        </div>
      ))}
    </div>
  );
}

function CategoryDiscoverySkeleton() {
  return (
    <div
      className="category-discovery__loading"
      role="status"
      aria-live="polite"
      aria-busy="true"
    >
      <span className="sr-only">Loading public practice quizzes...</span>
      <section className="category-featured" aria-hidden="true">
        <div className="category-featured__heading">
          <div className="category-featured__title">
            <span className="category-discovery__skeleton-block category-discovery__skeleton-heading-icon" />
            <div className="category-discovery__skeleton-heading">
              <span className="category-discovery__skeleton-block category-discovery__skeleton-eyebrow" />
              <span className="category-discovery__skeleton-block category-discovery__skeleton-title" />
            </div>
          </div>
        </div>
        <div className="category-featured__grid-wrap">
          <div className="category-featured__grid">
            {Array.from({ length: 4 }, (_, index) => (
              <div className="category-card category-discovery__skeleton-card" key={index}>
                <div className="category-discovery__skeleton-block category-discovery__skeleton-cover">
                  <span className="category-discovery__skeleton-block category-discovery__skeleton-cover-icon" />
                </div>
                <div className="category-card__body">
                  <span className="category-discovery__skeleton-block category-discovery__skeleton-eyebrow" />
                  <span className="category-discovery__skeleton-block category-discovery__skeleton-card-title" />
                  <span className="category-discovery__skeleton-block category-discovery__skeleton-card-title category-discovery__skeleton-card-title--short" />
                  <div className="category-discovery__skeleton-meta">
                    <span className="category-discovery__skeleton-block" />
                    <span className="category-discovery__skeleton-block" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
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
  const [retryCount, setRetryCount] = useState(0);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    let active = true;

    const loadDiscovery = async () => {
      if (!active) return;

      if (retryCount === 0) {
        const cached = readDiscoveryCache();
        const cacheAge = cached ? Date.now() - cached.cachedAt : -1;

        if (cached && cacheAge >= 0 && cacheAge < DISCOVERY_CACHE_TTL_MS) {
          setCategories([startCategory, ...cached.categories.map(toDiscoveryCategory)]);
          setQuizzes(cached.quizzes);
          setLoading(false);
          return;
        }
      }

      try {
        const [publicCategories, publicArenas] = await Promise.all([
          hostApi.listPublicArenaCategories(),
          listAllPublicArenas(),
        ]);
        if (!active) return;
        const categoriesWithoutIcons = publicCategories.map(
          ({ id, name, slug }) => ({ id, name, slug }),
        );
        const categoryItems = categoriesWithoutIcons.map(toDiscoveryCategory);
        const featuredQuizzes = publicArenas.map(toFeaturedQuiz);
        setCategories([startCategory, ...categoryItems]);
        setQuizzes(featuredQuizzes);
        writeDiscoveryCache({
          cachedAt: Date.now(),
          categories: categoriesWithoutIcons,
          quizzes: featuredQuizzes,
        });
      } catch (error: unknown) {
        console.error("Failed to load public quiz discovery content", error);
        if (active) setLoadError(getDiscoveryErrorMessage(error));
      } finally {
        if (active) setLoading(false);
      }
    };

    void Promise.resolve().then(loadDiscovery);

    return () => {
      active = false;
    };
  }, [retryCount]);

  const retryLoading = () => {
    setLoadError("");
    setLoading(true);
    setRetryCount((current) => current + 1);
  };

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
      aria-busy={loading}
    >
      {!loadError && (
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
            {loading ? (
              <CategoryRailSkeleton />
            ) : (
              categories.map((category) => {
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
              })
            )}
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
      )}

      {loading ? (
        <CategoryDiscoverySkeleton />
      ) : loadError ? (
        <div className="category-discovery__error" role="alert">
          <span className="category-discovery__error-icon" aria-hidden="true">
            <WifiOff size={28} />
          </span>
          <h2>Quiz discovery is unavailable</h2>
          <p>{loadError}</p>
          <button
            className="player-primary-button"
            type="button"
            onClick={retryLoading}
          >
            <RotateCw size={18} aria-hidden="true" />
            Retry loading quizzes
          </button>
        </div>
      ) : (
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
      )}
    </section>
  );
}
