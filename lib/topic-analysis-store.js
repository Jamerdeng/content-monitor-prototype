import fs from "fs";
import path from "path";
import Database from "better-sqlite3";

const DB_DIR = path.join(process.cwd(), "data");
const DB_PATH = path.join(DB_DIR, "content-monitor.db");

let dbInstance = null;

function getDb() {
  if (dbInstance) return dbInstance;
  fs.mkdirSync(DB_DIR, { recursive: true });
  const db = new Database(DB_PATH);
  db.pragma("journal_mode = WAL");
  db.exec(`
    CREATE TABLE IF NOT EXISTS daily_topic_reports (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      report_date TEXT NOT NULL,
      category_id TEXT NOT NULL DEFAULT '',
      platform TEXT NOT NULL,
      keyword TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'success',
      trigger_mode TEXT NOT NULL DEFAULT 'scheduled',
      model TEXT NOT NULL DEFAULT '',
      source_item_count INTEGER NOT NULL DEFAULT 0,
      top_item_count INTEGER NOT NULL DEFAULT 0,
      overview TEXT NOT NULL DEFAULT '',
      hot_keywords_json TEXT NOT NULL DEFAULT '[]',
      article_briefs_json TEXT NOT NULL DEFAULT '[]',
      insights_json TEXT NOT NULL DEFAULT '[]',
      phase1_raw_json TEXT NOT NULL DEFAULT '{}',
      phase2_raw_json TEXT NOT NULL DEFAULT '{}',
      error_text TEXT NOT NULL DEFAULT '',
      created_at INTEGER NOT NULL DEFAULT 0,
      updated_at INTEGER NOT NULL DEFAULT 0,
      UNIQUE(report_date, category_id, platform, keyword)
    );

    CREATE TABLE IF NOT EXISTS daily_analysis_runs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      run_date TEXT NOT NULL UNIQUE,
      target_date TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'success',
      total_groups INTEGER NOT NULL DEFAULT 0,
      analyzed_groups INTEGER NOT NULL DEFAULT 0,
      skipped_groups INTEGER NOT NULL DEFAULT 0,
      error_text TEXT NOT NULL DEFAULT '',
      created_at INTEGER NOT NULL DEFAULT 0,
      updated_at INTEGER NOT NULL DEFAULT 0
    );

    CREATE INDEX IF NOT EXISTS idx_daily_topic_reports_category_date
      ON daily_topic_reports(category_id, report_date DESC, updated_at DESC);
    CREATE INDEX IF NOT EXISTS idx_daily_topic_reports_platform_keyword
      ON daily_topic_reports(platform, keyword, report_date DESC);
  `);
  dbInstance = db;
  return db;
}

function asInt(input, fallback = 0) {
  const n = Number(input);
  if (!Number.isFinite(n)) return fallback;
  return Math.floor(n);
}

function asText(input, fallback = "") {
  const text = `${input || ""}`.trim();
  return text || fallback;
}

function toSafeJson(input, fallback = "[]") {
  try {
    return JSON.stringify(input);
  } catch {
    return fallback;
  }
}

function parseJson(text, fallback) {
  try {
    return JSON.parse(text);
  } catch {
    return fallback;
  }
}

function nowTs() {
  return Math.floor(Date.now() / 1000);
}

function toDateStr(dateObj) {
  const y = dateObj.getFullYear();
  const m = `${dateObj.getMonth() + 1}`.padStart(2, "0");
  const d = `${dateObj.getDate()}`.padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function parseDayRange(reportDate) {
  const safeDate = asText(reportDate);
  const d = safeDate ? new Date(`${safeDate}T00:00:00`) : new Date();
  d.setHours(0, 0, 0, 0);
  const start = Math.floor(d.getTime() / 1000);
  return {
    startTs: start,
    endTs: start + 24 * 60 * 60 - 1
  };
}

function minDateByDays(days) {
  const safeDays = Math.max(1, asInt(days, 30));
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - (safeDays - 1));
  return toDateStr(d);
}

