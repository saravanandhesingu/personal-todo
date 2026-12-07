export const BASE_MILESTONES = [25, 50, 100, 150, 200, 300, 500, 1000];

export function getMilestoneInfo(totalCompleted = 0) {
  const safeTotal = Math.max(0, Math.floor(totalCompleted || 0));
  const milestones = [...BASE_MILESTONES];

  while (milestones[milestones.length - 1] <= safeTotal) {
    milestones.push(milestones[milestones.length - 1] + 500);
  }

  const achievedMilestones = milestones.filter((m) => safeTotal >= m);
  const latestMilestone =
    achievedMilestones.length > 0
      ? achievedMilestones[achievedMilestones.length - 1]
      : null;
  const nextMilestone = milestones.find((m) => m > safeTotal) || 25;
  const remainingToNext = Math.max(0, nextMilestone - safeTotal);
  const progressPercent = Math.min(
    100,
    Math.round((safeTotal / nextMilestone) * 100)
  );
  const visibleMilestones = milestones.slice(
    0,
    Math.max(4, achievedMilestones.length + 2)
  );

  return {
    totalCompleted: safeTotal,
    achievedMilestones,
    latestMilestone,
    nextMilestone,
    remainingToNext,
    progressPercent,
    visibleMilestones,
  };
}
