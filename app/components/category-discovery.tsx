"use client";

import { useRef, useState } from "react";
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
} from "lucide-react";

const categories = [
  { name: "Start", icon: Home, color: "pink" },
  { name: "Art & Literature", icon: Palette, color: "peach" },
  { name: "Entertainment", icon: Star, color: "gold" },
  { name: "Geography", icon: Globe2, color: "mint" },
  { name: "History", icon: Landmark, color: "blue" },
  { name: "Languages", icon: MessageCircle, color: "cream" },
  { name: "Science & Nature", icon: Leaf, color: "lime" },
  { name: "Sports", icon: Trophy, color: "orange" },
  { name: "Trivia", icon: Brain, color: "lavender" },
  { name: "Technology", icon: Cpu, color: "blue" },
] as const;

interface FeaturedQuiz {
  category: string;
  title: string;
  questions: string;
  rating?: number;
  author?: string;
}

const featuredQuizzes: readonly FeaturedQuiz[] = [
  {
    category: "Geography",
    title: "Around the World",
    questions: "20 questions",
  },
  {
    category: "Science & Nature",
    title: "Space Explorers",
    questions: "15 questions",
  },
  {
    category: "Entertainment",
    title: "Movie Night",
    questions: "25 questions",
  },
  {
    category: "History",
    title: "Through the Ages",
    questions: "18 questions",
  },
] as const;

const quizzesByCategory: Record<string, readonly FeaturedQuiz[]> = {
  Start: featuredQuizzes,
  "Art & Literature": [
    { category: "Art & Literature", title: "Classic Masterpieces", questions: "18 questions" },
    { category: "Art & Literature", title: "Famous Authors", questions: "20 questions" },
    { category: "Art & Literature", title: "Poetry & Prose", questions: "15 questions" },
    { category: "Art & Literature", title: "Story Worlds", questions: "22 questions" },
  ],
  Entertainment: [
    { category: "Entertainment", title: "Movie Night", questions: "25 questions" },
    { category: "Entertainment", title: "Music Legends", questions: "20 questions" },
    { category: "Entertainment", title: "TV Favorites", questions: "18 questions" },
    { category: "Entertainment", title: "Pop Culture", questions: "24 questions" },
  ],
  Geography: [
    { category: "Geography", title: "Around the World", questions: "20 questions" },
    { category: "Geography", title: "Capital Cities", questions: "18 questions" },
    { category: "Geography", title: "Famous Landmarks", questions: "16 questions" },
    { category: "Geography", title: "World Rivers", questions: "14 questions" },
  ],
  History: [
    { category: "History", title: "Through the Ages", questions: "18 questions" },
    { category: "History", title: "Ancient Wonders", questions: "20 questions" },
    { category: "History", title: "World Leaders", questions: "16 questions" },
    { category: "History", title: "History of Inventions", questions: "22 questions" },
  ],
  Languages: [
    { category: "Languages", title: "Word Masters", questions: "20 questions" },
    { category: "Languages", title: "Lost in Translation", questions: "16 questions" },
    { category: "Languages", title: "Grammar Challenge", questions: "18 questions" },
    { category: "Languages", title: "Name That Saying", questions: "15 questions" },
  ],
  "Science & Nature": [
    { category: "Science & Nature", title: "Space Explorers", questions: "15 questions" },
    { category: "Science & Nature", title: "Wild Planet", questions: "20 questions" },
    { category: "Science & Nature", title: "Human Body", questions: "18 questions" },
    { category: "Science & Nature", title: "Ocean Deep", questions: "16 questions" },
  ],
  Sports: [
    { category: "Sports", title: "Champions", questions: "20 questions" },
    { category: "Sports", title: "Football Fever", questions: "18 questions" },
    { category: "Sports", title: "Olympic Legends", questions: "22 questions" },
    { category: "Sports", title: "Courtside", questions: "16 questions" },
  ],
  Trivia: [
    { category: "Trivia", title: "General Knowledge", questions: "25 questions" },
    { category: "Trivia", title: "Quickfire Mix", questions: "15 questions" },
    { category: "Trivia", title: "Guess the Answer", questions: "20 questions" },
    { category: "Trivia", title: "Family Favorites", questions: "18 questions" },
  ],
  Technology: [
    { category: "Technology", title: "Tech Giants", questions: "20 questions" },
    { category: "Technology", title: "The Internet", questions: "18 questions" },
    { category: "Technology", title: "Artificial Intelligence", questions: "22 questions" },
    { category: "Technology", title: "Mobile Apps", questions: "16 questions" },
  ],
};

const categoryAuthors: Record<string, readonly string[]> = {
  Start: ["mora_queen", "rauchy", "brittanyk", "Lord_Buba"],
  "Art & Literature": ["literary_lyn", "page_turner", "inkwell", "classicmind"],
  Entertainment: ["cinema_club", "chart_talker", "screen_crew", "popcorner"],
  Geography: ["atlas_ace", "globe_trotter", "map_master", "worldwise"],
  History: ["timekeeper", "ancient_eye", "archive_king", "historyhub"],
  Languages: ["wordsmith", "babel_guide", "grammar_guru", "phrasefinder"],
  "Science & Nature": ["wild_science", "cosmos_lab", "nature_nerd", "oceanwatch"],
  Sports: ["final_whistle", "stadium_star", "medal_chaser", "courtside"],
  Trivia: ["quizmaster", "quickthink", "brain_boost", "factfinder"],
  Technology: ["tech_tutor", "digital_daily", "futurepilot", "codecoach"],
};