function normalizeReportRow(row) {
  if (!row) return null;
  const hotKeywords = parseJson(row.hotKeywordsJson || "[]", []);
  const articleBriefs = parseJson(row.articleBriefsJson || "[]", []);
  const insights = parseJson(row.insightsJson || "[]", []);
  return {
    id: row.id,
    reportDate: row.reportDate,
    categoryId: row.categoryId,
    platform: row.platform,
    keyword: row.keyword,
    status: row.status,
    triggerMode: row.triggerMode,
    model: row.model,
    sourceItemCount: row.sourceItemCount,
    topItemCount: row.topItemCount,
    overview: row.overview,
    hotKeywords: Array.isArray(hotKeywords) ? hotKeywords : [],
    articleBriefs: Array.isArray(articleBriefs) ? articleBriefs : [],
    insights: Array.isArray(insights) ? insights : [],
    phase1Raw: parseJson(row.phase1RawJson || "{}", {}),
    phase2Raw: parseJson(row.phase2RawJson || "{}", {}),
    errorText: row.errorText || "",
    createdAt: row.createdAt,
    updatedAt: row.updatedAt
  };
}

export function upsertDailyTopicReport({
  reportDate,
  categoryId = "",
  platform,
  keyword,
  status = "success",
  triggerMode = "scheduled",
  model = "",
  sourceItemCount = 0,
  topItemCount = 0,
  overview = "",
  hotKeywords = [],
  articleBriefs = [],
  insights = [],
  phase1Raw = {},
  phase2Raw = {},
  errorText = ""
}) {
  const db = getDb();
  const ts = nowTs();
  db.prepare(`
    INSERT INTO daily_topic_reports (
      report_date, category_id, platform, keyword, status, trigger_mode,
      model, source_item_count, top_item_count, overview, hot_keywords_json,
      article_briefs_json, insights_json, phase1_raw_json, phase2_raw_json,
      error_text, created_at, updated_at
    ) VALUES (
      @report_date, @category_id, @platform, @keyword, @status, @trigger_mode,
      @model, @source_item_count, @top_item_count, @overview, @hot_keywords_json,
      @article_briefs_json, @insights_json, @phase1_raw_json, @phase2_raw_json,
      @error_text, @created_at, @updated_at
    )
    ON CONFLICT(report_date, category_id, platform, keyword) DO UPDATE SET
      status = excluded.status,
      trigger_mode = excluded.trigger_mode,
      model = excluded.model,
      source_item_count = excluded.source_item_count,
      top_item_count = excluded.top_item_count,
      overview = excluded.overview,
      hot_keywords_json = excluded.hot_keywords_json,
      article_briefs_json = excluded.article_briefs_json,
      insights_json = excluded.insights_json,
      phase1_raw_json = excluded.phase1_raw_json,
      phase2_raw_json = excluded.phase2_raw_json,
      error_text = excluded.error_text,
      updated_at = excluded.updated_at
  `).run({
    report_date: asText(reportDate),
    category_id: asText(categoryId),
    platform: asText(platform),
    keyword: asText(keyword),
    status: asText(status, "success"),
    trigger_mode: asText(triggerMode, "scheduled"),
    model: asText(model),
    source_item_count: asInt(sourceItemCount, 0),
    top_item_count: asInt(topItemCount, 0),
    overview: asText(overview),
    hot_keywords_json: toSafeJson(hotKeywords, "[]"),
    article_briefs_json: toSafeJson(articleBriefs, "[]"),
    insights_json: toSafeJson(insights, "[]"),
    phase1_raw_json: toSafeJson(phase1Raw, "{}"),
    phase2_raw_json: toSafeJson(phase2Raw, "{}"),
    error_text: asText(errorText),
    created_at: ts,
    updated_at: ts
  });

  const row = db
    .prepare(`
      SELECT
        id,
        report_date AS reportDate,
        category_id AS categoryId,
        platform,
        keyword,
        status,
        trigger_mode AS triggerMode,
        model,
        source_item_count AS sourceItemCount,
        top_item_count AS topItemCount,
        overview,
        hot_keywords_json AS hotKeywordsJson,
        article_briefs_json AS articleBriefsJson,
        insights_json AS insightsJson,
        phase1_raw_json AS phase1RawJson,
        phase2_raw_json AS phase2RawJson,
        error_text AS errorText,
        created_at AS createdAt,
        updated_at AS updatedAt
      FROM daily_topic_reports
      WHERE report_date = ? AND category_id = ? AND platform = ? AND keyword = ?
      LIMIT 1
    `)
    .get(asText(reportDate), asText(categoryId), asText(platform), asText(keyword));

  return normalizeReportRow(row);
}

