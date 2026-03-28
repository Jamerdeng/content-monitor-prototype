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
  const safeReportDate = asText(reportDate);
  const reportMmdd = safeReportDate.slice(5, 10);
  const where = [
    "h.query_status = 'success'",
    `(
      substr(replace(q.publish_time, '/', '-'), 1, 10) = @report_date
      OR substr(replace(q.publish_time, '/', '-'), 1, 5) = @report_mmdd
    )`
  ];
  const params = {
    report_date: safeReportDate,
    report_mmdd: reportMmdd
  };
  const safeCategoryId = asText(categoryId);
  if (safeCategoryId) {
    where.push("h.category_id = @category_id");
    params.category_id = safeCategoryId;
  }
  const historyRows = db
    .prepare(`
      SELECT
        categoryId,
        platform,
        keyword,
        COUNT(1) AS itemCount
      FROM (
        SELECT
          h.category_id AS categoryId,
          h.platform AS platform,
          h.keyword AS keyword,
          ROW_NUMBER() OVER (
            PARTITION BY
              h.category_id,
              h.platform,
              h.keyword,
              CASE
                WHEN h.platform = '公众号' THEN COALESCE(NULLIF(q.content_url, ''), NULLIF(q.content_id, ''), q.content_title)
                WHEN h.platform = '小红书' THEN COALESCE(NULLIF(q.content_id, ''), NULLIF(q.content_url, ''), q.content_title)
                ELSE COALESCE(NULLIF(q.content_id, ''), NULLIF(q.content_url, ''), q.content_title)
              END,
              substr(replace(q.publish_time, '/', '-'), 1, 10)
            ORDER BY q.heat DESC, q.id DESC
          ) AS rn
        FROM query_result_items q
        INNER JOIN keyword_query_history h ON h.id = q.history_id
        WHERE ${where.join(" AND ")}
      ) dedup
      WHERE rn = 1
      GROUP BY categoryId, platform, keyword
      ORDER BY itemCount DESC, platform ASC, keyword ASC
    `)
    .all(params);

  const wechatRows = db
    .prepare(`
      SELECT
        category_id AS categoryId,
        '公众号' AS platform,
        kw AS keyword,
        COUNT(1) AS itemCount
      FROM wechat_articles
      WHERE (
        substr(replace(publish_time_str, '/', '-'), 1, 10) = @report_date
        OR substr(replace(publish_time_str, '/', '-'), 1, 5) = @report_mmdd
        OR (publish_time > 0 AND date(publish_time, 'unixepoch', 'localtime') = @report_date)
      )
      ${safeCategoryId ? "AND category_id = @category_id" : ""}
      GROUP BY category_id, kw
    `)
    .all(params);

  const xhsRows = db
    .prepare(`
      SELECT
        category_id AS categoryId,
        '小红书' AS platform,
        keyword,
        COUNT(1) AS itemCount
      FROM xhs_notes
      WHERE (
        substr(replace(note_publish_time, '/', '-'), 1, 10) = @report_date
        OR substr(replace(note_publish_time, '/', '-'), 1, 5) = @report_mmdd
        OR (note_publish_ts > 0 AND date(note_publish_ts, 'unixepoch', 'localtime') = @report_date)
      )
      ${safeCategoryId ? "AND category_id = @category_id" : ""}
      GROUP BY category_id, keyword
    `)
    .all(params);

  const grouped = new Map();
  for (const row of [...historyRows, ...wechatRows, ...xhsRows]) {
    const groupKey = `${row.categoryId || ""}|${row.platform || ""}|${row.keyword || ""}`;
    const prev = grouped.get(groupKey);
    const nextCount = asInt(row.itemCount, 0);
    if (!prev || nextCount > prev.itemCount) {
      grouped.set(groupKey, {
        categoryId: row.categoryId || "",
        platform: row.platform || "",
        keyword: row.keyword || "",
        itemCount: nextCount
      });
    }
  }

  return [...grouped.values()].sort((a, b) => {
    if (b.itemCount !== a.itemCount) return b.itemCount - a.itemCount;
    if (a.platform !== b.platform) return a.platform.localeCompare(b.platform, "zh-Hans-CN");
    return a.keyword.localeCompare(b.keyword, "zh-Hans-CN");
  });
}

