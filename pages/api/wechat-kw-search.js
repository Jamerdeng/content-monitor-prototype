import { queryWechatArticles, upsertWechatArticles } from "../../lib/wechat-store";
import { recordQueryHistory } from "../../lib/query-history-store";
const API_URL = "https://cn8n.com/p4/fbmain/monitor/v3/kw_search";

function toPositiveInt(value, fallback) {
  const n = Number(value);
  if (!Number.isFinite(n) || n <= 0) return fallback;
  return Math.floor(n);
}

function toIntInRange(value, fallback, min, max) {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  const rounded = Math.floor(n);
  if (rounded < min || rounded > max) return fallback;
  return rounded;
}

function toWechatHeat(article) {
  const read = Number(article?.read || 0);
  const praise = Number(article?.praise || 0);
  const looking = Number(article?.looking || 0);
  return Math.max(0, read + praise * 3 + looking * 5);
}

function buildWechatTopics(list, keyword) {
  return [...list]
    .sort((a, b) => toWechatHeat(b) - toWechatHeat(a))
    .slice(0, 3)
    .map((item) => ({
      topic_title: item?.title || `${keyword} 热门选题`,
      topic_brief: `来自${item?.wx_name || "公众号"}，阅读${item?.read || 0}、点赞${item?.praise || 0}、在看${item?.looking || 0}。`,
      burst_point: `高热度来源于“${(item?.title || "").slice(0, 18)}”方向。`,
      growth_point: "建议延展为系列化复盘与模板化选题。",
      heat: toWechatHeat(item),
      source_title: item?.title || "",
      source_url: item?.url || item?.short_link || ""
    }));
}

function buildWechatResultItems(list) {
  return list.map((item) => ({
    content_id: item?.short_link || item?.url || "",
    content_title: item?.title || "",
    content_url: item?.url || item?.short_link || "",
    source_name: item?.wx_name || "",
    publish_time: item?.publish_time_str || item?.update_time_str || "",
    heat: toWechatHeat(item),
    metric_1_label: "阅读",
    metric_1_value: Number(item?.read || 0),
    metric_2_label: "点赞",
    metric_2_value: Number(item?.praise || 0),
    metric_3_label: "在看",
    metric_3_value: Number(item?.looking || 0),
    cover_image: item?.avatar || "",
    raw_json: item
  }));
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ code: 405, msg: "Method Not Allowed", data: { data: [] } });
  }

  try {
    const kw = (req.body?.kw || "人民日报").trim() || "人民日报";
    const categoryId = `${req.body?.category_id || ""}`.trim();
    const fetchMode = req.body?.fetch_mode === "cache" ? "cache" : "remote";
    const sortType = toIntInRange(req.body?.sort_type, 1, 1, 2);
    const mode = toIntInRange(req.body?.mode, 1, 1, 3);
    const periodCap = mode === 2 ? 30 : 720;
    const period = toIntInRange(req.body?.period, 7, 1, periodCap);
    const page = toPositiveInt(req.body?.page, 1);
    const anyKw = typeof req.body?.any_kw === "string" ? req.body.any_kw : "";
    const exKw = typeof req.body?.ex_kw === "string" ? req.body.ex_kw : "";
    const verifycode = typeof req.body?.verifycode === "string" ? req.body.verifycode : "";
    const type = toPositiveInt(req.body?.type, 1);
    const token = process.env.MONITOR_BEARER_TOKEN;
    if (!token) {
      return res.status(500).json({
        code: 500,
        msg: "缺少 MONITOR_BEARER_TOKEN 环境变量",
        data: { data: [] }
      });
    }

    if (fetchMode === "cache") {
      const cachedRows = queryWechatArticles({
        categoryId,
        kw,
        period
      });
      return res.status(200).json({
        code: 0,
        msg: "ok",
        requestId: `cache-${Date.now()}`,
        data: {
          data: cachedRows,
          total: cachedRows.length,
          total_page: 1,
          page: 1,
          data_number: cachedRows.length
        },
        upstreamStatus: "CACHE"
      });
    }

    const upstreamRes = await fetch(API_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
        "User-Agent": "Mozilla/5.0 (Codex Monitor Client)"
      },
      body: JSON.stringify({
        kw,
        sort_type: sortType,
        mode,
        period,
        page,
        any_kw: anyKw,
        ex_kw: exKw,
        verifycode,
        type
      })
    });

    const text = await upstreamRes.text();
    let payload = {};
    try {
      payload = JSON.parse(text);
    } catch {
      payload = { code: 502, msg: "上游返回非 JSON", raw: text, data: { data: [] } };
    }

    if (typeof payload.msg !== "string") {
      payload.msg = payload.message || "请求失败";
    }
    if (!payload.data) {
      payload.data = { data: [], total: 0, total_page: 0, page };
    }

    const upstreamList = Array.isArray(payload?.data?.data) ? payload.data.data : [];
    if (upstreamList.length > 0) {
      upsertWechatArticles({
        categoryId,
        kw,
        articles: upstreamList
      });
    }

    const cachedRows = queryWechatArticles({
      categoryId,
      kw,
      period
    });

    payload.data = {
      ...payload.data,
      data: cachedRows,
      total: cachedRows.length,
      total_page: 1,
      page: 1,
      data_number: cachedRows.length
    };

    if (fetchMode === "remote") {
      const apiCode = Number(payload?.code);
      const success = Number.isFinite(apiCode) ? apiCode === 0 : true;
      recordQueryHistory({
        platform: "公众号",
        categoryId,
        keyword: kw,
        fetchMode,
        queryStatus: success ? "success" : "failed",
        statusCode: Number.isFinite(apiCode) ? apiCode : 0,
        statusText: payload?.msg || payload?.message || "",
        upstreamStatus: `${upstreamRes.status}`,
        retryCount: 0,
        attempts: 1,
        resultCount: cachedRows.length,
        requestPayload: {
          kw,
          sort_type: sortType,
          mode,
          period,
          page,
          any_kw: anyKw,
          ex_kw: exKw,
          verifycode,
          type
        },
        topics: buildWechatTopics(cachedRows, kw),
        resultItems: buildWechatResultItems(cachedRows)
      });
    }

    return res.status(upstreamRes.ok ? 200 : upstreamRes.status).json({
      ...payload,
      upstreamStatus: upstreamRes.status
    });
  } catch (error) {
    return res.status(500).json({
      code: 500,
      msg: error?.message || "服务异常",
      data: { data: [], total: 0, total_page: 0, page: 1 }
    });
  }
}
