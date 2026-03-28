import { getQueryHistoryDetail, listQueryHistory } from "../../lib/query-history-store";

function asText(input, fallback = "") {
  const value = `${input || ""}`.trim();
  return value || fallback;
}

function asInt(input, fallback = 0) {
  const n = Number(input);
  if (!Number.isFinite(n)) return fallback;
  return Math.floor(n);
}

export default function handler(req, res) {
  if (req.method !== "GET") {
    return res.status(405).json({ code: 405, msg: "Method Not Allowed", data: null });
  }

  try {
    const id = asInt(req.query?.id, 0);
    if (id > 0) {
      const detail = getQueryHistoryDetail(id);
      if (!detail) {
        return res.status(404).json({ code: 404, msg: "历史记录不存在", data: null });
      }
      return res.status(200).json({ code: 0, msg: "ok", data: detail });
    }

    const platform = asText(req.query?.platform);
    const queryStatus = asText(req.query?.status);
    const categoryId = asText(req.query?.category_id);
    const days = asInt(req.query?.days, 30);
    const limit = asInt(req.query?.limit, 100);
    const list = listQueryHistory({
      platform,
      queryStatus,
      categoryId,
      days,
      limit
    });

    return res.status(200).json({
      code: 0,
      msg: "ok",
      data: {
        list,
        total: list.length
      }
    });
  } catch (error) {
    return res.status(500).json({
      code: 500,
      msg: error?.message || "服务异常",
      data: null
    });
  }
}