const categorySubjects: Record<string, readonly string[]> = {
  Start: ["Popular Mix", "Daily Challenge", "Quickfire Quiz", "World Facts", "Logo Legends", "Music Memory", "Movie Stars", "Science Picks", "Sport Winners", "Random Round"],
  "Art & Literature": ["Classic Masterpieces", "Famous Authors", "Poetry & Prose", "Story Worlds", "Modern Novels", "Art Movements", "Great Artists", "Book Characters", "Literary Places", "Writing Icons"],
  Entertainment: ["Movie Night", "Music Legends", "TV Favorites", "Pop Culture", "Famous Actors", "Hit Songs", "Reality TV", "Award Shows", "Animation", "Music Videos"],
  Geography: ["Around the World", "Capital Cities", "Famous Landmarks", "World Rivers", "Country Flags", "Mountain Peaks", "World Oceans", "Island Nations", "Natural Wonders", "Map Challenge"],
  History: ["Through the Ages", "Ancient Wonders", "World Leaders", "History of Inventions", "Medieval Times", "Revolutions", "Historic Battles", "First Explorers", "World Museums", "Modern History"],
  Languages: ["Word Masters", "Lost in Translation", "Grammar Challenge", "Name That Saying", "English Words", "Common Phrases", "Famous Quotes", "Language Families", "Alphabet Games", "Dictionary Duel"],
  "Science & Nature": ["Space Explorers", "Wild Planet", "Human Body", "Ocean Deep", "Amazing Animals", "Weather Lab", "Plant Life", "The Solar System", "Dinosaurs", "Earth Science"],
  Sports: ["Champions", "Football Fever", "Olympic Legends", "Courtside", "World Records", "Basketball Stars", "Race Winners", "Extreme Sports", "Team Rivalries", "Sport History"],
  Trivia: ["General Knowledge", "Quickfire Mix", "Guess the Answer", "Family Favorites", "Everyday Facts", "True or False", "Odd One Out", "Number Challenge", "Mystery Mix", "Ultimate Trivia"],
  Technology: ["Tech Giants", "The Internet", "Artificial Intelligence", "Mobile Apps", "Coding Basics", "Gaming Tech", "Social Media", "Future Gadgets", "Cyber Security", "Digital Innovation"],
};

function getCategoryQuizzes(category: string): readonly FeaturedQuiz[] {
  const subjects = categorySubjects[category] ?? [`${category} Challenge`];
  const existing = quizzesByCategory[category] ?? [];
  const existingByTitle = new Map(existing.map((quiz) => [quiz.title, quiz]));

  return subjects.map((title, index) => existingByTitle.get(title) ?? {
    category,
    title,
    questions: `${14 + ((index * 3) % 13)} questions`,
  });
}

export function CategoryDiscovery() {
  const railRef = useRef<HTMLDivElement>(null);
  const [activeCategory, setActiveCategory] = useState("Start");
  const reduceMotion = useReducedMotion();

  const scrollRail = (direction: "left" | "right") => {
    railRef.current?.scrollBy({
      left: direction === "left" ? -260 : 260,
      behavior: "smooth",
    });
  };

  const selectCategory = (categoryName: string) => {
    setActiveCategory(categoryName);
    document
      .getElementById(`category-${categoryName.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`)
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
            const isActive = activeCategory === category.name;

            return (
              <button
                className={`category-item${isActive ? " category-item--active" : ""}`}
                type="button"
                key={category.name}
                onClick={() => selectCategory(category.name)}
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
 

      <div id="category-quiz-shelves" className="category-sections">
        {categories.map((category) => {
          const CategoryIcon = category.icon;
          const categoryQuizzes = getCategoryQuizzes(category.name);

          return (
            <section
              className="category-featured"
              id={`category-${category.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`}
              key={category.name}
              aria-labelledby={`category-heading-${category.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`}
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
                    <h2 id={`category-heading-${category.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`}>
                      {category.name}
                    </h2>
                  </div>
                </div>
                <button type="button" className="category-featured__all">
                  View all
                  <ChevronRight size={16} aria-hidden="true" />
                </button>
              </div>

              <div className="category-featured__grid-wrap">
                <motion.div
                  className="category-featured__grid"
                  key={category.name}
                  initial={reduceMotion ? false : { opacity: 0, x: 18 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.32, ease: "easeOut" }}
                >
                  {categoryQuizzes.map((quiz, index) => (
                    <motion.article
                      className={`category-card category-card--${index % 4}`}
                      key={quiz.title}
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
                          <span className="category-card__rating">
                            <Star size={14} fill="currentColor" aria-hidden="true" />
                            {(quiz.rating ?? (4.3 + (index % 3) * 0.1)).toFixed(1)}
                          </span>
                          <span>
                            <ListChecks size={14} aria-hidden="true" />
                            {quiz.questions}
                          </span>
                          <span>
                            <UserRound size={14} aria-hidden="true" />
                            {quiz.author ??
                              categoryAuthors[quiz.category]?.[index % 4] ??
                              "Greenlight"}
                          </span>
                        </div>
                      </div>
                    </motion.article>
                  ))}
                </motion.div>
              </div>
            </section>
          );
        })}
      </div>
    </section>
  );
}
