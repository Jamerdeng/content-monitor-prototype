import { callSiliconflowJson } from "./siliconflow-client";
import {
  getDailyTopicReportByKey,
  getTodayAndYesterday,
  hasSuccessfulDailyRun,
  listKeywordGroupsForDay,
  listTopItemsForGroup,
  markDailyRun,
  upsertDailyTopicReport
} from "./topic-analysis-store";

function asInt(input, fallback = 0) {
  const n = Number(input);
  if (!Number.isFinite(n)) return fallback;
  return Math.floor(n);
}

function asText(input, fallback = "") {
  const text = `${input || ""}`.trim();
  return text || fallback;
}

function normalizeText(input, maxLen = 260) {
  const text = `${input || ""}`.replace(/\s+/g, " ").trim();
  if (!text) return "";
  if (text.length <= maxLen) return text;
  return `${text.slice(0, maxLen)}...`;
}

function toSourceExcerpt(item) {
  const raw = item?.raw || {};
  const fromWechat = normalizeText(raw?.content || "");
  if (fromWechat) return fromWechat;
  const fromXhs = normalizeText(raw?.noteInfo?.desc || "");
  if (fromXhs) return fromXhs;
  return normalizeText(item?.contentTitle || "");
}

function buildArticleInput(items) {
  return items.map((item, idx) => ({
    rank: idx + 1,
    content_id: item.contentId || `${item.id}`,
    title: normalizeText(item.contentTitle, 180),
    source: item.sourceName || "",
    publish_time: item.publishTime || "",
    url: item.contentUrl || "",
    heat: asInt(item.heat, 0),
    metrics: [
      `${item.metric1Label || "指标1"}:${asInt(item.metric1Value, 0)}`,
      `${item.metric2Label || "指标2"}:${asInt(item.metric2Value, 0)}`,
      `${item.metric3Label || "指标3"}:${asInt(item.metric3Value, 0)}`
    ],
    excerpt: toSourceExcerpt(item)
  }));
}

function fallbackBriefs(articleInput) {
  return articleInput.map((item) => ({
    content_id: item.content_id,
    title: item.title,
    summary: `该内容来自${item.source || "未知来源"}，热度 ${item.heat}。`,
    source_url: item.url || "",
    publish_time: item.publish_time || "",
    heat: item.heat,
    key_info: [`发布时间：${item.publish_time || "-"}`, `热度：${item.heat}`],
    keywords: [item.title.split(" ").slice(0, 2).join(" ").trim()].filter(Boolean),
    highlights: [`标题聚焦：${normalizeText(item.title, 28)}`]
  }));
}

function ensureArray(input) {
  return Array.isArray(input) ? input : [];
}

function normalizeBriefs(rawBriefs, articleInput) {
  const fallback = fallbackBriefs(articleInput);
  if (!Array.isArray(rawBriefs) || rawBriefs.length === 0) return fallback;

  const briefById = new Map();
  for (const item of rawBriefs) {
    const id = asText(item?.content_id);
    if (!id) continue;
    briefById.set(id, item);
  }

  return articleInput.map((source) => {
    const found = briefById.get(source.content_id);
    if (!found) {
      return fallback.find((x) => x.content_id === source.content_id) || fallback[0];
    }
    return {
      content_id: source.content_id,
      title: asText(found.title, source.title),
      summary: asText(found.summary, `该内容热度 ${source.heat}，建议作为样本参考。`),
      source_url: asText(found.source_url, source.url),
      publish_time: asText(found.publish_time, source.publish_time),
      heat: asInt(found.heat, source.heat),
      key_info: ensureArray(found.key_info).map((x) => asText(x)).filter(Boolean).slice(0, 6),
      keywords: ensureArray(found.keywords).map((x) => asText(x)).filter(Boolean).slice(0, 8),
      highlights: ensureArray(found.highlights).map((x) => asText(x)).filter(Boolean).slice(0, 6)
    };
  });
}

function uniqueByKey(items, getKey) {
  const seen = new Set();
  const out = [];
  for (const item of items) {
    const key = getKey(item);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    out.push(item);
  }
  return out;
}

