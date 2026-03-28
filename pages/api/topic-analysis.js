import { runDailyTopicAnalysis, runKeywordTopicAnalysis } from "../../lib/topic-analysis-engine";
import {
  getDailyTopicReportById,
  getTodayAndYesterday,
  listDailyTopicReports
} from "../../lib/topic-analysis-store";

function asText(input, fallback = "") {
  const value = `${input || ""}`.trim();
  return value || fallback;
}

function asInt(input, fallback = 0) {
  const n = Number(input);
  if (!Number.isFinite(n)) return fallback;
  return Math.floor(n);
}

function asBool(input, fallback = false) {
  if (typeof input === "boolean") return input;
  const value = `${input || ""}`.trim().toLowerCase();
  if (value === "true" || value === "1") return true;
  if (value === "false" || value === "0") return false;
  return fallback;
}

export default async function handler(req, res) {
  try {
    if (req.method === "GET") {
      const id = asInt(req.query?.id, 0);
      if (id > 0) {
        const detail = getDailyTopicReportById(id);
        if (!detail) {
          return res.status(404).json({ code: 404, msg: "报告不存在", data: null });
        }
        return res.status(200).json({ code: 0, msg: "ok", data: detail });
      }

      const list = listDailyTopicReports({
        categoryId: asText(req.query?.category_id),
        platform: asText(req.query?.platform),
        keyword: asText(req.query?.keyword),
        days: asInt(req.query?.days, 30),
        limit: asInt(req.query?.limit, 120)
      });
      return res.status(200).json({
        code: 0,
        msg: "ok",
        data: { list, total: list.length }
      });
    }

    if (req.method === "POST") {
      const action = asText(req.body?.action, "run-daily");
      if (action === "run-keyword") {
        const { yesterdayStr } = getTodayAndYesterday();
        const result = await runKeywordTopicAnalysis({
          reportDate: asText(req.body?.report_date, yesterdayStr),
          categoryId: asText(req.body?.category_id),
          platform: asText(req.body?.platform),
          keyword: asText(req.body?.keyword),
          triggerMode: "manual",
          force: asBool(req.body?.force, true)
        });
        return res.status(200).json({ code: 0, msg: "ok", data: result });
      }

      if (action === "run-daily") {
        const { yesterdayStr } = getTodayAndYesterday();
        const result = await runDailyTopicAnalysis({
          categoryId: asText(req.body?.category_id),
          targetDate: asText(req.body?.target_date, yesterdayStr),
          triggerMode: "manual",
          force: asBool(req.body?.force, false)
        });
        return res.status(200).json({ code: 0, msg: "ok", data: result });
      }

      return res.status(400).json({ code: 400, msg: "不支持的 action", data: null });
    }

    return res.status(405).json({ code: 405, msg: "Method Not Allowed", data: null });
  } catch (error) {
    return res.status(500).json({
      code: 500,
      msg: error?.message || "服务异常",
      data: null
    });
  }
}
