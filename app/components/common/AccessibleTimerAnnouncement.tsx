type AccessibleTimerAnnouncementProps = {
  remainingSeconds: number;
  timeLimitSeconds: number;
  announceTimeUp: boolean;
};

export function AccessibleTimerAnnouncement({
  remainingSeconds,
  timeLimitSeconds,
  announceTimeUp,
}: AccessibleTimerAnnouncementProps) {
  let announcement = "";
  if (remainingSeconds === 0 && announceTimeUp) {
    announcement = "Time is up.";
  } else if (remainingSeconds === 0) {
    announcement = "";
  } else if (remainingSeconds === timeLimitSeconds) {
    announcement = `Timer started. ${remainingSeconds} seconds remaining.`;
  } else if (
    remainingSeconds === 10 ||
    remainingSeconds === 5 ||
    remainingSeconds <= 3
  ) {
    announcement = `${remainingSeconds} seconds remaining.`;
  }

  return (
    <span className="sr-only" role="status" aria-live="polite" aria-atomic="true">
      {announcement}
    </span>
  );
}