function buildFallbackSelectedArticles(briefs, targetCount) {
  return briefs.slice(0, targetCount).map((item) => ({
    content_id: item.content_id,
    title: item.title,
    summary: item.summary,
    why_selected: `热度 ${item.heat}，且与关键词相关度较高。`,
    source_url: item.source_url || "",
    publish_time: item.publish_time || "",
    heat: asInt(item.heat, 0),
    key_info: ensureArray(item.key_info).slice(0, 6),
    keywords: ensureArray(item.keywords).slice(0, 8),
    highlights: ensureArray(item.highlights).slice(0, 6)
  }));
}

function normalizeSelectedArticles(rawSelected, briefs, targetCount) {
  const briefMap = new Map(briefs.map((item) => [asText(item.content_id), item]));
  const selected = ensureArray(rawSelected)
    .map((item) => {
      const contentId = asText(item?.content_id || item?.contentId);
      const base = briefMap.get(contentId);
      if (!base) return null;
      return {
        content_id: contentId,
        title: asText(item?.title, base.title),
        summary: asText(item?.summary, base.summary),
        why_selected: asText(item?.why_selected || item?.whySelected, `热度 ${base.heat}，并且信息密度较高。`),
        source_url: asText(item?.source_url || item?.sourceUrl, base.source_url || ""),
        publish_time: asText(item?.publish_time || item?.publishTime, base.publish_time || ""),
        heat: asInt(item?.heat, asInt(base.heat, 0)),
        key_info: ensureArray(item?.key_info || item?.keyInfo).map((x) => asText(x)).filter(Boolean).slice(0, 6),
        keywords: ensureArray(item?.keywords).map((x) => asText(x)).filter(Boolean).slice(0, 8),
        highlights: ensureArray(item?.highlights).map((x) => asText(x)).filter(Boolean).slice(0, 6)
      };
    })
    .filter(Boolean);

  const dedupSelected = uniqueByKey(selected, (item) => asText(item.content_id)).slice(0, targetCount);
  if (dedupSelected.length >= targetCount) return dedupSelected;

  const fallback = buildFallbackSelectedArticles(briefs, targetCount);
  const merged = uniqueByKey([...dedupSelected, ...fallback], (item) => asText(item.content_id));
  return merged.slice(0, targetCount);
}

function buildFallbackInsights(selectedArticles, keyword, targetCount) {
  const topics = selectedArticles.slice(0, targetCount).map((item, idx) => ({
    direction_title: `${keyword} 方向 ${idx + 1}：${normalizeText(item.title, 18)}`,
    topic_brief: item.summary,
    why_now: "近期样本热度靠前，且用户关注点集中，适合快速验证。",
    key_terms: ensureArray(item.keywords).slice(0, 5),
    highlights: ensureArray(item.highlights).slice(0, 4),
    content_approach: ["做案例拆解", "给可执行清单", "加入对比数据"],
    evidence_refs: [{ content_id: item.content_id, title: item.title, reason: asText(item.why_selected) }],
    priority_score: Math.max(60, 92 - idx * 6)
  }));

  return {
    report_title: `${keyword} 选题洞察报告`,
    overview: `基于候选样本提炼，共形成 ${topics.length} 条结构化选题方向。`,
    hot_keywords: [keyword, "实操", "案例", "增长"],
    insights: topics.slice(0, targetCount)
  };
}

