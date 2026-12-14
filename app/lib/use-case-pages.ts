import type { Metadata } from "next";

export type UseCaseGroup = "work" | "school" | "home" | "study";

export type UseCaseContent = {
  title: string;
  seoTitle: string;
  description: string;
  intro: string;
  sections: { title: string; text: string }[];
  steps: string[];
  faqs: { question: string; answer: string }[];
  primaryAction: { label: string; href: string };
  secondaryAction?: { label: string; href: string };
  notice?: string;
};

const groupNotices: Partial<Record<UseCaseGroup, string>> = {
  school:
    "For educators and school administrators: GreenLight does not permit users under 13 to participate. Before using the service with students or entering student personal information, contact GreenLight and your institution to confirm suitability, written terms, and safeguards.",
  home:
    "GreenLight does not permit users under 13 to participate. Every player must be at least 13; adult supervision does not make under-13 participation permitted.",
};

const pages: Record<UseCaseGroup, Record<string, UseCaseContent>> = {
  work: {
    presentations: {
      title: "Make presentations interactive with live quiz breaks",
      seoTitle: "Interactive Presentation Quiz Breaks",
      description:
        "Add live quiz rounds to presentations with host-led questions, room codes, and instant results from Greenlight Quiz.",
      intro:
        "Turn a presentation into a two-way session by pausing for a short GreenLight quiz. Hosts create an arena, share its access code, and invite colleagues to answer live from their own devices.",
      sections: [
        {
          title: "Check understanding as you go",
          text: "Use a question between topics to invite participation and see how the room responds before moving on.",
        },
        {
          title: "Keep participation simple",
          text: "Participants join the host's live arena with its access code, so a quiz break can work alongside an in-person or remote presentation.",
        },
        {
          title: "Review the round together",
          text: "Use the answer reveal and scoreboard to discuss a question, reinforce a key point, or transition to the next part of the session.",
        },
      ],
      steps: [
        "Create an arena with questions related to your presentation.",
        "Start the live game and share its access code with attendees.",
        "Review answers and results with the group.",
      ],
      faqs: [
        {
          question: "Does GreenLight control presentation slides?",
          answer:
            "GreenLight provides live quiz arenas; it is not a slide editor or presentation-control tool.",
        },
      ],
      primaryAction: { label: "Create an account", href: "/signup" },
      secondaryAction: { label: "Join a quiz", href: "/play" },
    },
    training: {
      title: "Run engaging team training with live quiz rounds",
      seoTitle: "Team Training Quizzes for Work",
      description:
        "Use host-created Greenlight quiz arenas to add live knowledge checks and team participation to workplace training.",
      intro:
        "Use GreenLight to turn a training topic into a live, host-led quiz. Colleagues join with an access code, answer questions in real time, and review results together.",
      sections: [
        {
          title: "Practice the material you teach",
          text: "Write questions around the procedures, product knowledge, or concepts covered in your own training session.",
        },
        {
          title: "Bring a room into the activity",
          text: "Run a multiplayer arena for in-person or distributed teams and give participants a shared activity during training.",
        },
        {
          title: "Use results as a discussion prompt",
          text: "Review answers and scores after a round to revisit questions that need clarification. GreenLight is not a certification or compliance-record system.",
        },
      ],
      steps: [
        "Prepare a quiz arena for the training topic.",
        "Invite the team to join using the room access code.",
        "Discuss the answers and reinforce the material.",
      ],
      faqs: [
        {
          question: "Does GreenLight include ready-made compliance courses?",
          answer:
            "GreenLight provides quiz tools. You create the questions and remain responsible for the training content.",
        },
      ],
      primaryAction: { label: "Create an account", href: "/signup" },
      secondaryAction: { label: "Join a quiz", href: "/play" },
    },
    onboarding: {
      title: "Make employee onboarding more interactive",
      seoTitle: "Employee Onboarding Quizzes",
      description:
        "Reinforce onboarding topics with host-created live quizzes that new teammates can join by access code.",
      intro:
        "Add a short quiz to an onboarding session to help new colleagues revisit team knowledge, processes, and shared information. GreenLight gives hosts a live arena for questions and group participation.",
      sections: [
        {
          title: "Make onboarding content your own",
          text: "Create questions from the material your organization wants new teammates to review. GreenLight does not supply company-specific onboarding courses.",
        },
        {
          title: "Include remote and in-room teammates",
          text: "Share an arena access code so participants can join the same host-led quiz from their devices.",
        },
        {
          title: "Close with a shared review",
          text: "Reveal answers and review the scoreboard together, then follow up on topics that need more explanation.",
        },
      ],
      steps: [
        "Choose onboarding topics for a short quiz.",
        "Host a GreenLight arena during the session.",
        "Invite new teammates to join and review the answers.",
      ],
      faqs: [
        {
          question: "Can GreenLight manage employee onboarding records?",
          answer:
            "GreenLight supports quiz gameplay and results; it is not an HR information system or onboarding-record platform.",
        },
      ],
      primaryAction: { label: "Create an account", href: "/signup" },
      secondaryAction: { label: "Join a quiz", href: "/play" },
    },
    icebreakers: {
      title: "Start team meetings with a quiz icebreaker",
      seoTitle: "Team Icebreaker Quiz Games",
      description:
        "Bring colleagues into a quick, host-led quiz icebreaker with Greenlight's live multiplayer arenas.",
      intro:
        "Give a team meeting a shared starting point with a quick quiz. Hosts can prepare questions, open a live arena, and invite colleagues to join using an access code.",
      sections: [
        {
          title: "Choose a tone that fits the room",
          text: "Write light trivia or team-friendly prompts that suit your meeting and the people attending.",
        },
        {
          title: "Get everyone involved",
          text: "Colleagues join the same live arena from their devices, making it easy to include both in-room and remote participants.",
        },
        {
          title: "Move naturally into the agenda",
          text: "Use the answer reveal and scoreboard to wrap up the round, then transition into the rest of the meeting.",
        },
      ],
      steps: [
        "Prepare a few meeting-friendly questions.",
        "Open a live room and share its access code.",
        "Play a short round and start the meeting together.",
      ],
      faqs: [
        {
          question: "Do participants need to install an app?",
          answer:
            "GreenLight's lobbies are browser-based; participants use the shared access code to join.",
        },
      ],
      primaryAction: { label: "Create an account", href: "/signup" },
      secondaryAction: { label: "Join a quiz", href: "/play" },
    },
  },
  school: {
    teachers: {
      title: "Quiz tools for teacher-led lesson review",
      seoTitle: "Teacher Quiz Tools for Lesson Review",
      description:
        "Explore host-created Greenlight quizzes for teacher-led review, with clear student-use and privacy limitations.",
      intro:
        "Educators can create quiz arenas around their own lesson material and host a live review. GreenLight provides the quiz activity; educators remain responsible for lesson content and decisions about classroom use.",
      sections: [
        {
          title: "Build around your lesson",
          text: "Create questions from the topic you are teaching instead of relying on a built-in curriculum or lesson library.",
        },
        {
          title: "Host a shared quiz activity",
          text: "Open a live arena and share its access code with participants. GreenLight is not a learning management system or gradebook.",
        },
        {
          title: "Review answers together",
          text: "Use answer reveals and game results to guide discussion. Treat these as informal quiz results, not validated assessment data.",
        },
      ],
      steps: [
        "Prepare questions from your own lesson material.",
        "Host an arena and share its access code.",
        "Discuss answers and decide what to revisit.",
      ],
      faqs: [
        {
          question: "Can students under 13 join with teacher supervision?",
          answer:
            "No. GreenLight's terms do not permit users under 13 to participate, including under adult or school supervision.",
        },
      ],
      primaryAction: {
        label: "Ask about school use",
        href: "mailto:sales@greenlightquiz.com",
      },
    },
    games: {
      title: "Host live classroom quiz games",
      seoTitle: "Live Classroom Quiz Games",
      description:
        "Create a host-led quiz arena for group review and participation, with school-use limitations clearly stated.",
      intro:
        "GreenLight's multiplayer quiz arenas give educators a way to host a shared question-and-answer activity. Create the questions, start a room, and let eligible participants join with its access code.",
      sections: [
        {
          title: "Turn review questions into a game",
          text: "Use questions you have prepared to revisit vocabulary, concepts, or lesson topics in a live format.",
        },
        {
          title: "Bring participants into one room",
          text: "Share the arena code so eligible participants can join from a browser and answer during the host-led round.",
        },
        {
          title: "Keep the learning conversation central",
          text: "Reveal answers and discuss them as a group. The game is an activity, not a substitute for teaching or a school assessment system.",
        },
      ],
      steps: [
        "Create questions suitable for your review activity.",
        "Start a live arena and provide the access code.",
        "Review the answers and discuss the topic.",
      ],
      faqs: [
        {
          question: "Does GreenLight provide school accounts or student safeguards?",
          answer:
            "Contact GreenLight before any student use or student-data submission to confirm available terms and safeguards for your institution.",
        },
      ],
      primaryAction: {
        label: "Ask about school use",
        href: "mailto:sales@greenlightquiz.com",
      },
    },
    assessment: {
      title: "Use live quizzes for an informal formative check",
      seoTitle: "Formative Quiz Activities for Educators",
      description:
        "Use host-created live quizzes to review responses and guide classroom discussion, without treating results as validated assessment data.",
      intro:
        "A short GreenLight quiz can give an educator a live view of answers to prepared questions. Use the activity to start a discussion or decide what to review next—not as a validated test, gradebook, or student analytics system.",
      sections: [
        {
          title: "Ask focused review questions",
          text: "Write questions that help surface understanding of a specific idea in the lesson.",
        },
        {
          title: "Review the room's responses",
          text: "Use game answers and results as an immediate discussion prompt. Do not treat them as a formal measure of student achievement.",
        },
        {
          title: "Decide what to revisit",
          text: "Follow up with explanation, another example, or a separate assessment appropriate to your instructional goals.",
        },
      ],
      steps: [
        "Choose one concept to check informally.",
        "Host a quiz round with questions about that concept.",
        "Discuss responses and plan your next teaching step.",
      ],
      faqs: [
        {
          question: "Does GreenLight provide validated assessment analytics?",
          answer:
            "No. GreenLight quiz results are gameplay results and should not be represented as validated assessment or student analytics.",
        },
      ],
      primaryAction: {
        label: "Ask about school use",
        href: "mailto:sales@greenlightquiz.com",
      },
    },
    lessons: {
      title: "Add quiz-based review to a lesson plan",
      seoTitle: "Lesson Review Quiz Activities",
      description:
        "Plan a teacher-led Greenlight quiz around your own lesson objectives and use the answers to guide group review.",
      intro:
        "Use GreenLight as one activity within a lesson: prepare questions from your own objectives, host a live quiz, and leave time to talk through the answers. GreenLight does not provide a built-in lesson-plan library.",
      sections: [
        {
          title: "Choose a learning objective",
          text: "Pick a concept or vocabulary set your learners should revisit, then draft questions that fit your lesson.",
        },
        {
          title: "Make room for participation",
          text: "Host a quiz arena and share the access code with eligible participants for a live review activity.",
        },
        {
          title: "Plan the follow-up",
          text: "Use the answer reveal to identify what to explain again, then continue with your planned instruction.",
        },
      ],
      steps: [
        "Select the topic and write review questions.",
        "Schedule a short hosted quiz in the lesson.",
        "Discuss answers and connect them to the next activity.",
      ],
      faqs: [
        {
          question: "Can I download ready-made lesson plans?",
          answer:
            "GreenLight provides quiz gameplay; lesson plans and question content are created by the educator.",
        },
      ],
      primaryAction: {
        label: "Ask about school use",
        href: "mailto:sales@greenlightquiz.com",
      },
    },
  },
  home: {
    family: {
      title: "Bring a quiz game to family game night",
      seoTitle: "Family Quiz Games for Game Night",
      description:
        "Host a browser-based quiz game for family and friends with custom questions and a shared room code.",
      intro:
        "Make a get-together interactive with a GreenLight quiz arena. A host prepares questions, starts a live game, and shares the access code so eligible family members can join from their devices.",
      sections: [
        {
          title: "Write questions your group will enjoy",
          text: "Create rounds around shared interests, general trivia, or friendly family memories.",
        },
        {
          title: "Play together in real time",
          text: "Participants join the host's arena with an access code and answer during the same live quiz.",
        },
        {
          title: "Keep the evening moving",
          text: "Use answer reveals and the scoreboard to celebrate the round and choose what to play next.",
        },
      ],
      steps: [
        "Create a quiz arena for your gathering.",
        "Share the room access code with participants.",
        "Play a round and review the answers together.",
      ],
      faqs: [
        {
          question: "Can children under 13 play with an adult?",
          answer:
            "No. GreenLight does not permit users under 13 to participate, including with adult supervision.",
        },
      ],
      primaryAction: { label: "Create an account", href: "/signup" },
      secondaryAction: { label: "Join a quiz", href: "/play" },
    },
    friends: {
      title: "Play live trivia with friends from anywhere",
      seoTitle: "Play Live Trivia with Friends",
      description:
        "Create a live Greenlight trivia room, invite friends with an access code, and play a shared quiz in real time.",
      intro:
        "Bring friends into the same quiz even when they are not in the same room. The host starts a GreenLight arena, shares its access code, and everyone joins from a browser.",
      sections: [
        {
          title: "Pick questions for your group",
          text: "Create a quiz around a shared interest or choose from public quizzes available in the practice catalog.",
        },
        {
          title: "Invite friends with a room code",
          text: "Share the access code so participants can join the same live arena on their own devices.",
        },
        {
          title: "Compare answers as you play",
          text: "Follow the live round, see answer reveals, and use the scoreboard to keep the friendly competition going.",
        },
      ],
      steps: [
        "Choose or create a quiz arena.",
        "Start the live game and share its access code.",
        "Play together and compare results.",
      ],
      faqs: [
        {
          question: "Do friends need to be in the same place?",
          answer:
            "No. Participants can join the same live arena from separate devices using the room access code.",
        },
      ],
      primaryAction: { label: "Create an account", href: "/signup" },
      secondaryAction: { label: "Join a quiz", href: "/play" },
    },
    birthdays: {
      title: "Create a birthday quiz for your celebration",
      seoTitle: "Birthday Quiz Games for Parties",
      description:
        "Make a birthday gathering interactive with a host-created Greenlight quiz and live room-code participation.",
      intro:
        "Add a quiz round to a birthday party with questions about favorite topics, shared stories, or birthday trivia. The host runs the arena while eligible guests join with an access code.",
      sections: [
        {
          title: "Personalize the questions",
          text: "Build a round around the guest of honor, a favorite theme, or light general trivia.",
        },
        {
          title: "Let guests play from their devices",
          text: "Share the live arena code so guests can join without passing around one screen.",
        },
        {
          title: "Celebrate the results",
          text: "Reveal answers and finish with the scoreboard as one activity in your party.",
        },
      ],
      steps: [
        "Write birthday-friendly quiz questions.",
        "Host an arena and share its access code.",
        "Play a round with eligible guests.",
      ],
      faqs: [
        {
          question: "Does GreenLight include birthday question templates?",
          answer:
            "GreenLight provides the quiz arena; hosts prepare the questions for their celebration.",
        },
      ],
      primaryAction: { label: "Create an account", href: "/signup" },
      secondaryAction: { label: "Join a quiz", href: "/play" },
    },
    celebrations: {
      title: "Add a live quiz to your next celebration",
      seoTitle: "Celebration Quiz Games",
      description:
        "Host a custom Greenlight quiz at a celebration and invite guests to join the same live room with an access code.",
      intro:
        "Give guests a shared activity at a reunion, holiday gathering, or milestone celebration. Prepare a quiz, open a GreenLight arena, and invite eligible participants to join from a browser.",
      sections: [
        {
          title: "Match the quiz to the occasion",
          text: "Create questions around the event, shared interests, or general trivia that suits your group.",
        },
        {
          title: "Bring guests into one game",
          text: "The host shares an access code and participants answer in the same live quiz arena.",
        },
        {
          title: "Use a round as a conversation starter",
          text: "Reveal answers and celebrate the scoreboard, then continue with the rest of the event.",
        },
      ],
      steps: [
        "Prepare questions for your celebration.",
        "Start the live arena and share the room code.",
        "Play together and review the answers.",
      ],
      faqs: [
        {
          question: "Can we use GreenLight for a private event?",
          answer:
            "A host can run an arena and share its access code with invited participants.",
        },
      ],
      primaryAction: { label: "Create an account", href: "/signup" },
      secondaryAction: { label: "Join a quiz", href: "/play" },
    },
  },
  study: {
    flashcards: {
      title: "Practice active recall with quiz questions",
      seoTitle: "Quiz-Based Flashcard-Style Practice",
      description:
        "Use Greenlight's self-paced quiz catalog for active-recall review. Greenlight currently offers quiz practice, not a separate flip-card tool.",
      intro:
        "Looking for a way to test what you remember? Browse public quizzes, answer questions on your own, and review the correct answer and explanation. GreenLight provides quiz-based recall practice rather than a dedicated flashcard deck or flip-card mode.",
      sections: [
        {
          title: "Retrieve an answer before you review it",
          text: "Answer a quiz question from memory, then use the feedback to check your understanding.",
        },
        {
          title: "Choose a topic to revisit",
          text: "Browse the public practice catalog by topic and select a quiz that matches what you want to review.",
        },
        {
          title: "Repeat practice at your pace",
          text: "Play solo with a timer mode that suits your session and revisit questions you missed.",
        },
      ],
      steps: [
        "Open the public quiz catalog and choose a topic.",
        "Start a solo quiz and answer each question.",
        "Review explanations and retry missed questions.",
      ],
      faqs: [
        {
          question: "Does GreenLight have a flip-card flashcard feature?",
          answer:
            "No. The current feature is quiz-based practice with questions and feedback, not a separate flashcard interface.",
        },
      ],
      primaryAction: { label: "Browse practice quizzes", href: "/practice" },
      secondaryAction: { label: "View practice progress", href: "/practice/progress" },
    },
    groups: {
      title: "Study together with live quiz groups",
      seoTitle: "Live Quiz Study Groups",
      description:
        "Bring a study group into a host-led Greenlight quiz arena to answer questions together and review results.",
      intro:
        "Use a live quiz as a shared study activity. One person hosts an arena, the group joins with its access code, and participants answer questions during the same round.",
      sections: [
        {
          title: "Prepare a focused group review",
          text: "Create questions around a topic your group wants to revisit or choose a public quiz from the practice catalog.",
        },
        {
          title: "Join from separate devices",
          text: "Share the arena's access code so the group can participate together, whether in one room or remote.",
        },
        {
          title: "Discuss answers, not just scores",
          text: "Use answer reveals to explain reasoning, compare understanding, and decide what the group should study next.",
        },
      ],
      steps: [
        "Choose a topic and prepare or select a quiz.",
        "Start a live arena and share its access code.",
        "Answer together and discuss the results.",
      ],
      faqs: [
        {
          question: "Does GreenLight include group chat or shared notes?",
          answer:
            "GreenLight provides live quiz gameplay; it is not a chat, video-conferencing, or shared-notes service.",
        },
      ],
      primaryAction: { label: "Browse practice quizzes", href: "/practice" },
      secondaryAction: { label: "Join a quiz", href: "/play" },
    },
    practice: {
      title: "Build a self-paced quiz practice routine",
      seoTitle: "Self-Paced Quiz Practice",
      description:
        "Browse public quizzes, play solo in timed or untimed modes, review missed questions, and track practice progress.",
      intro:
        "GreenLight's practice catalog lets you choose a public quiz and play solo. Pick a timer mode, review feedback after each question, retry missed questions, and see your history on the progress page.",
      sections: [
        {
          title: "Choose from public quiz topics",
          text: "Browse available arenas, filter by topic, and open a quiz that fits your practice session.",
        },
        {
          title: "Set a comfortable pace",
          text: "Solo play offers timed, relaxed, and untimed modes so you can practice with or without a countdown.",
        },
        {
          title: "Review and track your attempts",
          text: "See answers, explanations, scores, and skill-tag summaries. Progress stays on your device unless you choose to sync it to your account.",
        },
      ],
      steps: [
        "Select a public quiz from the practice catalog.",
        "Choose a timer mode and answer the questions.",
        "Review results, retry missed questions, or save progress.",
      ],
      faqs: [
        {
          question: "Can I save practice progress without an account?",
          answer:
            "Your quiz results stay on the device. A signed-in player can choose to sync unsent practice results to their account.",
        },
      ],
      primaryAction: { label: "Browse practice quizzes", href: "/practice" },
      secondaryAction: { label: "View practice progress", href: "/practice/progress" },
    },
    prep: {
      title: "Prepare with focused quiz-based review",
      seoTitle: "Quiz-Based Test Preparation Practice",
      description:
        "Use public Greenlight quizzes for question-based review and revisit missed answers at your own pace.",
      intro:
        "Add question-based recall to your study routine with solo quizzes, answer feedback, and explanations. GreenLight is a general quiz platform, not an official test-prep provider or a source of guaranteed exam questions.",
      sections: [
        {
          title: "Review one topic at a time",
          text: "Choose a public quiz by topic and focus a practice session on concepts you want to revisit.",
        },
        {
          title: "Check understanding as you go",
          text: "Answer each question, review the correct answer, and use any available explanation to guide further study.",
        },
        {
          title: "Return to missed questions",
          text: "Use the solo game's retry option to practice questions you missed before moving on to another quiz.",
        },
      ],
      steps: [
        "Choose a quiz related to your current study topic.",
        "Practice solo at a pace that works for you.",
        "Review feedback and revisit missed questions.",
      ],
      faqs: [
        {
          question: "Does GreenLight provide official exam questions?",
          answer:
            "No. GreenLight provides public quizzes and user-created content, not official or guaranteed exam materials.",
        },
      ],
      primaryAction: { label: "Browse practice quizzes", href: "/practice" },
      secondaryAction: { label: "View practice progress", href: "/practice/progress" },
    },
  },
};

export function getUseCaseContent(
  group: UseCaseGroup,
  slug: string,
): UseCaseContent | undefined {
  const content = pages[group][slug];
  if (!content) return undefined;
  const notice = groupNotices[group];
  return notice ? { ...content, notice } : content;
}

export function getUseCaseSlugs(group: UseCaseGroup): string[] {
  return Object.keys(pages[group]);
}

export function getUseCaseMetadata(
  group: UseCaseGroup,
  slug: string,
): Metadata {
  const content = getUseCaseContent(group, slug);
  if (!content) {
    return {
      title: "Page Not Found",
      robots: { index: false, follow: false },
    };
  }
  return {
    title: content.seoTitle,
    description: content.description,
    alternates: { canonical: `/${group}/${slug}` },
  };
}
