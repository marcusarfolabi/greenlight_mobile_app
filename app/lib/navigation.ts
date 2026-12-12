export interface NavLinkItem {
  name: string;
  href: string;
}

export interface NavGroup {
  name: string;
  trigger: string;
  children: NavLinkItem[];
}

export const NAV_LINKS: NavGroup[] = [
  {
    name: "Work",
    trigger: "Work",
    children: [
      { name: "Presentations", href: "work/presentations" },
      { name: "Team Training", href: "work/training" },
      { name: "Employee Onboarding", href: "work/onboarding" },
      { name: "Icebreakers", href: "work/icebreakers" },
    ],
  },
  {
    name: "School",
    trigger: "School",
    children: [
      { name: "Teacher Tools", href: "school/teachers" },
      { name: "Classroom Games", href: "school/games" },
      { name: "Formative Assessment", href: "school/assessment" },
      { name: "Lesson Plans", href: "school/lessons" },
    ],
  },
  {
    name: "Home",
    trigger: "Home",
    children: [
      { name: "Family Game Night", href: "home/family" },
      { name: "Trivia with Friends", href: "home/friends" },
      { name: "Birthday Quizzes", href: "home/birthdays" },
      { name: "Celebrations", href: "home/celebrations" },
    ],
  },
  {
    name: "Study",
    trigger: "Study",
    children: [
      { name: "Flashcards", href: "study/flashcards" },
      { name: "Study Groups", href: "study/groups" },
      { name: "Self-Paced Practice", href: "study/practice" },
      { name: "Test Prep", href: "study/prep" },
    ],
  },
];