function normalizeInsights(raw, keyword, targetCount, selectedArticles) {
  const source = raw && typeof raw === "object" ? raw : {};
  const selectedIdSet = new Set(selectedArticles.map((item) => asText(item.content_id)).filter(Boolean));
  const insights = uniqueByKey(
    ensureArray(source.insights)
      .map((item) => ({
        direction_title: asText(item?.direction_title || item?.directionTitle),
        topic_brief: asText(item?.topic_brief || item?.topicBrief),
        why_now: asText(item?.why_now || item?.whyNow),
        key_terms: ensureArray(item?.key_terms || item?.keyTerms).map((x) => asText(x)).filter(Boolean).slice(0, 10),
        highlights: ensureArray(item?.highlights).map((x) => asText(x)).filter(Boolean).slice(0, 8),
        content_approach: ensureArray(item?.content_approach || item?.contentApproach)
          .map((x) => asText(x))
          .filter(Boolean)
          .slice(0, 8),
        evidence_refs: ensureArray(item?.evidence_refs || item?.evidenceRefs)
          .map((e) => ({
            content_id: asText(e?.content_id || e?.contentId),
            title: asText(e?.title),
            reason: asText(e?.reason)
          }))
          .filter((e) => e.content_id || e.title),
        priority_score: Math.max(0, Math.min(100, asInt(item?.priority_score || item?.priorityScore, 70)))
      }))
      .filter((x) => x.direction_title || x.topic_brief)
      .map((item) => {
        const filteredEvidence = ensureArray(item.evidence_refs).filter((e) => selectedIdSet.has(asText(e.content_id)));
        return {
          ...item,
          evidence_refs: filteredEvidence.length > 0 ? filteredEvidence : item.evidence_refs
        };
      }),
    (item) => asText(item.direction_title) || asText(item.topic_brief)
  ).slice(0, targetCount);

  if (insights.length >= targetCount) {
    return {
      report_title: asText(source.report_title || source.reportTitle, `${keyword} 选题洞察报告`),
      overview: asText(source.overview, `基于样本形成 ${insights.length} 条选题洞察。`),
      hot_keywords: ensureArray(source.hot_keywords || source.hotKeywords)
        .map((x) => asText(x))
        .filter(Boolean)
        .slice(0, 12),
      insights
    };
  }

  const fallback = buildFallbackInsights(selectedArticles, keyword, targetCount);
  const mergedInsights = uniqueByKey([...insights, ...fallback.insights], (item) =>
    asText(item.direction_title) || asText(item.topic_brief)
  ).slice(0, targetCount);

  return {
    report_title: asText(source.report_title || source.reportTitle, fallback.report_title),
    overview: asText(source.overview, fallback.overview),
    hot_keywords: ensureArray(source.hot_keywords || source.hotKeywords)
      .map((x) => asText(x))
      .filter(Boolean)
      .slice(0, 12),
    insights: mergedInsights
  };
}

function toLegacyTopics(insights, itemMapById) {
  return insights.slice(0, 3).map((insight) => {
    const evidence = ensureArray(insight.evidence_refs)[0] || {};
    const mapped = evidence?.content_id ? itemMapById.get(evidence.content_id) : null;
    return {
      topic_title: asText(insight.direction_title),
      topic_brief: `${asText(insight.topic_brief)} 为什么做：${asText(insight.why_now)}`.trim(),
      burst_point: ensureArray(insight.highlights).slice(0, 2).join("；"),
      growth_point: ensureArray(insight.content_approach).slice(0, 2).join("；"),
      heat: asInt(insight.priority_score, 70),
      source_title: asText(evidence?.title, asText(mapped?.contentTitle)),
      source_url: asText(mapped?.contentUrl)
    };
  });
}

async function generateBriefsWithModel(articleInput, platform, keyword) {
  const systemPrompt =
    "你是内容策略分析师。请把输入文章做结构化摘录，并且只返回 JSON，不要输出任何解释。";
  const userPrompt = `
请分析以下 ${platform} 平台关于关键词「${keyword}」的热门内容，返回 JSON：
{
  "article_briefs": [
    {
      "content_id": "string",
      "title": "string",
      "summary": "50-120字摘要",
      "key_info": ["关键信息1","关键信息2"],
      "keywords": ["关键词1","关键词2"],
      "highlights": ["亮点1","亮点2"]
    }
  ]
}

注意：
1) article_briefs 必须覆盖输入中的每一条 content_id。
2) 保持中文输出。
3) 只能返回 JSON。

输入样本：
${JSON.stringify(articleInput, null, 2)}
  `.trim();

  return callSiliconflowJson({
    systemPrompt,
    userPrompt,
    temperature: 0.2,
    maxTokens: 5000,
    retries: 2
  });
}