export function listTopItemsForGroup({ reportDate, categoryId = "", platform, keyword, limit = 10 }) {
  const db = getDb();
  const safeReportDate = asText(reportDate);
  const reportMmdd = safeReportDate.slice(5, 10);
  const historyRows = db
    .prepare(`
      SELECT
        id,
        contentId,
        contentTitle,
        contentUrl,
        sourceName,
        publishTime,
        heat,
        metric1Label,
        metric1Value,
        metric2Label,
        metric2Value,
        metric3Label,
        metric3Value,
        coverImage,
        rawJson
      FROM (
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
          q.raw_json AS rawJson,
          ROW_NUMBER() OVER (
            PARTITION BY
              h.category_id,
              h.platform,
              h.keyword,
              CASE
                WHEN h.platform = '公众号' THEN COALESCE(NULLIF(q.content_url, ''), NULLIF(q.content_id, ''), q.content_title)
                WHEN h.platform = '小红书' THEN COALESCE(NULLIF(q.content_id, ''), NULLIF(q.content_url, ''), q.content_title)
                ELSE COALESCE(NULLIF(q.content_id, ''), NULLIF(q.content_url, ''), q.content_title)
              END,
              substr(replace(q.publish_time, '/', '-'), 1, 10)
            ORDER BY q.heat DESC, q.id DESC
          ) AS rn
        FROM query_result_items q
        INNER JOIN keyword_query_history h ON h.id = q.history_id
        WHERE h.query_status = 'success'
          AND (
            substr(replace(q.publish_time, '/', '-'), 1, 10) = @report_date
            OR substr(replace(q.publish_time, '/', '-'), 1, 5) = @report_mmdd
          )
          AND h.category_id = @category_id
          AND h.platform = @platform
          AND h.keyword = @keyword
      ) dedup
      WHERE rn = 1
      ORDER BY heat DESC, id DESC
      LIMIT @limit
    `)
    .all({
      report_date: safeReportDate,
      report_mmdd: reportMmdd,
      category_id: asText(categoryId),
      platform: asText(platform),
      keyword: asText(keyword),
      limit: Math.max(1, Math.min(50, asInt(limit, 10)))
    });

  const normalizeRows = (rows) =>
    rows.map((row) => ({
      ...row,
      raw: parseJson(row.rawJson || "{}", {})
    }));

  if (historyRows.length > 0) {
    return normalizeRows(historyRows);
  }

  const safeLimit = Math.max(1, Math.min(50, asInt(limit, 10)));
  if (asText(platform) === "公众号") {
    const wechatRows = db
      .prepare(`
        SELECT
          id,
          COALESCE(NULLIF(short_link, ''), NULLIF(url, ''), title) AS contentId,
          title AS contentTitle,
          COALESCE(NULLIF(url, ''), short_link, '') AS contentUrl,
          wx_name AS sourceName,
          COALESCE(NULLIF(publish_time_str, ''), '') AS publishTime,
          (read + praise * 3 + looking * 5) AS heat,
          '阅读' AS metric1Label,
          read AS metric1Value,
          '点赞' AS metric2Label,
          praise AS metric2Value,
          '在看' AS metric3Label,
          looking AS metric3Value,
          avatar AS coverImage,
          raw_json AS rawJson
        FROM wechat_articles
        WHERE category_id = @category_id
          AND kw = @keyword
          AND (
            substr(replace(publish_time_str, '/', '-'), 1, 10) = @report_date
            OR substr(replace(publish_time_str, '/', '-'), 1, 5) = @report_mmdd
            OR (publish_time > 0 AND date(publish_time, 'unixepoch', 'localtime') = @report_date)
          )
        ORDER BY heat DESC, id DESC
        LIMIT @limit
      `)
      .all({
        report_date: safeReportDate,
        report_mmdd: reportMmdd,
        category_id: asText(categoryId),
        keyword: asText(keyword),
        limit: safeLimit
      });
    return normalizeRows(wechatRows);
  }

  if (asText(platform) === "小红书") {
    const xhsRows = db
      .prepare(`
        SELECT
          id,
          note_id AS contentId,
          title AS contentTitle,
          note_link AS contentUrl,
          nick_name AS sourceName,
          note_publish_time AS publishTime,
          (read_num + like_num * 3 + fav_num * 4 + cmt_num * 6) AS heat,
          '阅读' AS metric1Label,
          read_num AS metric1Value,
          '点赞' AS metric2Label,
          like_num AS metric2Value,
          '收藏' AS metric3Label,
          fav_num AS metric3Value,
          cover_image AS coverImage,
          raw_json AS rawJson
        FROM xhs_notes
        WHERE category_id = @category_id
          AND keyword = @keyword
          AND (
            substr(replace(note_publish_time, '/', '-'), 1, 10) = @report_date
            OR substr(replace(note_publish_time, '/', '-'), 1, 5) = @report_mmdd
            OR (note_publish_ts > 0 AND date(note_publish_ts, 'unixepoch', 'localtime') = @report_date)
          )
        ORDER BY heat DESC, id DESC
        LIMIT @limit
      `)
      .all({
        report_date: safeReportDate,
        report_mmdd: reportMmdd,
        category_id: asText(categoryId),
        keyword: asText(keyword),
        limit: safeLimit
      });
    return normalizeRows(xhsRows);
  }

  return [];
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
