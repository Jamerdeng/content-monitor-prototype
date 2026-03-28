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
    CREATE TABLE IF NOT EXISTS xhs_notes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      category_id TEXT NOT NULL DEFAULT '',
      keyword TEXT NOT NULL,
      note_id TEXT NOT NULL,
      note_link TEXT NOT NULL DEFAULT '',
      title TEXT NOT NULL DEFAULT '',
      note_publish_time TEXT NOT NULL DEFAULT '',
      note_publish_ts INTEGER NOT NULL DEFAULT 0,
      note_type INTEGER NOT NULL DEFAULT 0,
      read_num INTEGER NOT NULL DEFAULT 0,
      like_num INTEGER NOT NULL DEFAULT 0,
      fav_num INTEGER NOT NULL DEFAULT 0,
      cmt_num INTEGER NOT NULL DEFAULT 0,
      cover_image TEXT NOT NULL DEFAULT '',
      video_url TEXT NOT NULL DEFAULT '',
      video_duration INTEGER NOT NULL DEFAULT 0,
      user_id TEXT NOT NULL DEFAULT '',
      nick_name TEXT NOT NULL DEFAULT '',
      user_avatar TEXT NOT NULL DEFAULT '',
      fans_num INTEGER NOT NULL DEFAULT 0,
      raw_json TEXT NOT NULL DEFAULT '{}',
      collected_at INTEGER NOT NULL DEFAULT 0,
      UNIQUE(category_id, keyword, note_id)
    );

    CREATE INDEX IF NOT EXISTS idx_xhs_keyword ON xhs_notes(keyword);
    CREATE INDEX IF NOT EXISTS idx_xhs_category_keyword ON xhs_notes(category_id, keyword);
    CREATE INDEX IF NOT EXISTS idx_xhs_publish_ts ON xhs_notes(note_publish_ts);
  `);
  dbInstance = db;
  return dbInstance;
}

function asInt(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return 0;
  return Math.floor(n);
}

function asText(value) {
  return `${value || ""}`.trim();
}

function normalizeKeyword(keyword) {
  return asText(keyword);
}

function normalizeCategoryId(categoryId) {
  return asText(categoryId);
}

function parsePublishTs(input) {
  const raw = asText(input);
  if (!raw) return 0;

  const direct = Date.parse(raw);
  if (Number.isFinite(direct)) return Math.floor(direct / 1000);

  const md = raw.match(/^(\d{1,2})-(\d{1,2})$/);
  if (md) {
    const year = new Date().getFullYear();
    const normalized = `${year}-${md[1].padStart(2, "0")}-${md[2].padStart(2, "0")}`;
    const ts = Date.parse(normalized);
    if (Number.isFinite(ts)) return Math.floor(ts / 1000);
  }

  return 0;
}

export function upsertXhsNotes({ categoryId = "", keyword = "", notes = [] }) {
  const normalizedKeyword = normalizeKeyword(keyword);
  if (!normalizedKeyword || !Array.isArray(notes) || notes.length === 0) return 0;

  const db = ensureDb();
  const insert = db.prepare(`
    INSERT INTO xhs_notes (
      category_id, keyword, note_id, note_link, title, note_publish_time, note_publish_ts,
      note_type, read_num, like_num, fav_num, cmt_num, cover_image,
      video_url, video_duration, user_id, nick_name, user_avatar, fans_num,
      raw_json, collected_at
    ) VALUES (
      @category_id, @keyword, @note_id, @note_link, @title, @note_publish_time, @note_publish_ts,
      @note_type, @read_num, @like_num, @fav_num, @cmt_num, @cover_image,
      @video_url, @video_duration, @user_id, @nick_name, @user_avatar, @fans_num,
      @raw_json, @collected_at
    )
    ON CONFLICT(category_id, keyword, note_id) DO UPDATE SET
      note_link = excluded.note_link,
      title = excluded.title,
      note_publish_time = excluded.note_publish_time,
      note_publish_ts = excluded.note_publish_ts,
      note_type = excluded.note_type,
      read_num = excluded.read_num,
      like_num = excluded.like_num,
      fav_num = excluded.fav_num,
      cmt_num = excluded.cmt_num,
      cover_image = excluded.cover_image,
      video_url = excluded.video_url,
      video_duration = excluded.video_duration,
      user_id = excluded.user_id,
      nick_name = excluded.nick_name,
      user_avatar = excluded.user_avatar,
      fans_num = excluded.fans_num,
      raw_json = excluded.raw_json,
      collected_at = excluded.collected_at
  `);

  const safeCategoryId = normalizeCategoryId(categoryId);
  const nowTs = Math.floor(Date.now() / 1000);
  const tx = db.transaction((rows) => {
    for (const row of rows) {
      const noteInfo = row?.noteInfo || {};
      const userInfo = row?.userInfo || {};
      const noteId = asText(noteInfo.noteId);
      if (!noteId) continue;

      const firstImage = Array.isArray(noteInfo.noteImages) && noteInfo.noteImages.length > 0 ? noteInfo.noteImages[0] : {};
      const coverImage = asText(firstImage?.imageUrl || userInfo?.avatar);
      const publishText = asText(noteInfo.notePublishTime);

      insert.run({
        category_id: safeCategoryId,
        keyword: normalizedKeyword,
        note_id: noteId,
        note_link: asText(noteInfo.noteLink),
        title: asText(noteInfo.title),
        note_publish_time: publishText,
        note_publish_ts: parsePublishTs(publishText),
        note_type: asInt(noteInfo.noteType),
        read_num: asInt(noteInfo.readNum),
        like_num: asInt(noteInfo.likeNum),
        fav_num: asInt(noteInfo.favNum),
        cmt_num: asInt(noteInfo.cmtNum),
        cover_image: coverImage,
        video_url: asText(noteInfo.videoUrl),
        video_duration: asInt(noteInfo.videoDuration),
        user_id: asText(userInfo.userId),
        nick_name: asText(userInfo.nickName),
        user_avatar: asText(userInfo.avatar),
        fans_num: asInt(userInfo.fansNum),
        raw_json: JSON.stringify(row || {}),
        collected_at: nowTs
      });
    }
  });

  tx(notes);
  return notes.length;
}

function whereSql({ categoryId, keyword, periodDays }) {
  const where = [];
  const params = {};

  const safeCategoryId = normalizeCategoryId(categoryId);
  const safeKeyword = normalizeKeyword(keyword);
  const safePeriodDays = Math.max(1, asInt(periodDays || 30));
  const minTs = Math.floor(Date.now() / 1000) - safePeriodDays * 24 * 60 * 60;

  if (safeCategoryId) {
    where.push("category_id = @category_id");
    params.category_id = safeCategoryId;
  }
  if (safeKeyword) {
    where.push("keyword = @keyword");
    params.keyword = safeKeyword;
  }
  where.push("(note_publish_ts = 0 OR note_publish_ts >= @min_ts)");
  params.min_ts = minTs;

  return {
    sql: where.length ? `WHERE ${where.join(" AND ")}` : "",
    params
  };
}

export function queryXhsNotes({ categoryId = "", keyword = "", periodDays = 30 }) {
  const db = ensureDb();
  const { sql, params } = whereSql({ categoryId, keyword, periodDays });

  return db
    .prepare(`
      SELECT
        note_id AS noteId,
        note_link AS noteLink,
        title,
        note_publish_time AS notePublishTime,
        note_publish_ts AS notePublishTs,
        note_type AS noteType,
        read_num AS readNum,
        like_num AS likeNum,
        fav_num AS favNum,
        cmt_num AS cmtNum,
        cover_image AS coverImage,
        video_url AS videoUrl,
        video_duration AS videoDuration,
        user_id AS userId,
        nick_name AS nickName,
        user_avatar AS avatar,
        fans_num AS fansNum
      FROM xhs_notes
      ${sql}
      ORDER BY note_publish_ts DESC, id DESC
    `)
    .all(params);
}

