import fs from "fs";
import path from "path";
import Database from "better-sqlite3";

const DB_DIR = path.join(process.cwd(), "data");
const DB_PATH = path.join(DB_DIR, "content-monitor.db");

let dbInstance = null;

function ensureDb() {
  if (dbInstance) return dbInstance;
  fs.mkdirSync(DB_DIR, { recursive: true });
  const db = new Database(DB_PATH);
  db.pragma("journal_mode = WAL");
  db.exec(`
    CREATE TABLE IF NOT EXISTS wechat_articles (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      category_id TEXT NOT NULL DEFAULT '',
      kw TEXT NOT NULL,
      short_link TEXT NOT NULL,
      url TEXT NOT NULL,
      title TEXT NOT NULL DEFAULT '',
      content TEXT NOT NULL DEFAULT '',
      avatar TEXT NOT NULL DEFAULT '',
      publish_time INTEGER NOT NULL DEFAULT 0,
      publish_time_str TEXT NOT NULL DEFAULT '',
      update_time INTEGER NOT NULL DEFAULT 0,
      update_time_str TEXT NOT NULL DEFAULT '',
      wx_name TEXT NOT NULL DEFAULT '',
      wx_id TEXT NOT NULL DEFAULT '',
      ghid TEXT NOT NULL DEFAULT '',
      classify TEXT NOT NULL DEFAULT '',
      is_original INTEGER NOT NULL DEFAULT 0,
      read INTEGER NOT NULL DEFAULT 0,
      praise INTEGER NOT NULL DEFAULT 0,
      looking INTEGER NOT NULL DEFAULT 0,
      raw_json TEXT NOT NULL DEFAULT '{}',
      collected_at INTEGER NOT NULL DEFAULT 0,
      UNIQUE(category_id, kw, short_link)
    );

    CREATE INDEX IF NOT EXISTS idx_wechat_kw ON wechat_articles(kw);
    CREATE INDEX IF NOT EXISTS idx_wechat_category_kw ON wechat_articles(category_id, kw);
    CREATE INDEX IF NOT EXISTS idx_wechat_publish_time ON wechat_articles(publish_time);
  `);

  dbInstance = db;
  return dbInstance;
}

function asInt(input) {
  const n = Number(input);
  if (!Number.isFinite(n)) return 0;
  return Math.floor(n);
}

function normalizeKeyword(kw) {
  return `${kw || ""}`.trim();
}

function normalizeCategoryId(categoryId) {
  return `${categoryId || ""}`.trim();
}

export function upsertWechatArticles({ categoryId = "", kw = "", articles = [] }) {
  const normalizedKw = normalizeKeyword(kw);
  if (!normalizedKw || !Array.isArray(articles) || articles.length === 0) return 0;

  const db = ensureDb();
  const insert = db.prepare(`
    INSERT INTO wechat_articles (
      category_id, kw, short_link, url, title, content, avatar,
      publish_time, publish_time_str, update_time, update_time_str,
      wx_name, wx_id, ghid, classify, is_original, read, praise, looking,
      raw_json, collected_at
    ) VALUES (
      @category_id, @kw, @short_link, @url, @title, @content, @avatar,
      @publish_time, @publish_time_str, @update_time, @update_time_str,
      @wx_name, @wx_id, @ghid, @classify, @is_original, @read, @praise, @looking,
      @raw_json, @collected_at
    )
    ON CONFLICT(category_id, kw, short_link) DO UPDATE SET
      url = excluded.url,
      title = excluded.title,
      content = excluded.content,
      avatar = excluded.avatar,
      publish_time = excluded.publish_time,
      publish_time_str = excluded.publish_time_str,
      update_time = excluded.update_time,
      update_time_str = excluded.update_time_str,
      wx_name = excluded.wx_name,
      wx_id = excluded.wx_id,
      ghid = excluded.ghid,
      classify = excluded.classify,
      is_original = excluded.is_original,
      read = excluded.read,
      praise = excluded.praise,
      looking = excluded.looking,
      raw_json = excluded.raw_json,
      collected_at = excluded.collected_at
  `);

  const nowTs = Math.floor(Date.now() / 1000);
  const safeCategoryId = normalizeCategoryId(categoryId);
  const writeTx = db.transaction((rows) => {
    for (const article of rows) {
      const shortLink = `${article?.short_link || article?.url || ""}`.trim();
      const url = `${article?.url || article?.short_link || ""}`.trim();
      if (!shortLink || !url) continue;

      insert.run({
        category_id: safeCategoryId,
        kw: normalizedKw,
        short_link: shortLink,
        url,
        title: `${article?.title || ""}`.trim(),
        content: `${article?.content || ""}`.trim(),
        avatar: `${article?.avatar || ""}`.trim(),
        publish_time: asInt(article?.publish_time),
        publish_time_str: `${article?.publish_time_str || ""}`.trim(),
        update_time: asInt(article?.update_time),
        update_time_str: `${article?.update_time_str || ""}`.trim(),
        wx_name: `${article?.wx_name || ""}`.trim(),
        wx_id: `${article?.wx_id || ""}`.trim(),
        ghid: `${article?.ghid || ""}`.trim(),
        classify: `${article?.classify || ""}`.trim(),
        is_original: asInt(article?.is_original),
        read: asInt(article?.read),
        praise: asInt(article?.praise),
        looking: asInt(article?.looking),
        raw_json: JSON.stringify(article || {}),
        collected_at: nowTs
      });
    }
  });

  writeTx(articles);
  return articles.length;
}

function buildWhere({ categoryId, kw, period }) {
  const params = {};
  const where = [];

  const normalizedCategoryId = normalizeCategoryId(categoryId);
  const normalizedKw = normalizeKeyword(kw);
  const safePeriod = Math.max(1, asInt(period || 7));
  const minTs = Math.floor(Date.now() / 1000) - safePeriod * 24 * 60 * 60;

  if (normalizedCategoryId) {
    where.push("category_id = @category_id");
    params.category_id = normalizedCategoryId;
  }
  if (normalizedKw) {
    where.push("kw = @kw");
    params.kw = normalizedKw;
  }
  where.push("(publish_time = 0 OR publish_time >= @min_ts)");
  params.min_ts = minTs;

  return {
    whereSql: where.length ? `WHERE ${where.join(" AND ")}` : "",
    params
  };
}

export function queryWechatArticles({ categoryId = "", kw = "", period = 7 }) {
  const db = ensureDb();
  const { whereSql, params } = buildWhere({ categoryId, kw, period });

  const rows = db
    .prepare(`
      SELECT
        avatar, classify, content, ghid, is_original, looking, praise,
        publish_time, publish_time_str, read, short_link, title,
        update_time, update_time_str, url, wx_id, wx_name
      FROM wechat_articles
      ${whereSql}
      ORDER BY publish_time DESC, update_time DESC, id DESC
    `)
    .all(params);

  return rows;
}

