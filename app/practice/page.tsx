"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CalendarDays,
  RotateCw,
} from "lucide-react";
import { hostApi, type ArenaCategory } from "@/app/lib/host-api";
import { playerApi, type PlayerArena } from "@/app/lib/player-api";

const PAGE_SIZE = 10;
const ALL_CATEGORY_SLUG = "start";

type PlayableArena = PlayerArena & { access_code: number };

function PracticeCatalogSkeleton() {
  return (
    <div
      className="practice-catalog__loading"
      role="status"
      aria-live="polite"
      aria-busy="true"
    >
      <span className="sr-only">Loading practice quizzes...</span>
      <div className="practice-catalog__grid" aria-hidden="true">
        {Array.from({ length: 6 }, (_, index) => (
          <div
            className="category-card category-discovery__skeleton-card"
            key={index}
          >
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
  );
}

function PracticeCatalogContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const categorySlug = searchParams.get("category") || ALL_CATEGORY_SLUG;
  const [categories, setCategories] = useState<ArenaCategory[]>([]);
  const [quizzes, setQuizzes] = useState<PlayableArena[]>([]);
  const [page, setPage] = useState(0);
  const [hasNextPage, setHasNextPage] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);

  const selectedCategory = categories.find(
    (category) => category.slug === categorySlug,
  );
  const categoryIsMissing =
    categorySlug !== ALL_CATEGORY_SLUG && categories.length > 0 && !selectedCategory;

  useEffect(() => {
    let active = true;
    const controller = new AbortController();

    const loadPage = async () => {
      setLoading(true);
      setError("");
      setQuizzes([]);
      setHasNextPage(false);

      try {
        const availableCategories = await hostApi.listPublicArenaCategories();
        if (!active) return;
        setCategories(availableCategories);

        const selected = availableCategories.find(
          (category) => category.slug === categorySlug,
        );
        if (categorySlug !== ALL_CATEGORY_SLUG && !selected) {
          setError("This topic isn't available now. Choose another topic.");
          return;
        }

        const arenas = await playerApi.listArenas(
          page * PAGE_SIZE,
          PAGE_SIZE + 1,
          selected?.id,
          controller.signal,
        );
        if (!active) return;

        setQuizzes(
          arenas
            .slice(0, PAGE_SIZE)
            .filter(
              (arena): arena is PlayableArena =>
                typeof arena.access_code === "number",
            ),
        );
        setHasNextPage(arenas.length > PAGE_SIZE);
      } catch {
        if (!active || controller.signal.aborted) return;
        setError("We couldn't load the quizzes. Check your connection and try again.");
      } finally {
        if (active) setLoading(false);
      }
    };

    void loadPage();
    return () => {
      active = false;
      controller.abort();
    };
  }, [categorySlug, page, retry]);

  const selectCategory = (slug: string) => {
    setPage(0);
    router.push(
      slug === ALL_CATEGORY_SLUG
        ? "/practice"
        : `/practice?category=${encodeURIComponent(slug)}`,
    );
  };

  const movePage = (nextPage: number) => {
    setPage(nextPage);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const heading =
    categorySlug === ALL_CATEGORY_SLUG
      ? "All practice quizzes"
      : selectedCategory?.name || "Practice quizzes";

  return (
    <main id="practice-catalog" className="player-page practice-catalog">
      <header className="player-page__header practice-catalog__header">
        <div>
          <span className="player-eyebrow">Practice</span>
          <h1>{heading}</h1>
          <p>Choose a topic, then tap a quiz to play.</p>
        </div>
        <Link className="practice-catalog__back" href="/#quiz-categories">
          <ArrowLeft aria-hidden="true" />
          Back
        </Link>
      </header>

      <Link className="daily-challenge-promo" href="/daily-challenge">
        <span className="daily-challenge-promo__icon" aria-hidden="true">
          <CalendarDays />
        </span>
        <span className="daily-challenge-promo__copy">
          <strong>Try the daily challenge</strong>
          <span>A new shared quiz, with an optional public leaderboard.</span>
        </span>
        <ArrowRight className="daily-challenge-promo__arrow" aria-hidden="true" />
      </Link>

      <nav className="practice-catalog__categories" aria-label="Topics">
        <button
          type="button"
          className={
            categorySlug === ALL_CATEGORY_SLUG
              ? "practice-catalog__category practice-catalog__category--active"
              : "practice-catalog__category"
          }
          aria-pressed={categorySlug === ALL_CATEGORY_SLUG}
          onClick={() => selectCategory(ALL_CATEGORY_SLUG)}
        >
          All topics
        </button>
        {categories.map((category) => (
          <button
            type="button"
            className={
              categorySlug === category.slug
                ? "practice-catalog__category practice-catalog__category--active"
                : "practice-catalog__category"
            }
            key={category.id}
            aria-pressed={categorySlug === category.slug}
            onClick={() => selectCategory(category.slug)}
          >
            {category.name}
          </button>
        ))}
      </nav>

      {loading ? (
        <PracticeCatalogSkeleton />
      ) : error ? (
        <div className="practice-catalog__message" role="alert">
          <p>{error}</p>
          <button
            className="player-primary-button"
            type="button"
            onClick={() => setRetry((current) => current + 1)}
          >
            <RotateCw aria-hidden="true" />
            Try again
          </button>
        </div>
      ) : categoryIsMissing ? null : quizzes.length === 0 ? (
        <div className="practice-catalog__message">
          <BookOpen aria-hidden="true" />
          <h2>No quizzes here yet</h2>
          <p>Choose another topic or come back later.</p>
        </div>
      ) : (
        <>
          <p className="practice-catalog__range" aria-live="polite">
            Quizzes {page * PAGE_SIZE + 1}–{page * PAGE_SIZE + quizzes.length}
          </p>
          <div className="practice-catalog__grid">
            {quizzes.map((quiz, index) => (
              <Link
                className={`category-card category-card--${index % 4}`}
                href={`/play/solo?access_code=${encodeURIComponent(quiz.access_code)}`}
                key={quiz.id}
                aria-label={`Play ${quiz.arena_name} solo`}
              >
                <div className="category-card__visual" aria-hidden="true">
                  <span>
                    <BookOpen size={34} strokeWidth={2.2} />
                  </span>
                </div>
                <div className="category-card__body">
                  <p>{quiz.category_name ?? quiz.category ?? "General"}</p>
                  <h3>{quiz.arena_name}</h3>
                  <div className="category-card__meta">
                    <span>
                      <BookOpen size={14} aria-hidden="true" />
                      {quiz.total_questions}{" "}
                      {quiz.total_questions === 1 ? "question" : "questions"}
                    </span>
                    <span>{quiz.creator_name ?? "Greenlight"}</span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
          <nav className="practice-catalog__pagination" aria-label="Quiz pages">
            <button
              className="player-primary-button player-primary-button--secondary"
              type="button"
              disabled={page === 0}
              onClick={() => movePage(page - 1)}
              aria-label="Show previous quizzes"
            >
              <ArrowLeft aria-hidden="true" />
              Previous
            </button>
            <span aria-live="polite">Page {page + 1}</span>
            <button
              className="player-primary-button"
              type="button"
              disabled={!hasNextPage}
              onClick={() => movePage(page + 1)}
              aria-label="Show more quizzes"
            >
              More quizzes
              <ArrowRight aria-hidden="true" />
            </button>
          </nav>
        </>
      )}
    </main>
  );
}

export default function PracticeCatalogPage() {
  return (
    <Suspense fallback={<main className="player-page practice-catalog" />}>
      <PracticeCatalogContent />
    </Suspense>
  );
}
