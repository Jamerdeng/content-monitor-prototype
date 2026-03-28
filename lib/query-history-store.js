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
    CREATE TABLE IF NOT EXISTS keyword_query_history (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      platform TEXT NOT NULL,
      category_id TEXT NOT NULL DEFAULT '',
      keyword TEXT NOT NULL,
      fetch_mode TEXT NOT NULL DEFAULT 'remote',
      query_status TEXT NOT NULL DEFAULT 'success',
      status_code INTEGER NOT NULL DEFAULT 0,
      status_text TEXT NOT NULL DEFAULT '',
      upstream_status TEXT NOT NULL DEFAULT '',
      retry_count INTEGER NOT NULL DEFAULT 0,
      attempts INTEGER NOT NULL DEFAULT 1,
      result_count INTEGER NOT NULL DEFAULT 0,
      request_payload TEXT NOT NULL DEFAULT '{}',
      created_at INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS topic_insights (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      history_id INTEGER NOT NULL,
      platform TEXT NOT NULL,
      keyword TEXT NOT NULL,
      topic_title TEXT NOT NULL DEFAULT '',
      topic_brief TEXT NOT NULL DEFAULT '',
      burst_point TEXT NOT NULL DEFAULT '',
      growth_point TEXT NOT NULL DEFAULT '',
      heat INTEGER NOT NULL DEFAULT 0,
      source_title TEXT NOT NULL DEFAULT '',
      source_url TEXT NOT NULL DEFAULT '',
      created_at INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS query_result_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      history_id INTEGER NOT NULL,
      platform TEXT NOT NULL,
      keyword TEXT NOT NULL,
      content_id TEXT NOT NULL DEFAULT '',
      content_title TEXT NOT NULL DEFAULT '',
      content_url TEXT NOT NULL DEFAULT '',
      source_name TEXT NOT NULL DEFAULT '',
      publish_time TEXT NOT NULL DEFAULT '',
      heat INTEGER NOT NULL DEFAULT 0,
      metric_1_label TEXT NOT NULL DEFAULT '',
      metric_1_value INTEGER NOT NULL DEFAULT 0,
      metric_2_label TEXT NOT NULL DEFAULT '',
      metric_2_value INTEGER NOT NULL DEFAULT 0,
      metric_3_label TEXT NOT NULL DEFAULT '',
      metric_3_value INTEGER NOT NULL DEFAULT 0,
      cover_image TEXT NOT NULL DEFAULT '',
      raw_json TEXT NOT NULL DEFAULT '{}',
      created_at INTEGER NOT NULL DEFAULT 0
    );

    CREATE INDEX IF NOT EXISTS idx_query_history_created ON keyword_query_history(created_at DESC);
    CREATE INDEX IF NOT EXISTS idx_query_history_platform ON keyword_query_history(platform, created_at DESC);
    CREATE INDEX IF NOT EXISTS idx_query_history_keyword ON keyword_query_history(keyword, created_at DESC);
    CREATE INDEX IF NOT EXISTS idx_topic_insights_history ON topic_insights(history_id);
    CREATE INDEX IF NOT EXISTS idx_query_result_items_history ON query_result_items(history_id);
  `);
  dbInstance = db;
  return dbInstance;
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

function toSafeJson(input) {
  try {
    return JSON.stringify(input || {});
  } catch {
    return "{}";
  }
}

function normalizePublishDate(input) {
  const text = asText(input);
  if (!text) return "";
  const full = text.match(/\d{4}-\d{2}-\d{2}/);
  if (full) return full[0];
  const md = text.match(/^(\d{1,2})-(\d{1,2})$/);
  if (md) {
    const year = new Date().getFullYear();
    return `${year}-${md[1].padStart(2, "0")}-${md[2].padStart(2, "0")}`;
  }
  return text.slice(0, 10);
}

function dedupeResultItems(items, platform, keyword) {
  const map = new Map();
  for (const item of items || []) {
    const publishDate = normalizePublishDate(item?.publish_time);
    const dedupeId =
      platform === "公众号"
        ? asText(item?.content_url || item?.content_id || item?.content_title)
        : platform === "小红书"
          ? asText(item?.content_id || item?.content_url || item?.content_title)
          : asText(item?.content_id || item?.content_url || item?.content_title);
    if (!dedupeId) continue;
    const key = `${asText(platform)}|${asText(keyword)}|${publishDate}|${dedupeId}`;
    const prev = map.get(key);
    const curHeat = asInt(item?.heat, 0);
    const prevHeat = asInt(prev?.heat, -1);
    if (!prev || curHeat > prevHeat) {
      map.set(key, item);
    }
  }
  return [...map.values()];
}

export function recordQueryHistory({
  platform,
  categoryId = "",
  keyword,
  fetchMode = "remote",
  queryStatus = "success",
  statusCode = 0,
  statusText = "",
  upstreamStatus = "",
  retryCount = 0,
  attempts = 1,
  resultCount = 0,
  requestPayload = {},
  topics = [],
  resultItems = []
}) {
  const db = getDb();
  const nowTs = Math.floor(Date.now() / 1000);

  const insertHistory = db.prepare(`
    INSERT INTO keyword_query_history (
      platform, category_id, keyword, fetch_mode, query_status,
      status_code, status_text, upstream_status, retry_count, attempts,
      result_count, request_payload, created_at
    ) VALUES (
      @platform, @category_id, @keyword, @fetch_mode, @query_status,
      @status_code, @status_text, @upstream_status, @retry_count, @attempts,
      @result_count, @request_payload, @created_at
    )
  `);

  const insertTopic = db.prepare(`
    INSERT INTO topic_insights (
      history_id, platform, keyword, topic_title, topic_brief,
      burst_point, growth_point, heat, source_title, source_url, created_at
    ) VALUES (
      @history_id, @platform, @keyword, @topic_title, @topic_brief,
      @burst_point, @growth_point, @heat, @source_title, @source_url, @created_at
    )
  `);

  const insertResultItem = db.prepare(`
    INSERT INTO query_result_items (
      history_id, platform, keyword, content_id, content_title, content_url,
      source_name, publish_time, heat, metric_1_label, metric_1_value,
      metric_2_label, metric_2_value, metric_3_label, metric_3_value,
      cover_image, raw_json, created_at
    ) VALUES (
      @history_id, @platform, @keyword, @content_id, @content_title, @content_url,
      @source_name, @publish_time, @heat, @metric_1_label, @metric_1_value,
      @metric_2_label, @metric_2_value, @metric_3_label, @metric_3_value,
      @cover_image, @raw_json, @created_at
    )
  `);

  const dedupedItems = dedupeResultItems(resultItems, platform, keyword);
  const tx = db.transaction(() => {
    const historyResult = insertHistory.run({
      platform: asText(platform),
      category_id: asText(categoryId),
      keyword: asText(keyword),
      fetch_mode: asText(fetchMode, "remote"),
      query_status: asText(queryStatus, "success"),
      status_code: asInt(statusCode, 0),
      status_text: asText(statusText),
      upstream_status: asText(upstreamStatus),
      retry_count: asInt(retryCount, 0),
      attempts: asInt(attempts, 1),
      result_count: asInt(resultCount, 0),
      request_payload: toSafeJson(requestPayload),
      created_at: nowTs
    });

    const historyId = asInt(historyResult.lastInsertRowid);
    for (const topic of topics || []) {
      insertTopic.run({
        history_id: historyId,
        platform: asText(platform),
        keyword: asText(keyword),
        topic_title: asText(topic?.topic_title),
        topic_brief: asText(topic?.topic_brief),
        burst_point: asText(topic?.burst_point),
        growth_point: asText(topic?.growth_point),
        heat: asInt(topic?.heat, 0),
        source_title: asText(topic?.source_title),
        source_url: asText(topic?.source_url),
        created_at: nowTs
      });
    }

    for (const item of dedupedItems) {
      insertResultItem.run({
        history_id: historyId,
        platform: asText(platform),
        keyword: asText(keyword),
        content_id: asText(item?.content_id),
        content_title: asText(item?.content_title),
        content_url: asText(item?.content_url),
        source_name: asText(item?.source_name),
        publish_time: asText(item?.publish_time),
        heat: asInt(item?.heat, 0),
        metric_1_label: asText(item?.metric_1_label),
        metric_1_value: asInt(item?.metric_1_value, 0),
        metric_2_label: asText(item?.metric_2_label),
        metric_2_value: asInt(item?.metric_2_value, 0),
        metric_3_label: asText(item?.metric_3_label),
        metric_3_value: asInt(item?.metric_3_value, 0),
        cover_image: asText(item?.cover_image),
        raw_json: toSafeJson(item?.raw_json || item),
        created_at: nowTs
      });
    }
    return historyId;
  });

  return tx();
}

export function listQueryHistory({ platform = "", queryStatus = "", categoryId = "", days = 30, limit = 100 }) {
  const db = getDb();
  const where = [];
  const params = {};
  const safePlatform = asText(platform);
  const safeStatus = asText(queryStatus);
  const safeCategoryId = asText(categoryId);
  const safeDays = Math.max(1, asInt(days, 30));
  const safeLimit = Math.max(1, Math.min(500, asInt(limit, 100)));
  const minTs = Math.floor(Date.now() / 1000) - safeDays * 24 * 60 * 60;

  where.push("h.created_at >= @min_ts");
  params.min_ts = minTs;

  if (safePlatform && safePlatform !== "全部") {
    where.push("h.platform = @platform");
    params.platform = safePlatform;
  }
  if (safeStatus && safeStatus !== "全部") {
    where.push("h.query_status = @query_status");
    params.query_status = safeStatus;
  }
  if (safeCategoryId) {
    where.push("h.category_id = @category_id");
    params.category_id = safeCategoryId;
  }

  params.limit = safeLimit;
  const whereSql = where.length ? `WHERE ${where.join(" AND ")}` : "";

  return db
    .prepare(`
      SELECT
        h.id,
        h.platform,
        h.category_id AS categoryId,
        h.keyword,
        h.fetch_mode AS fetchMode,
        h.query_status AS queryStatus,
        h.status_code AS statusCode,
        h.status_text AS statusText,
        h.upstream_status AS upstreamStatus,
        h.retry_count AS retryCount,
        h.attempts,
        h.result_count AS resultCount,
        h.created_at AS createdAt,
        (
          SELECT COUNT(1) FROM topic_insights ti WHERE ti.history_id = h.id
        ) AS topicCount,
        (
          SELECT COUNT(1) FROM query_result_items qi WHERE qi.history_id = h.id
        ) AS itemCount
      FROM keyword_query_history h
      ${whereSql}
      ORDER BY h.created_at DESC, h.id DESC
      LIMIT @limit
    `)
    .all(params);
}

export function getQueryHistoryDetail(historyId) {
  const db = getDb();
  const id = asInt(historyId, 0);
  if (!id) return null;

  const history = db
    .prepare(`
      SELECT
        id, platform, category_id AS categoryId, keyword, fetch_mode AS fetchMode,
        query_status AS queryStatus, status_code AS statusCode, status_text AS statusText,
        upstream_status AS upstreamStatus, retry_count AS retryCount, attempts,
        result_count AS resultCount, request_payload AS requestPayload, created_at AS createdAt
      FROM keyword_query_history
      WHERE id = ?
      LIMIT 1
    `)
    .get(id);

  if (!history) return null;

  let parsedPayload = {};
  try {
    parsedPayload = JSON.parse(history.requestPayload || "{}");
  } catch {
    parsedPayload = {};
  }

  const topics = db
    .prepare(`
      SELECT
        id, topic_title AS topicTitle, topic_brief AS topicBrief, burst_point AS burstPoint,
        growth_point AS growthPoint, heat, source_title AS sourceTitle, source_url AS sourceUrl,
        created_at AS createdAt
      FROM topic_insights
      WHERE history_id = ?
      ORDER BY heat DESC, id ASC
    `)
    .all(id);

  const resultItems = db
    .prepare(`
      SELECT
        id,
        content_id AS contentId,
        content_title AS contentTitle,
        content_url AS contentUrl,
        source_name AS sourceName,
        publish_time AS publishTime,
        heat,
        metric_1_label AS metric1Label,
        metric_1_value AS metric1Value,
        metric_2_label AS metric2Label,
        metric_2_value AS metric2Value,
        metric_3_label AS metric3Label,
        metric_3_value AS metric3Value,
        cover_image AS coverImage,
        created_at AS createdAt
      FROM query_result_items
      WHERE history_id = ?
      ORDER BY heat DESC, id ASC
    `)
    .all(id);

  return {
    ...history,
    requestPayload: parsedPayload,
    topics,
    resultItems
  };
}
