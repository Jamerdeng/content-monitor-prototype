import { queryXhsNotes, upsertXhsNotes } from "../../lib/xhs-store";
import { recordQueryHistory } from "../../lib/query-history-store";

const API_URL = "https://cn8n.com/p2/xhs/search_note_web";
const RETRY_DELAYS_MS = [10_000, 30_000, 60_000];

function toPositiveInt(input, fallback) {
  const n = Number(input);
  if (!Number.isFinite(n) || n <= 0) return fallback;
  return Math.floor(n);
}

function asText(input, fallback = "") {
  const text = `${input || ""}`.trim();
  return text || fallback;
}

function resolvePeriodDays(noteTime) {
  if (noteTime === "one_day") return 1;
  if (noteTime === "one_week") return 7;
  if (noteTime === "half_year") return 180;
  return 30;
}

function sleep(ms) {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

function toXhsHeat(note) {
  const read = Number(note?.readNum || 0);
  const like = Number(note?.likeNum || 0);
  const fav = Number(note?.favNum || 0);
  const cmt = Number(note?.cmtNum || 0);
  return Math.max(0, read + like * 3 + fav * 4 + cmt * 6);
}

function buildXhsTopics(list, keyword) {
  return [...list]
    .sort((a, b) => toXhsHeat(b) - toXhsHeat(a))
    .slice(0, 3)
    .map((item) => ({
      topic_title: item?.title || `${keyword} 热门笔记选题`,
      topic_brief: `来自${item?.nickName || "小红书作者"}，阅读${item?.readNum || 0}、点赞${item?.likeNum || 0}、收藏${item?.favNum || 0}。`,
      burst_point: `内容形式以${item?.noteType === 2 ? "视频" : "图文"}为主，标题关注“${(item?.title || "").slice(0, 16)}”。`,
      growth_point: "建议结合评论高频问题做二次选题并加模板化输出。",
      heat: toXhsHeat(item),
      source_title: item?.title || "",
      source_url: item?.noteLink || ""
    }));
}

function buildXhsResultItems(list) {
  return list.map((item) => ({
    content_id: item?.noteId || item?.noteLink || "",
    content_title: item?.title || "",
    content_url: item?.noteLink || "",
    source_name: item?.nickName || "",
    publish_time: item?.notePublishTime || "",
    heat: toXhsHeat(item),
    metric_1_label: "阅读",
    metric_1_value: Number(item?.readNum || 0),
    metric_2_label: "点赞",
    metric_2_value: Number(item?.likeNum || 0),
    metric_3_label: "收藏",
    metric_3_value: Number(item?.favNum || 0),
    cover_image: item?.coverImage || item?.avatar || "",
    raw_json: item
  }));
}

async function fetchXhsWithRetry({ token, body }) {
  let lastPayload = { code: 500, msg: "上游请求失败", data: { data: [] } };
  let lastUpstreamStatus = "ERR";
  let retryCount = 0;

  for (let attempt = 0; attempt <= RETRY_DELAYS_MS.length; attempt += 1) {
    try {
      const upstreamRes = await fetch(API_URL, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
          "User-Agent": "Mozilla/5.0 (Codex XHS Client)"
        },
        body: JSON.stringify(body)
      });

      lastUpstreamStatus = upstreamRes.status;
      const text = await upstreamRes.text();
      let payload = {};
      try {
        payload = JSON.parse(text);
      } catch {
        payload = { code: 502, msg: "上游返回非 JSON", data: { data: [] } };
      }

      lastPayload = payload;
      const unstable = Number(payload?.code) === 1001;
      if (unstable && attempt < RETRY_DELAYS_MS.length) {
        retryCount += 1;
        await sleep(RETRY_DELAYS_MS[attempt]);
        continue;
      }

      return {
        payload,
        upstreamStatus: upstreamRes.status,
        retryCount,
        attempts: attempt + 1
      };
    } catch (error) {
      lastPayload = {
        code: 500,
        msg: error?.message || "上游请求失败",
        data: { data: [] }
      };
      if (attempt < RETRY_DELAYS_MS.length) {
        retryCount += 1;
        await sleep(RETRY_DELAYS_MS[attempt]);
        continue;
      }
    }
  }

  return {
    payload: lastPayload,
    upstreamStatus: lastUpstreamStatus,
    retryCount,
    attempts: RETRY_DELAYS_MS.length + 1
  };
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ code: 405, msg: "Method Not Allowed", data: { data: [] } });
  }

  try {
    const categoryId = asText(req.body?.category_id);
    const fetchMode = req.body?.fetch_mode === "cache" ? "cache" : "remote";
    const keyword = asText(req.body?.keyword, "人民日报");
    const page = toPositiveInt(req.body?.page, 1);
    const sort = asText(req.body?.sort);
    const noteType = asText(req.body?.note_type);
    const noteTime = asText(req.body?.note_time);
    const noteRange = asText(req.body?.note_range);
    const token = process.env.MONITOR_BEARER_TOKEN;
    if (!token) {
      return res.status(500).json({
        code: 500,
        msg: "缺少 MONITOR_BEARER_TOKEN 环境变量",
        data: { data: [] }
      });
    }
    const periodDays = resolvePeriodDays(noteTime);

    if (fetchMode === "cache") {
      const cachedRows = queryXhsNotes({
        categoryId,
        keyword,
        periodDays
      });
      return res.status(200).json({
        code: 0,
        msg: "ok",
        data: {
          _type: "cache",
          balance: 0,
          cost: 0,
          data: cachedRows,
          has_more: false,
          total: cachedRows.length
        },
        upstreamStatus: "CACHE"
      });
    }

    const remoteBody = {
      keyword,
      page,
      sort,
      note_type: noteType,
      note_time: noteTime,
      note_range: noteRange
    };
    const retryResult = await fetchXhsWithRetry({
      token,
      body: remoteBody
    });
    let payload = retryResult.payload;

    const upstreamList = Array.isArray(payload?.data?.data) ? payload.data.data : [];
    if (upstreamList.length > 0) {
      upsertXhsNotes({
        categoryId,
        keyword,
        notes: upstreamList
      });
    }

    const cachedRows = queryXhsNotes({
      categoryId,
      keyword,
      periodDays
    });

    payload.data = {
      ...(payload.data || {}),
      data: cachedRows,
      total: cachedRows.length,
      has_more: false
    };

    if (typeof payload?.msg !== "string") {
      payload.msg = payload?.message || "请求失败";
    }

    const statusCode =
      Number(retryResult.upstreamStatus) >= 200 && Number(retryResult.upstreamStatus) < 600
        ? Number(retryResult.upstreamStatus)
        : 200;

    if (fetchMode === "remote") {
      const apiCode = Number(payload?.code);
      const success = Number.isFinite(apiCode) ? apiCode === 0 : true;
      recordQueryHistory({
        platform: "小红书",
        categoryId,
        keyword,
        fetchMode,
        queryStatus: success ? "success" : "failed",
        statusCode: Number.isFinite(apiCode) ? apiCode : 0,
        statusText: payload?.msg || payload?.message || "",
        upstreamStatus: `${retryResult.upstreamStatus}`,
        retryCount: retryResult.retryCount,
        attempts: retryResult.attempts,
        resultCount: cachedRows.length,
        requestPayload: remoteBody,
        topics: buildXhsTopics(cachedRows, keyword),
        resultItems: buildXhsResultItems(cachedRows)
      });
    }

    return res.status(statusCode).json({
      ...payload,
      upstreamStatus: retryResult.upstreamStatus,
      retryMeta: {
        retryCount: retryResult.retryCount,
        attempts: retryResult.attempts,
        retryPlanSeconds: RETRY_DELAYS_MS.map((ms) => ms / 1000)
      }
    });
  } catch (error) {
    return res.status(500).json({
      code: 500,
      msg: error?.message || "服务异常",
      data: { data: [] }
    });
  }
}