export function getDailyTopicReportById(id) {
  const db = getDb();
  const safeId = asInt(id, 0);
  if (!safeId) return null;
  const row = db
    .prepare(`
      SELECT
        id,
        report_date AS reportDate,
        category_id AS categoryId,
        platform,
        keyword,
        status,
        trigger_mode AS triggerMode,
        model,
        source_item_count AS sourceItemCount,
        top_item_count AS topItemCount,
        overview,
        hot_keywords_json AS hotKeywordsJson,
        article_briefs_json AS articleBriefsJson,
        insights_json AS insightsJson,
        phase1_raw_json AS phase1RawJson,
        phase2_raw_json AS phase2RawJson,
        error_text AS errorText,
        created_at AS createdAt,
        updated_at AS updatedAt
      FROM daily_topic_reports
      WHERE id = ?
      LIMIT 1
    `)
    .get(safeId);
  return normalizeReportRow(row);
}

export function getDailyTopicReportByKey({ reportDate, categoryId = "", platform, keyword }) {
  const db = getDb();
  const row = db
    .prepare(`
      SELECT
        id,
        report_date AS reportDate,
        category_id AS categoryId,
        platform,
        keyword,
        status,
        trigger_mode AS triggerMode,
        model,
        source_item_count AS sourceItemCount,
        top_item_count AS topItemCount,
        overview,
        hot_keywords_json AS hotKeywordsJson,
        article_briefs_json AS articleBriefsJson,
        insights_json AS insightsJson,
        phase1_raw_json AS phase1RawJson,
        phase2_raw_json AS phase2RawJson,
        error_text AS errorText,
        created_at AS createdAt,
        updated_at AS updatedAt
      FROM daily_topic_reports
      WHERE report_date = ? AND category_id = ? AND platform = ? AND keyword = ?
      LIMIT 1
    `)
    .get(asText(reportDate), asText(categoryId), asText(platform), asText(keyword));
  return normalizeReportRow(row);
}

export function listDailyTopicReports({ categoryId = "", platform = "", keyword = "", days = 30, limit = 120 }) {
  const db = getDb();
  const where = ["report_date >= @min_date"];
  const params = {
    min_date: minDateByDays(days),
    limit: Math.max(1, Math.min(500, asInt(limit, 120)))
  };

  const safeCategoryId = asText(categoryId);
  const safePlatform = asText(platform);
  const safeKeyword = asText(keyword);
  if (safeCategoryId) {
    where.push("category_id = @category_id");
    params.category_id = safeCategoryId;
  }
  if (safePlatform && safePlatform !== "全部") {
    where.push("platform = @platform");
    params.platform = safePlatform;
  }
  if (safeKeyword) {
    where.push("keyword = @keyword");
    params.keyword = safeKeyword;
  }

  const rows = db
    .prepare(`
      SELECT
        id,
        report_date AS reportDate,
        category_id AS categoryId,
        platform,
        keyword,
        status,
        trigger_mode AS triggerMode,
        model,
        source_item_count AS sourceItemCount,
        top_item_count AS topItemCount,
        overview,
        hot_keywords_json AS hotKeywordsJson,
        article_briefs_json AS articleBriefsJson,
        insights_json AS insightsJson,
        phase1_raw_json AS phase1RawJson,
        phase2_raw_json AS phase2RawJson,
        error_text AS errorText,
        created_at AS createdAt,
        updated_at AS updatedAt
      FROM daily_topic_reports
      WHERE ${where.join(" AND ")}
      ORDER BY report_date DESC, updated_at DESC
      LIMIT @limit
    `)
    .all(params);

  return rows.map(normalizeReportRow);
}

export function listKeywordGroupsForDay({ reportDate, categoryId = "" }) {
  const db = getDb();
  const { startTs, endTs } = parseDayRange(reportDate);
  const safeReportDate = asText(reportDate);
  const reportMmdd = safeReportDate.slice(5, 10);
  const where = [
    "h.query_status = 'success'",
    `(
      substr(replace(q.publish_time, '/', '-'), 1, 10) = @report_date
      OR substr(replace(q.publish_time, '/', '-'), 1, 5) = @report_mmdd
      OR ((q.publish_time IS NULL OR q.publish_time = '') AND h.created_at BETWEEN @start_ts AND @end_ts)
    )`
  ];
  const params = {
    report_date: safeReportDate,
    report_mmdd: reportMmdd,
    start_ts: startTs,
    end_ts: endTs
  };
  const safeCategoryId = asText(categoryId);
  if (safeCategoryId) {
    where.push("h.category_id = @category_id");
    params.category_id = safeCategoryId;
  }
  return db
    .prepare(`
      SELECT
        h.category_id AS categoryId,
        h.platform,
        h.keyword,
        COUNT(1) AS itemCount
      FROM query_result_items q
      INNER JOIN keyword_query_history h ON h.id = q.history_id
      WHERE ${where.join(" AND ")}
      GROUP BY h.category_id, h.platform, h.keyword
      ORDER BY itemCount DESC, h.platform ASC, h.keyword ASC
    `)
    .all(params)
    .map((row) => ({
      categoryId: row.categoryId || "",
      platform: row.platform || "",
      keyword: row.keyword || "",
      itemCount: asInt(row.itemCount, 0)
    }));
}

