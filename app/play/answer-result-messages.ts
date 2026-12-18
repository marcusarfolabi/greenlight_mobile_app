const correctMessages = [
  "Brilliant — you nailed it!",
  "Outstanding — keep that momentum!",
  "Spot on — excellent work!",
  "That was sharp — well done!",
  "Great thinking — you got it!",
  "Superb — right on target!",
  "Fantastic — that answer shines!",
];

const encouragementMessages = [
  "No worries — every try builds your skills!",
  "Good effort — use this one as fuel!",
  "Keep going — you are learning with every question!",
  "So close? Shake it off and try the next one!",
  "Not this time — progress is on the way!",
  "Great courage — now take what you learned forward!",
  "One step closer — keep your head up!",
];

const usedCorrectMessages = new Set<string>();
const usedEncouragementMessages = new Set<string>();

function takeUniqueMessage(
  messages: string[],
  usedMessages: Set<string>,
) {
  if (usedMessages.size >= messages.length) usedMessages.clear();

  const available = messages.filter((message) => !usedMessages.has(message));
  const message = available[Math.floor(Math.random() * available.length)];
  usedMessages.add(message);
  return message;
}

export function getRandomAnswerResultMessage(isCorrect: boolean) {
  return takeUniqueMessage(
    isCorrect ? correctMessages : encouragementMessages,
    isCorrect ? usedCorrectMessages : usedEncouragementMessages,
  );
}