async function generateInsightsWithModel(briefs, platform, keyword, targetCount) {
  const systemPrompt =
    "你是资深内容总监。你会基于结构化文章摘要生成可执行的选题洞察。请严格返回 JSON。";
  const userPrompt = `
请基于以下文章结构化摘要，为关键词「${keyword}」（平台：${platform}）产出选题洞察。
你会先从候选摘要中选出最适合做选题分析的 ${targetCount} 篇样本，再输出 ${targetCount} 条延展选题。
必须返回如下 JSON：
{
  "report_title": "string",
  "overview": "string",
  "hot_keywords": ["词1","词2"],
  "selected_articles": [
    {
      "content_id": "string",
      "title": "string",
      "summary": "string",
      "why_selected": "string",
      "source_url": "string",
      "publish_time": "string",
      "heat": 0,
      "key_info": ["信息1","信息2"],
      "keywords": ["词1","词2"],
      "highlights": ["亮点1","亮点2"]
    }
  ],
  "insights": [
    {
      "direction_title": "方向标题",
      "topic_brief": "选题简介（含该题材价值）",
      "why_now": "为什么现在做",
      "key_terms": ["关键词A","关键词B"],
      "highlights": ["亮点A","亮点B"],
      "content_approach": ["内容打法A","内容打法B"],
      "evidence_refs": [{"content_id":"id","title":"标题","reason":"依据"}],
      "priority_score": 0-100
    }
  ]
}

要求：
1) selected_articles 必须严格为 ${targetCount} 条，且 content_id 不可重复。
2) insights 必须严格为 ${targetCount} 条，且方向不重复。
3) 每条 insights 都要有 evidence_refs，且 evidence_refs 的 content_id 必须来自 selected_articles。
4) 仅返回 JSON。

摘要输入：
${JSON.stringify(briefs, null, 2)}
  `.trim();

  return callSiliconflowJson({
    systemPrompt,
    userPrompt,
    temperature: 0.3,
    maxTokens: 6000,
    retries: 2
  });
}

export async function runKeywordTopicAnalysis({
  reportDate,
  categoryId = "",
  platform,
  keyword,
  triggerMode = "manual",
  force = false
}) {
  const safeReportDate = asText(reportDate);
  const safeCategoryId = asText(categoryId);
  const safePlatform = asText(platform);
  const safeKeyword = asText(keyword);
  if (!safeReportDate || !safePlatform || !safeKeyword) {
    throw new Error("缺少 reportDate/platform/keyword 参数");
  }

  const existing = getDailyTopicReportByKey({
    reportDate: safeReportDate,
    categoryId: safeCategoryId,
    platform: safePlatform,
    keyword: safeKeyword
  });
  if (existing && !force) {
    return { skipped: true, report: existing };
  }

  const candidateItems = listTopItemsForGroup({
    reportDate: safeReportDate,
    categoryId: safeCategoryId,
    platform: safePlatform,
    keyword: safeKeyword,
    limit: 10
  });

  if (candidateItems.length === 0) {
    const report = upsertDailyTopicReport({
      reportDate: safeReportDate,
      categoryId: safeCategoryId,
      platform: safePlatform,
      keyword: safeKeyword,
      status: "skipped",
      triggerMode,
      model: process.env.SILICONFLOW_MODEL || "Pro/zai-org/GLM-5",
      sourceItemCount: 0,
      topItemCount: 0,
      overview: "该日期下该关键词无可分析数据，已跳过。",
      hotKeywords: [],
      articleBriefs: [],
      insights: [],
      phase1Raw: {},
      phase2Raw: {},
      errorText: ""
    });
    return { skipped: true, report };
  }

  const articleInput = buildArticleInput(candidateItems);
  const itemMapById = new Map(candidateItems.map((item) => [asText(item.contentId), item]));
  const targetCount = Math.min(3, articleInput.length);

  let phase1 = null;
  let phase2 = null;
  let normalizedBriefs = [];
  let selectedArticles = [];
  let normalizedInsightBundle = null;
  let errorText = "";

  try {
    phase1 = await generateBriefsWithModel(articleInput, safePlatform, safeKeyword);
    normalizedBriefs = normalizeBriefs(phase1?.json?.article_briefs, articleInput);
    phase2 = await generateInsightsWithModel(normalizedBriefs, safePlatform, safeKeyword, targetCount);
    selectedArticles = normalizeSelectedArticles(phase2?.json?.selected_articles, normalizedBriefs, targetCount);
    normalizedInsightBundle = normalizeInsights(phase2?.json, safeKeyword, targetCount, selectedArticles);
  } catch (error) {
    errorText = asText(error?.message, "AI 分析失败");
    normalizedBriefs = normalizeBriefs([], articleInput);
    selectedArticles = buildFallbackSelectedArticles(normalizedBriefs, targetCount);
    normalizedInsightBundle = buildFallbackInsights(selectedArticles, safeKeyword, targetCount);
  }

  const report = upsertDailyTopicReport({
    reportDate: safeReportDate,
    categoryId: safeCategoryId,
    platform: safePlatform,
    keyword: safeKeyword,
    status: errorText ? "degraded" : "success",
    triggerMode,
    model: process.env.SILICONFLOW_MODEL || "Pro/zai-org/GLM-5",
    sourceItemCount: candidateItems.length,
    topItemCount: selectedArticles.length,
    overview: normalizedInsightBundle.overview,
    hotKeywords: normalizedInsightBundle.hot_keywords,
    articleBriefs: selectedArticles,
    insights: normalizedInsightBundle.insights,
    phase1Raw: {
      ...(phase1?.json || {}),
      top_items: articleInput
    },
    phase2Raw: {
      ...(phase2?.json || {}),
      normalized: normalizedInsightBundle
    },
    errorText
  });

  return {
    skipped: false,
    report,
    legacyTopics: toLegacyTopics(normalizedInsightBundle.insights, itemMapById)
  };
}