export function listTopItemsForGroup({ reportDate, categoryId = "", platform, keyword, limit = 10 }) {
  const db = getDb();
  const { startTs, endTs } = parseDayRange(reportDate);
  const safeReportDate = asText(reportDate);
  const reportMmdd = safeReportDate.slice(5, 10);
  const rows = db
    .prepare(`
      SELECT
        q.id,
        q.content_id AS contentId,
        q.content_title AS contentTitle,
        q.content_url AS contentUrl,
        q.source_name AS sourceName,
        q.publish_time AS publishTime,
        q.heat,
        q.metric_1_label AS metric1Label,
        q.metric_1_value AS metric1Value,
        q.metric_2_label AS metric2Label,
        q.metric_2_value AS metric2Value,
        q.metric_3_label AS metric3Label,
        q.metric_3_value AS metric3Value,
        q.cover_image AS coverImage,
        q.raw_json AS rawJson
      FROM query_result_items q
      INNER JOIN keyword_query_history h ON h.id = q.history_id
      WHERE h.query_status = 'success'
        AND (
          substr(replace(q.publish_time, '/', '-'), 1, 10) = @report_date
          OR substr(replace(q.publish_time, '/', '-'), 1, 5) = @report_mmdd
          OR ((q.publish_time IS NULL OR q.publish_time = '') AND h.created_at BETWEEN @start_ts AND @end_ts)
        )
        AND h.category_id = @category_id
        AND h.platform = @platform
        AND h.keyword = @keyword
      ORDER BY q.heat DESC, q.id DESC
      LIMIT @limit
    `)
    .all({
      report_date: safeReportDate,
      report_mmdd: reportMmdd,
      start_ts: startTs,
      end_ts: endTs,
      category_id: asText(categoryId),
      platform: asText(platform),
      keyword: asText(keyword),
      limit: Math.max(1, Math.min(50, asInt(limit, 10)))
    });

  return rows.map((row) => ({
    ...row,
    raw: parseJson(row.rawJson || "{}", {})
  }));
}

export function markDailyRun({
  runDate,
  targetDate,
  status = "success",
  totalGroups = 0,
  analyzedGroups = 0,
  skippedGroups = 0,
  errorText = ""
}) {
  const db = getDb();
  const ts = nowTs();
  db.prepare(`
    INSERT INTO daily_analysis_runs (
      run_date, target_date, status, total_groups, analyzed_groups, skipped_groups, error_text, created_at, updated_at
    ) VALUES (
      @run_date, @target_date, @status, @total_groups, @analyzed_groups, @skipped_groups, @error_text, @created_at, @updated_at
    )
    ON CONFLICT(run_date) DO UPDATE SET
      target_date = excluded.target_date,
      status = excluded.status,
      total_groups = excluded.total_groups,
      analyzed_groups = excluded.analyzed_groups,
      skipped_groups = excluded.skipped_groups,
      error_text = excluded.error_text,
      updated_at = excluded.updated_at
  `).run({
    run_date: asText(runDate),
    target_date: asText(targetDate),
    status: asText(status, "success"),
    total_groups: asInt(totalGroups, 0),
    analyzed_groups: asInt(analyzedGroups, 0),
    skipped_groups: asInt(skippedGroups, 0),
    error_text: asText(errorText),
    created_at: ts,
    updated_at: ts
  });
}

export function hasSuccessfulDailyRun(runDate) {
  const db = getDb();
  const row = db
    .prepare(`
      SELECT id
      FROM daily_analysis_runs
      WHERE run_date = ? AND status = 'success'
      LIMIT 1
    `)
    .get(asText(runDate));
  return Boolean(row?.id);
}

export function getTodayAndYesterday() {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);
  return {
    todayStr: toDateStr(today),
    yesterdayStr: toDateStr(yesterday)
  };
}
