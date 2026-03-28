import { runDailyTopicAnalysis } from "./topic-analysis-engine";
import { getTodayAndYesterday, hasSuccessfulDailyRun } from "./topic-analysis-store";

const CHECK_INTERVAL_MS = 60 * 1000;
const TARGET_HOUR = Number(process.env.DAILY_TOPIC_ANALYSIS_HOUR || 9);
const TARGET_MINUTE = Number(process.env.DAILY_TOPIC_ANALYSIS_MINUTE || 0);

function hasReachedScheduledTime(now) {
  const hour = now.getHours();
  const minute = now.getMinutes();
  return hour > TARGET_HOUR || (hour === TARGET_HOUR && minute >= TARGET_MINUTE);
}

let running = false;

async function tick() {
  if (running) return;
  const now = new Date();
  if (!hasReachedScheduledTime(now)) return;

  const { todayStr, yesterdayStr } = getTodayAndYesterday();
  if (hasSuccessfulDailyRun(todayStr)) return;

  running = true;
  try {
    await runDailyTopicAnalysis({
      targetDate: yesterdayStr,
      triggerMode: "scheduled",
      force: false
    });
  } catch {
    // Swallow scheduler errors to avoid breaking API handlers.
  } finally {
    running = false;
  }
}

export function ensureDailyTopicAnalysisScheduler() {
  if (globalThis.__topicAnalysisSchedulerStarted) return;
  globalThis.__topicAnalysisSchedulerStarted = true;
  tick();
  setInterval(tick, CHECK_INTERVAL_MS);
}