export async function runDailyTopicAnalysis({
  categoryId = "",
  targetDate = "",
  triggerMode = "manual",
  force = false
}) {
  const { todayStr, yesterdayStr } = getTodayAndYesterday();
  const safeTargetDate = asText(targetDate, yesterdayStr);
  const safeCategoryId = asText(categoryId);

  if (triggerMode === "scheduled" && !force && hasSuccessfulDailyRun(todayStr)) {
    return {
      runDate: todayStr,
      targetDate: safeTargetDate,
      skipped: true,
      totalGroups: 0,
      analyzedGroups: 0,
      skippedGroups: 0,
      reports: []
    };
  }

  const groups = listKeywordGroupsForDay({
    reportDate: safeTargetDate,
    categoryId: safeCategoryId
  });

  if (groups.length === 0) {
    markDailyRun({
      runDate: todayStr,
      targetDate: safeTargetDate,
      status: "success",
      totalGroups: 0,
      analyzedGroups: 0,
      skippedGroups: 0,
      errorText: ""
    });
    return {
      runDate: todayStr,
      targetDate: safeTargetDate,
      skipped: true,
      totalGroups: 0,
      analyzedGroups: 0,
      skippedGroups: 0,
      reports: []
    };
  }

  const reports = [];
  let analyzedGroups = 0;
  let skippedGroups = 0;
  let failCount = 0;

  for (const group of groups) {
    try {
      const result = await runKeywordTopicAnalysis({
        reportDate: safeTargetDate,
        categoryId: group.categoryId,
        platform: group.platform,
        keyword: group.keyword,
        triggerMode,
        force
      });
      if (result?.report) reports.push(result.report);
      if (result?.skipped) skippedGroups += 1;
      else analyzedGroups += 1;
    } catch (error) {
      failCount += 1;
      upsertDailyTopicReport({
        reportDate: safeTargetDate,
        categoryId: group.categoryId,
        platform: group.platform,
        keyword: group.keyword,
        status: "failed",
        triggerMode,
        model: process.env.SILICONFLOW_MODEL || "Pro/zai-org/GLM-5",
        sourceItemCount: group.itemCount,
        topItemCount: 0,
        overview: "",
        hotKeywords: [],
        articleBriefs: [],
        insights: [],
        phase1Raw: {},
        phase2Raw: {},
        errorText: asText(error?.message, "分析失败")
      });
    }
  }

  markDailyRun({
    runDate: todayStr,
    targetDate: safeTargetDate,
    status: failCount > 0 ? "degraded" : "success",
    totalGroups: groups.length,
    analyzedGroups,
    skippedGroups,
    errorText: failCount > 0 ? `失败 ${failCount} 组` : ""
  });

  return {
    runDate: todayStr,
    targetDate: safeTargetDate,
    skipped: false,
    totalGroups: groups.length,
    analyzedGroups,
    skippedGroups,
    failCount,
    reports
  };
}
