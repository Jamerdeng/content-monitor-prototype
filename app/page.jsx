"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import ContentCard from "./components/ContentCard";
import TimelineChart from "./components/TimelineChart";

const TABS = ["内容", "选题分析与报告", "监控设置"];
const WECHAT_PLATFORM = "公众号";
const XHS_PLATFORM = "小红书";
const QUICK_UPDATE_PLATFORMS = [WECHAT_PLATFORM, XHS_PLATFORM];

const CATEGORY_SEED = [
  {
    id: "claudecode",
    name: "ClaudeCode 的选题监控",
    desc: "聚焦开发工具与代码智能化趋势",
    settings: {
      platforms: ["抖音", "小红书", "微博", "B站"],
      keywords: ["Claude Code", "AI 编程", "AI 协作流程"],
      keywordPlatformMap: {
        "Claude Code": ["小红书", "公众号", "抖音"],
        "AI 编程": ["小红书", "公众号"],
        "AI 协作流程": ["小红书", "公众号", "微博"]
      },
      accounts: ["极客工具箱", "AI观察局", "夜猫工程师"],
      runTime: "09:00"
    },
    contents: [
      {
        id: "cc-1",
        date: "2026-03-27",
        time: "09:12",
        platform: "小红书",
        title: "ClaudeCode 一周从 0 到 1 搭建自动化内容工厂",
        author: "AI效率研究院",
        heat: 97,
        metricLabel: "收藏",
        metricValue: "5.2k",
        tags: ["协作", "效率"]
      },
      {
        id: "cc-2",
        date: "2026-03-27",
        time: "11:40",
        platform: "抖音",
        title: "5 分钟搭建 AI 代码审查流，团队提效 60%",
        author: "极客工具箱",
        heat: 96,
        metricLabel: "点赞",
        metricValue: "2.6w",
        tags: ["AI工具", "工程"]
      },
      {
        id: "cc-3",
        date: "2026-03-26",
        time: "14:20",
        platform: "微博",
        title: "Agent 协作开发到底怎么落地？",
        author: "技术胖张",
        heat: 79,
        metricLabel: "转发",
        metricValue: "1.2k",
        tags: ["协同", "流程"]
      },
      {
        id: "cc-4",
        date: "2026-03-25",
        time: "10:05",
        platform: "B站",
        title: "我用 AI 做了个可维护的前端重构流程",
        author: "产品练习生",
        heat: 91,
        metricLabel: "播放",
        metricValue: "18.4w",
        tags: ["案例", "重构"]
      },
      {
        id: "cc-5",
        date: "2026-03-24",
        time: "16:35",
        platform: "小红书",
        title: "写给运营：怎么判断一个技术选题会不会爆",
        author: "增长实验室",
        heat: 84,
        metricLabel: "评论",
        metricValue: "980",
        tags: ["选题", "增长"]
      },
      {
        id: "cc-6",
        date: "2026-03-23",
        time: "09:42",
        platform: "抖音",
        title: "10 分钟讲清 AI Coding 的 ROI 计算",
        author: "内容策略部",
        heat: 86,
        metricLabel: "点赞",
        metricValue: "1.9w",
        tags: ["ROI", "经营"]
      },
      {
        id: "cc-7",
        date: "2026-03-22",
        time: "20:01",
        platform: "B站",
        title: "从测试到上线：TDD + Agent 实操",
        author: "程序员阿北",
        heat: 93,
        metricLabel: "弹幕",
        metricValue: "3.1k",
        tags: ["TDD", "实操"]
      },
      {
        id: "cc-8",
        date: "2026-03-21",
        time: "10:28",
        platform: "微博",
        title: "AI 协作流程的 5 个常见坑",
        author: "技术胖张",
        heat: 81,
        metricLabel: "阅读",
        metricValue: "42w",
        tags: ["流程", "避坑"]
      },
      {
        id: "cc-9",
        date: "2026-03-20",
        time: "13:11",
        platform: "小红书",
        title: "运营团队如何搭建监控词库",
        author: "增长实验室",
        heat: 77,
        metricLabel: "收藏",
        metricValue: "2.1k",
        tags: ["词库", "运营"]
      },
      {
        id: "cc-10",
        date: "2026-03-19",
        time: "09:53",
        platform: "抖音",
        title: "内容日报自动化：从采集到报告",
        author: "内容策略部",
        heat: 85,
        metricLabel: "点赞",
        metricValue: "1.4w",
        tags: ["自动化", "日报"]
      }
    ],
    reports: [
      {
        date: "2026-03-27",
        teaser: "用户重点关注“降本提效 + 可落地案例”，视频型内容更易扩散。",
        summary:
          "ChatGPT 对当日 Top10 内容分析显示：实战流程、团队协作模板与可复制框架是最强需求。建议围绕“可直接拿走用”的结构输出系列内容。",
        hotspots: ["Agent 工作流", "团队协作规范", "AI 编码 ROI"],
        topics: [
          {
            title: "7 天搭建内容监控系统",
            brief: "通过真实样例展示从监控配置到日报输出的全流程。",
            reason: "用户对“从 0 到 1”的落地路径需求持续升高。",
            burst: "完整流程 + 可复制模板",
            growth: "可扩展到企业私有部署"
          },
          {
            title: "运营如何读懂 AI 热门内容信号",
            brief: "用非技术视角解读热度指标。",
            reason: "运营人群希望降低对工程同学依赖。",
            burst: "指标解释直观，立刻可用",
            growth: "可拓展为仪表盘诊断"
          }
        ]
      },
      {
        date: "2026-03-26",
        teaser: "“案例拆解”互动率高于“概念科普”。",
        summary: "案例拆解类内容占比 60%，附模板内容效果最佳。",
        hotspots: ["案例拆解", "模板下载", "AI 流程图"],
        topics: [
          {
            title: "爆款技术选题拆解模板",
            brief: "拆分结构、封面、标题、互动引导。",
            reason: "团队反复需要标准化复盘框架。",
            burst: "爆款案例对照表",
            growth: "可做行业版模板包"
          }
        ]
      },
      {
        date: "2026-03-25",
        teaser: "“效率工具 + 成本对比”类内容收藏率显著高于平均值。",
        summary: "用户正在寻找可量化收益的内容，带数据对比的内容更容易获得信任。",
        hotspots: ["效率提升", "成本对比", "落地清单"],
        topics: [
          {
            title: "AI 内容工具成本收益测算",
            brief: "提供内容团队可直接套用的测算表。",
            reason: "管理者更关注投入产出是否闭环。",
            burst: "真实业务数据",
            growth: "可延展到预算规划"
          }
        ]
      },
      {
        date: "2026-03-23",
        teaser: "协同类内容稳定增长，团队分工模板被频繁收藏。",
        summary: "热点围绕“团队协同 + 任务拆分”，流程模板内容更受欢迎。",
        hotspots: ["任务拆分", "团队协同", "执行模板"],
        topics: [
          {
            title: "内容团队 AI 协同 SOP",
            brief: "明确选题、采集、分析、复盘四个环节职责。",
            reason: "跨角色协作成本高，需要统一流程规范。",
            burst: "SOP 模板可直接套用",
            growth: "可扩展为团队培训"
          }
        ]
      },
      {
        date: "2026-03-21",
        teaser: "“实操演示 + 数据对比”依旧是互动率最稳结构。",
        summary: "含前后对比和执行步骤的视频内容表现突出。",
        hotspots: ["实操演示", "前后对比", "团队转发"],
        topics: [
          {
            title: "运营实操案例：一条内容如何优化到爆款",
            brief: "基于真实样本展示优化路径。",
            reason: "用户希望看到可借鉴的优化过程。",
            burst: "前后对比截图 + 节点拆解",
            growth: "可延展为案例库"
          }
        ]
      }
    ]
  },
  {
    id: "vibecoding",
    name: "VibeCoding 的选题监控",
    desc: "聚焦独立开发与 AI 产品验证",
    settings: {
      platforms: ["抖音", "小红书", "微博"],
      keywords: ["Vibe Coding", "独立开发", "AI 产品验证"],
      keywordPlatformMap: {
        "Vibe Coding": ["小红书", "公众号", "抖音"],
        "独立开发": ["小红书", "公众号"],
        "AI 产品验证": ["小红书", "微博"]
      },
      accounts: ["独立开发阿星", "增长黑客小队", "从0到1做产品"],
      runTime: "10:00"
    },
    contents: [
      {
        id: "vc-1",
        date: "2026-03-27",
        time: "09:30",
        platform: "抖音",
        title: "一人公司如何用 AI 一周上线 MVP",
        author: "独立开发阿星",
        heat: 90,
        metricLabel: "点赞",
        metricValue: "3.1w",
        tags: ["MVP", "验证"]
      },
      {
        id: "vc-2",
        date: "2026-03-26",
        time: "15:12",
        platform: "小红书",
        title: "3 步验证你的 AI 产品有没有人买单",
        author: "增长黑客小队",
        heat: 82,
        metricLabel: "收藏",
        metricValue: "3.8k",
        tags: ["验证", "增长"]
      }
    ],
    reports: [
      {
        date: "2026-03-27",
        teaser: "用户对“低成本试错”内容反应最积极。",
        summary: "建议强化“低门槛 + 快反馈”的内容体系。",
        hotspots: ["MVP", "快速验证", "低成本试错"],
        topics: [
          {
            title: "7 天 MVP 验证日志",
            brief: "每天一个里程碑，强调试错路径。",
            reason: "用户偏爱过程透明的内容。",
            burst: "真实失败案例",
            growth: "可转为训练营主题"
          }
        ]
      }
    ]
  }
];

const WEEK = ["周日", "周一", "周二", "周三", "周四", "周五", "周六"];

function toDateLabel(dateStr) {
  const date = new Date(`${dateStr}T00:00:00`);
  return `${dateStr.slice(5)} ${WEEK[date.getDay()]}`;
}

function getLatestDate(items) {
  if (items.length === 0) return "";
  return [...items].map((it) => it.date).sort((a, b) => (a < b ? 1 : -1))[0];
}

function toDateKey(dateObj) {
  const y = dateObj.getFullYear();
  const m = `${dateObj.getMonth() + 1}`.padStart(2, "0");
  const d = `${dateObj.getDate()}`.padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function buildContinuousDates(latestDateStr, days) {
  if (!latestDateStr) return [];
  const latest = new Date(`${latestDateStr}T00:00:00`);
  return Array.from({ length: days }, (_, idx) => {
    const d = new Date(latest);
    d.setDate(latest.getDate() - idx);
    return toDateKey(d);
  });
}

function getYesterdayDateStr() {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - 1);
  return toDateKey(d);
}

function platformIconLabel(name) {
  return (
    <span className="inline-flex items-center gap-1">
      <span className="h-4 w-4 rounded-sm bg-gray-200" />
      {name}
    </span>
  );
}

function toWechatDate(article) {
  const raw = article?.publish_time_str || article?.update_time_str || "";
  if (raw.length >= 10) return raw.slice(0, 10);

  const ts = Number(article?.publish_time || article?.update_time || 0);
  if (Number.isFinite(ts) && ts > 0) {
    return new Date(ts * 1000).toISOString().slice(0, 10);
  }
  return "";
}

function toWechatHeat(article) {
  const read = Number(article?.read || 0);
  const praise = Number(article?.praise || 0);
  const looking = Number(article?.looking || 0);
  return Math.max(0, read + praise * 3 + looking * 5);
}

function getKeywordPlatformMap(settings) {
  return settings?.keywordPlatformMap || {};
}

function getKeywordPlatforms(settings, keyword) {
  const map = getKeywordPlatformMap(settings);
  const mapped = map[keyword];
  if (Array.isArray(mapped) && mapped.length > 0) return mapped;
  return settings?.platforms || [];
}

function toXhsDate(note) {
  const raw = `${note?.notePublishTime || ""}`.trim();
  if (!raw) return "";
  const match = raw.match(/\d{4}-\d{2}-\d{2}/);
  if (match) return match[0];
  const mdMatch = raw.match(/^(\d{1,2})-(\d{1,2})$/);
  if (mdMatch) {
    const year = new Date().getFullYear();
    return `${year}-${mdMatch[1].padStart(2, "0")}-${mdMatch[2].padStart(2, "0")}`;
  }
  if (Number(note?.notePublishTs || 0) > 0) {
    return new Date(Number(note.notePublishTs) * 1000).toISOString().slice(0, 10);
  }
  return "";
}

function toXhsHeat(note) {
  const read = Number(note?.readNum || 0);
  const like = Number(note?.likeNum || 0);
  const fav = Number(note?.favNum || 0);
  const cmt = Number(note?.cmtNum || 0);
  return Math.max(0, read + like * 3 + fav * 4 + cmt * 6);
}

function formatTs(ts) {
  const n = Number(ts || 0);
  if (!Number.isFinite(n) || n <= 0) return "-";
  const date = new Date(n * 1000);
  const y = date.getFullYear();
  const m = `${date.getMonth() + 1}`.padStart(2, "0");
  const d = `${date.getDate()}`.padStart(2, "0");
  const hh = `${date.getHours()}`.padStart(2, "0");
  const mm = `${date.getMinutes()}`.padStart(2, "0");
  return `${y}-${m}-${d} ${hh}:${mm}`;
}

function toUiTopicReport(report) {
  const insights = Array.isArray(report?.insights) ? report.insights : [];
  const briefs = Array.isArray(report?.articleBriefs) ? report.articleBriefs : [];
  return {
    date: `${report?.reportDate || ""}`.slice(0, 10),
    teaser: report?.overview || `${report?.platform || ""} · ${report?.keyword || ""}`,
    summary: report?.overview || "暂无分析概览",
    model: report?.model || "",
    status: report?.status || "unknown",
    errorText: report?.errorText || "",
    analysisSource: report?.status === "success" ? "llm" : "fallback",
    sourceItemCount: Number(report?.sourceItemCount || 0),
    topItemCount: Number(report?.topItemCount || 0),
    hotspots: Array.isArray(report?.hotKeywords) ? report.hotKeywords : [],
    articleBriefs: briefs.slice(0, 3).map((item, idx) => ({
      rank: idx + 1,
      title: item?.title || `样本内容 ${idx + 1}`,
      summary: item?.summary || "",
      whySelected: item?.why_selected || item?.whySelected || "",
      publishTime: item?.publish_time || "",
      heat: Number(item?.heat || 0),
      keyInfo: Array.isArray(item?.key_info) ? item.key_info : [],
      keywords: Array.isArray(item?.keywords) ? item.keywords : [],
      highlights: Array.isArray(item?.highlights) ? item.highlights : [],
      sourceUrl: item?.source_url || ""
    })),
    topics: insights.slice(0, 3).map((item, idx) => ({
      title: item?.direction_title || item?.directionTitle || `方向 ${idx + 1}`,
      brief: item?.topic_brief || item?.topicBrief || "",
      reason: item?.why_now || item?.whyNow || "",
      burst: Array.isArray(item?.highlights) ? item.highlights.join("；") : "",
      growth: Array.isArray(item?.content_approach || item?.contentApproach)
        ? (item?.content_approach || item?.contentApproach).join("；")
        : ""
    }))
  };
}

export default function Page() {
  const [categories, setCategories] = useState(CATEGORY_SEED);
  const [activeCategoryId, setActiveCategoryId] = useState(CATEGORY_SEED[0].id);
  const [activeTab, setActiveTab] = useState(TABS[0]);

  const [platformFilter, setPlatformFilter] = useState("全部平台");
  const [contentQuickFilter, setContentQuickFilter] = useState("7");

  const [newKeyword, setNewKeyword] = useState("");
  const [newKeywordPlatforms, setNewKeywordPlatforms] = useState([XHS_PLATFORM]);
  const [newAccount, setNewAccount] = useState("");

  const [quickUpdatePlatform, setQuickUpdatePlatform] = useState(WECHAT_PLATFORM);
  const [quickUpdateKeyword, setQuickUpdateKeyword] = useState("");

  const [wxKeyword, setWxKeyword] = useState("人民日报");
  const [wxSelectedDate, setWxSelectedDate] = useState("");
  const [wxUserSearched, setWxUserSearched] = useState(false);
  const [wxLoading, setWxLoading] = useState(false);
  const [wxError, setWxError] = useState("");
  const [wxMeta, setWxMeta] = useState({ upstreamStatus: "-", requestId: "-" });
  const [wxResult, setWxResult] = useState({
    list: [],
    total: 0,
    totalPage: 0,
    page: 1
  });

  const [xhsKeyword, setXhsKeyword] = useState("");
  const [xhsSelectedDate, setXhsSelectedDate] = useState("");
  const [xhsUserSearched, setXhsUserSearched] = useState(false);
  const [xhsLoading, setXhsLoading] = useState(false);
  const [xhsError, setXhsError] = useState("");
  const [xhsMeta, setXhsMeta] = useState({ upstreamStatus: "-", source: "-" });
  const [xhsResult, setXhsResult] = useState({
    list: [],
    total: 0
  });

  const [historyOpen, setHistoryOpen] = useState(false);
  const [historyPlatformFilter, setHistoryPlatformFilter] = useState("全部");
  const [historyStatusFilter, setHistoryStatusFilter] = useState("全部");
  const [historyDaysFilter, setHistoryDaysFilter] = useState("30");
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState("");
  const [historyList, setHistoryList] = useState([]);
  const [historySelectedId, setHistorySelectedId] = useState(0);
  const [historyDetailLoading, setHistoryDetailLoading] = useState(false);
  const [historyDetailError, setHistoryDetailError] = useState("");
  const [historyDetail, setHistoryDetail] = useState(null);
  const [aiReportsRaw, setAiReportsRaw] = useState([]);
  const [aiAnalysisLoading, setAiAnalysisLoading] = useState(false);
  const [aiAnalysisError, setAiAnalysisError] = useState("");
  const [aiRunning, setAiRunning] = useState(false);
  const [aiRunPlatform, setAiRunPlatform] = useState(WECHAT_PLATFORM);
  const [aiRunKeyword, setAiRunKeyword] = useState("");
  const [aiRunDate, setAiRunDate] = useState(getYesterdayDateStr());

  const activeCategory = useMemo(
    () => categories.find((item) => item.id === activeCategoryId) || categories[0],
    [categories, activeCategoryId]
  );

  const wechatKeywords = useMemo(() => {
    return activeCategory.settings.keywords.filter((kw) =>
      getKeywordPlatforms(activeCategory.settings, kw).includes(WECHAT_PLATFORM)
    );
  }, [activeCategory]);

  const xhsKeywords = useMemo(() => {
    return activeCategory.settings.keywords.filter((kw) =>
      getKeywordPlatforms(activeCategory.settings, kw).includes(XHS_PLATFORM)
    );
  }, [activeCategory]);

  const quickUpdateKeywords = useMemo(() => {
    return activeCategory.settings.keywords.filter((kw) =>
      getKeywordPlatforms(activeCategory.settings, kw).includes(quickUpdatePlatform)
    );
  }, [activeCategory, quickUpdatePlatform]);

  const keywordBindingPlatformOptions = useMemo(() => {
    return Array.from(new Set([...activeCategory.settings.platforms, WECHAT_PLATFORM, XHS_PLATFORM]));
  }, [activeCategory]);

  const allPlatforms = useMemo(() => {
    const platformSet = new Set(activeCategory.contents.map((item) => item.platform));
    return ["全部平台", ...Array.from(platformSet), WECHAT_PLATFORM];
  }, [activeCategory]);

  const latestContentDate = getLatestDate(activeCategory.contents);
  const effectiveReports = useMemo(() => aiReportsRaw.map(toUiTopicReport), [aiReportsRaw]);
  const latestReportDate = getLatestDate(effectiveReports);
  const reportAnchorDate = useMemo(() => {
    const candidates = [latestReportDate, aiRunDate].filter(Boolean);
    if (candidates.length === 0) return "";
    return [...candidates].sort((a, b) => (a < b ? 1 : -1))[0];
  }, [latestReportDate, aiRunDate]);

  const contentWindowDays = contentQuickFilter === "7" ? 7 : 30;

  const timelineDates = useMemo(
    () => buildContinuousDates(latestContentDate, contentWindowDays),
    [latestContentDate, contentWindowDays]
  );

  const [selectedDate, setSelectedDate] = useState(latestContentDate);
  const [selectedReportDate, setSelectedReportDate] = useState(latestReportDate || getYesterdayDateStr());

  useEffect(() => {
    if (timelineDates.includes(selectedDate)) return;
    setSelectedDate(timelineDates[0] || "");
  }, [timelineDates, selectedDate]);

  useEffect(() => {
    if (latestReportDate) {
      setSelectedReportDate(latestReportDate);
      return;
    }
    setSelectedReportDate(aiRunDate);
  }, [latestReportDate, activeCategoryId, aiRunDate]);

  useEffect(() => {
    const firstWechatKeyword = activeCategory.settings.keywords.find((kw) =>
      getKeywordPlatforms(activeCategory.settings, kw).includes(WECHAT_PLATFORM)
    );
    const firstXhsKeyword = activeCategory.settings.keywords.find((kw) =>
      getKeywordPlatforms(activeCategory.settings, kw).includes(XHS_PLATFORM)
    );
    setWxKeyword(firstWechatKeyword || activeCategory.settings.keywords[0] || "人民日报");
    setXhsKeyword(firstXhsKeyword || activeCategory.settings.keywords[0] || "");
    setWxSelectedDate("");
    setWxUserSearched(false);
    setXhsSelectedDate("");
    setXhsUserSearched(false);
    setWxError("");
    setXhsError("");
    setWxMeta({ upstreamStatus: "-", requestId: "-" });
    setXhsMeta({ upstreamStatus: "-", source: "-" });
    setWxResult({
      list: [],
      total: 0,
      totalPage: 0,
      page: 1
    });
    setXhsResult({
      list: [],
      total: 0
    });
    setNewKeywordPlatforms([XHS_PLATFORM]);
    setHistorySelectedId(0);
    setHistoryDetail(null);
    setHistoryDetailError("");
    setAiReportsRaw([]);
    setAiAnalysisError("");
    setAiRunPlatform(WECHAT_PLATFORM);
    setAiRunKeyword(activeCategory.settings.keywords[0] || "");
    setAiRunDate(getYesterdayDateStr());
  }, [activeCategoryId]);

  useEffect(() => {
    if (platformFilter !== WECHAT_PLATFORM) return;
    loadWechatArticles(wxKeyword || wechatKeywords[0] || activeCategory.settings.keywords[0] || "人民日报", 1, {
      fetchMode: "cache",
      markUserSearched: false,
      suppressEmptyHint: true
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [platformFilter, activeCategoryId]);

  useEffect(() => {
    if (platformFilter !== WECHAT_PLATFORM) return;
    if (!wxKeyword.trim()) return;
    loadWechatArticles(wxKeyword, 1, {
      fetchMode: "cache",
      markUserSearched: false,
      suppressEmptyHint: true
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [contentQuickFilter]);

  useEffect(() => {
    if (platformFilter !== XHS_PLATFORM) return;
    const fallbackKeyword = xhsKeywords[0] || activeCategory.settings.keywords[0] || "";
    if (!fallbackKeyword) return;
    loadXhsNotes(xhsKeyword || fallbackKeyword, 1, {
      fetchMode: "cache",
      markUserSearched: false,
      suppressEmptyHint: true
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [platformFilter, activeCategoryId]);

  useEffect(() => {
    if (platformFilter !== XHS_PLATFORM) return;
    if (!xhsKeyword.trim()) return;
    loadXhsNotes(xhsKeyword, 1, {
      fetchMode: "cache",
      markUserSearched: false,
      suppressEmptyHint: true
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [contentQuickFilter]);

  useEffect(() => {
    if (quickUpdateKeywords.length === 0) {
      setQuickUpdateKeyword("");
      return;
    }
    if (!quickUpdateKeywords.includes(quickUpdateKeyword)) {
      setQuickUpdateKeyword(quickUpdateKeywords[0]);
    }
  }, [quickUpdateKeywords, quickUpdateKeyword]);

  useEffect(() => {
    const keywords = activeCategory.settings.keywords || [];
    if (keywords.length === 0) {
      setAiRunKeyword("");
      return;
    }
    if (!keywords.includes(aiRunKeyword)) {
      setAiRunKeyword(keywords[0]);
    }
  }, [activeCategory.settings.keywords, aiRunKeyword]);

  async function loadHistoryList() {
    setHistoryLoading(true);
    setHistoryError("");
    try {
      const params = new URLSearchParams({
        category_id: activeCategoryId,
        platform: historyPlatformFilter,
        status: historyStatusFilter,
        days: historyDaysFilter,
        limit: "120"
      });
      const res = await fetch(`/api/query-history?${params.toString()}`);
      const payload = await res.json();
      const list = Array.isArray(payload?.data?.list) ? payload.data.list : [];
      setHistoryList(list);
      if (!historySelectedId && list.length > 0) {
        setHistorySelectedId(list[0].id);
      }
      if (historySelectedId && !list.some((it) => it.id === historySelectedId)) {
        setHistorySelectedId(list[0]?.id || 0);
      }
    } catch (error) {
      setHistoryError(error?.message || "加载历史失败");
      setHistoryList([]);
      setHistorySelectedId(0);
    } finally {
      setHistoryLoading(false);
    }
  }

  async function loadHistoryDetail(id) {
    if (!id) {
      setHistoryDetail(null);
      return;
    }
    setHistoryDetailLoading(true);
    setHistoryDetailError("");
    try {
      const res = await fetch(`/api/query-history?id=${id}`);
      const payload = await res.json();
      setHistoryDetail(payload?.data || null);
    } catch (error) {
      setHistoryDetailError(error?.message || "加载历史详情失败");
      setHistoryDetail(null);
    } finally {
      setHistoryDetailLoading(false);
    }
  }

  useEffect(() => {
    if (!historyOpen) return;
    loadHistoryList();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [historyOpen, historyPlatformFilter, historyStatusFilter, historyDaysFilter, activeCategoryId]);

  useEffect(() => {
    if (!historyOpen) return;
    loadHistoryDetail(historySelectedId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [historyOpen, historySelectedId]);

  async function loadAiReports() {
    setAiAnalysisLoading(true);
    setAiAnalysisError("");
    try {
      const params = new URLSearchParams({
        category_id: activeCategoryId,
        days: "30",
        limit: "120"
      });
      if (aiRunPlatform) params.set("platform", aiRunPlatform);
      if (aiRunKeyword) params.set("keyword", aiRunKeyword);
      const res = await fetch(`/api/topic-analysis?${params.toString()}`);
      const payload = await res.json();
      const list = Array.isArray(payload?.data?.list) ? payload.data.list : [];
      setAiReportsRaw(list);
    } catch (error) {
      setAiAnalysisError(error?.message || "加载 AI 选题报告失败");
      setAiReportsRaw([]);
    } finally {
      setAiAnalysisLoading(false);
    }
  }

  async function runYesterdayAnalysis() {
    setAiRunning(true);
    setAiAnalysisError("");
    try {
      const res = await fetch("/api/topic-analysis", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "run-daily",
          category_id: activeCategoryId,
          target_date: aiRunDate,
          force: true
        })
      });
      const payload = await res.json();
      if (!res.ok || Number(payload?.code) !== 0) {
        throw new Error(payload?.msg || "执行所选日期分析失败");
      }
      await loadAiReports();
    } catch (error) {
      setAiAnalysisError(error?.message || "执行所选日期分析失败");
    } finally {
      setAiRunning(false);
    }
  }

  async function runKeywordAnalysis() {
    const keyword = `${aiRunKeyword || ""}`.trim();
    if (!keyword) {
      setAiAnalysisError("请先选择关键词");
      return;
    }
    setAiRunning(true);
    setAiAnalysisError("");
    try {
      const res = await fetch("/api/topic-analysis", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "run-keyword",
          category_id: activeCategoryId,
          platform: aiRunPlatform,
          keyword,
          report_date: aiRunDate,
          force: true
        })
      });
      const payload = await res.json();
      if (!res.ok || Number(payload?.code) !== 0) {
        throw new Error(payload?.msg || "定向分析失败");
      }
      await loadAiReports();
    } catch (error) {
      setAiAnalysisError(error?.message || "定向分析失败");
    } finally {
      setAiRunning(false);
    }
  }

  useEffect(() => {
    if (activeTab !== "选题分析与报告") return;
    loadAiReports();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab, activeCategoryId, aiRunPlatform, aiRunKeyword]);

  useEffect(() => {
    if (!aiRunDate) return;
    setSelectedReportDate(aiRunDate);
  }, [aiRunDate]);

  const timelinePoints = useMemo(() => {
    return timelineDates.map((date) => {
      const dayItems = activeCategory.contents.filter((item) => {
        const sameDay = item.date === date;
        const platformOk = platformFilter === "全部平台" || platformFilter === item.platform;
        return sameDay && platformOk;
      });
      const heat = dayItems.length > 0 ? Math.max(...dayItems.map((item) => item.heat)) : 0;
      return { date, heat, count: dayItems.length };
    });
  }, [timelineDates, activeCategory, platformFilter]);

  const currentContents = useMemo(() => {
    const dayItems = activeCategory.contents.filter((item) => {
      const sameDay = item.date === selectedDate;
      const platformOk = platformFilter === "全部平台" || platformFilter === item.platform;
      return sameDay && platformOk;
    });
    if (contentQuickFilter === "favorite") {
      return [...dayItems].sort((a, b) => b.heat - a.heat);
    }
    return [...dayItems].sort((a, b) => (a.time < b.time ? -1 : 1));
  }, [activeCategory, selectedDate, platformFilter, contentQuickFilter]);

  const wxTimelinePoints = useMemo(() => {
    const byDate = new Map();
    for (const article of wxResult.list) {
      const date = toWechatDate(article);
      if (!date) continue;
      const prev = byDate.get(date) || { date, heat: 0, count: 0 };
      prev.count += 1;
      prev.heat += toWechatHeat(article);
      byDate.set(date, prev);
    }
    return [...byDate.values()].sort((a, b) => (a.date < b.date ? 1 : -1));
  }, [wxResult.list]);

  useEffect(() => {
    if (wxTimelinePoints.length === 0) {
      setWxSelectedDate("");
      return;
    }
    const hasCurrent = wxTimelinePoints.some((item) => item.date === wxSelectedDate);
    if (!hasCurrent) {
      setWxSelectedDate(wxTimelinePoints[0].date);
    }
  }, [wxTimelinePoints, wxSelectedDate]);

  const wxDisplayList = useMemo(() => {
    const filtered = wxSelectedDate
      ? wxResult.list.filter((article) => toWechatDate(article) === wxSelectedDate)
      : wxResult.list;
    return [...filtered].sort((a, b) => {
      if (contentQuickFilter === "favorite") return toWechatHeat(b) - toWechatHeat(a);
      return Number(b.publish_time || b.update_time || 0) - Number(a.publish_time || a.update_time || 0);
    });
  }, [wxResult.list, wxSelectedDate, contentQuickFilter]);

  const xhsTimelinePoints = useMemo(() => {
    const byDate = new Map();
    for (const note of xhsResult.list) {
      const date = toXhsDate(note);
      if (!date) continue;
      const prev = byDate.get(date) || { date, heat: 0, count: 0 };
      prev.count += 1;
      prev.heat += toXhsHeat(note);
      byDate.set(date, prev);
    }
    return [...byDate.values()].sort((a, b) => (a.date < b.date ? 1 : -1));
  }, [xhsResult.list]);

  useEffect(() => {
    if (xhsTimelinePoints.length === 0) {
      setXhsSelectedDate("");
      return;
    }
    const hasCurrent = xhsTimelinePoints.some((item) => item.date === xhsSelectedDate);
    if (!hasCurrent) {
      setXhsSelectedDate(xhsTimelinePoints[0].date);
    }
  }, [xhsTimelinePoints, xhsSelectedDate]);

  const xhsDisplayList = useMemo(() => {
    const filtered = xhsSelectedDate
      ? xhsResult.list.filter((note) => toXhsDate(note) === xhsSelectedDate)
      : xhsResult.list;
    return [...filtered].sort((a, b) => {
      if (contentQuickFilter === "favorite") return toXhsHeat(b) - toXhsHeat(a);
      return Number(b.notePublishTs || 0) - Number(a.notePublishTs || 0);
    });
  }, [xhsResult.list, xhsSelectedDate, contentQuickFilter]);

  const reportDates = useMemo(() => buildContinuousDates(reportAnchorDate, 10), [reportAnchorDate]);

  const activeReport = effectiveReports.find((item) => item.date === selectedReportDate) || null;
  const selectedTopics = useMemo(() => {
    if (!activeReport) return [];
    return Array.isArray(activeReport.topics) ? activeReport.topics.slice(0, 3) : [];
  }, [activeReport]);

  async function loadWechatArticles(keyword = wxKeyword, page = 1, options = {}) {
    const kw = keyword.trim();
    const fetchMode = options.fetchMode === "remote" ? "remote" : "cache";
    const markUserSearched = options.markUserSearched ?? fetchMode === "remote";
    const suppressEmptyHint = options.suppressEmptyHint ?? false;
    if (!kw) {
      setWxError("请输入关键词");
      return;
    }

    setWxLoading(true);
    if (markUserSearched) {
      setWxUserSearched(true);
    }
    setWxError("");
    try {
      const period = contentQuickFilter === "30" ? 30 : 7;
      const res = await fetch("/api/wechat-kw-search", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          category_id: activeCategoryId,
          fetch_mode: fetchMode,
          kw,
          sort_type: 1,
          mode: 1,
          period,
          page,
          any_kw: "",
          ex_kw: "",
          verifycode: "",
          type: 1
        })
      });
      const rawText = await res.text();
      let payload = null;
      try {
        payload = JSON.parse(rawText);
      } catch {
        throw new Error(
          `本地接口返回非 JSON（HTTP ${res.status}）。请重启 dev 服务并清理 .next 缓存后重试。`
        );
      }
      const data = payload?.data || {};
      const list = Array.isArray(data?.data) ? data.data : [];
      setWxMeta({
        upstreamStatus: payload?.upstreamStatus ?? res.status,
        requestId: payload?.requestId || "-"
      });

      const apiCode = Number(payload?.code);
      const apiFailed = Number.isFinite(apiCode) && apiCode !== 0;
      if ((!res.ok || apiFailed) && list.length === 0) {
        const baseMsg = payload?.msg || payload?.message || "获取公众号文章失败";
        const withSolution = payload?.solution ? `${baseMsg}（${payload.solution}）` : baseMsg;
        throw new Error(withSolution);
      }

      setWxResult({
        list,
        total: data?.total || 0,
        totalPage: data?.total_page || 0,
        page: data?.page || page
      });
      if (list.length === 0) {
        const hint = payload?.msg || payload?.message || "暂无公众号文章，请尝试切换关键词";
        if (!suppressEmptyHint) {
          setWxError(hint === "ok" ? "" : hint);
        } else {
          setWxError("");
        }
      } else {
        setWxError("");
      }
    } catch (error) {
      setWxError(error?.message || "请求失败，请稍后重试");
      setWxMeta({ upstreamStatus: "ERR", requestId: "-" });
      setWxResult({
        list: [],
        total: 0,
        totalPage: 0,
        page
      });
    } finally {
      setWxLoading(false);
    }
  }

  async function loadXhsNotes(keyword = xhsKeyword, page = 1, options = {}) {
    const kw = keyword.trim();
    const fetchMode = options.fetchMode === "remote" ? "remote" : "cache";
    const markUserSearched = options.markUserSearched ?? fetchMode === "remote";
    const suppressEmptyHint = options.suppressEmptyHint ?? false;
    if (!kw) {
      setXhsError("请输入小红书关键词");
      return;
    }

    setXhsLoading(true);
    if (markUserSearched) {
      setXhsUserSearched(true);
    }
    setXhsError("");

    try {
      const noteTime = contentQuickFilter === "30" ? "half_year" : "one_week";
      const sort = contentQuickFilter === "favorite" ? "collect_descending" : "general";

      const res = await fetch("/api/xhs-keyword-search", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          category_id: activeCategoryId,
          fetch_mode: fetchMode,
          keyword: kw,
          page,
          sort,
          note_type: "",
          note_time: noteTime,
          note_range: ""
        })
      });

      const rawText = await res.text();
      let payload = null;
      try {
        payload = JSON.parse(rawText);
      } catch {
        throw new Error(
          `本地接口返回非 JSON（HTTP ${res.status}）。请重启 dev 服务并清理 .next 缓存后重试。`
        );
      }

      const data = payload?.data || {};
      const list = Array.isArray(data?.data) ? data.data : [];
      setXhsMeta({
        upstreamStatus: payload?.upstreamStatus ?? res.status,
        source: data?._type || "-"
      });

      const apiCode = Number(payload?.code);
      const apiFailed = Number.isFinite(apiCode) && apiCode !== 0;
      if ((!res.ok || apiFailed) && list.length === 0) {
        const baseMsg = payload?.msg || payload?.message || "获取小红书笔记失败";
        throw new Error(baseMsg);
      }

      setXhsResult({
        list,
        total: data?.total || list.length
      });

      if (list.length === 0) {
        const hint = payload?.msg || payload?.message || "暂无小红书笔记，请尝试切换关键词";
        if (!suppressEmptyHint) {
          setXhsError(hint === "ok" ? "" : hint);
        } else {
          setXhsError("");
        }
      } else {
        setXhsError("");
      }
    } catch (error) {
      setXhsError(error?.message || "请求失败，请稍后重试");
      setXhsMeta({ upstreamStatus: "ERR", source: "-" });
      setXhsResult({
        list: [],
        total: 0
      });
    } finally {
      setXhsLoading(false);
    }
  }

  function runQuickUpdate() {
    if (!quickUpdateKeyword) return;
    if (quickUpdatePlatform === WECHAT_PLATFORM) {
      setWxKeyword(quickUpdateKeyword);
      setPlatformFilter(WECHAT_PLATFORM);
      loadWechatArticles(quickUpdateKeyword, 1, {
        fetchMode: "remote",
        markUserSearched: true
      });
      return;
    }
    if (quickUpdatePlatform === XHS_PLATFORM) {
      setXhsKeyword(quickUpdateKeyword);
      setPlatformFilter(XHS_PLATFORM);
      loadXhsNotes(quickUpdateKeyword, 1, {
        fetchMode: "remote",
        markUserSearched: true
      });
    }
  }

  function switchCategory(id) {
    const next = categories.find((item) => item.id === id);
    if (!next) return;
    setActiveCategoryId(id);
    setPlatformFilter("全部平台");
    setContentQuickFilter("7");
    setSelectedDate(getLatestDate(next.contents));
    setSelectedReportDate(aiRunDate);
  }

  function updateSettings(updater) {
    setCategories((prev) =>
      prev.map((item) => {
        if (item.id !== activeCategoryId) return item;
        return updater(item);
      })
    );
  }

  function toggleMonitoringPlatform(platform) {
    updateSettings((item) => {
      const exists = item.settings.platforms.includes(platform);
      const nextPlatforms = exists
        ? item.settings.platforms.filter((p) => p !== platform)
        : [...item.settings.platforms, platform];
      return {
        ...item,
        settings: {
          ...item.settings,
          platforms: nextPlatforms
        }
      };
    });
  }

  function toggleNewKeywordPlatform(platform) {
    setNewKeywordPlatforms((prev) => {
      const exists = prev.includes(platform);
      if (exists) {
        if (prev.length === 1) return prev;
        return prev.filter((it) => it !== platform);
      }
      return [...prev, platform];
    });
  }

  function addKeyword() {
    const value = newKeyword.trim();
    if (!value) return;
    const selectedPlatforms = newKeywordPlatforms.length > 0 ? newKeywordPlatforms : [XHS_PLATFORM];
    updateSettings((item) => {
      const exists = item.settings.keywords.includes(value);
      const prevPlatforms = getKeywordPlatforms(item.settings, value);
      const mergedPlatforms = Array.from(new Set([...prevPlatforms, ...selectedPlatforms]));
      return {
        ...item,
        settings: {
          ...item.settings,
          keywords: exists ? item.settings.keywords : [...item.settings.keywords, value],
          keywordPlatformMap: {
            ...getKeywordPlatformMap(item.settings),
            [value]: mergedPlatforms
          }
        }
      };
    });
    setNewKeyword("");
    if (selectedPlatforms.includes(XHS_PLATFORM)) {
      setXhsKeyword(value);
    }
  }

  function addAccount() {
    const value = newAccount.trim();
    if (!value) return;
    updateSettings((item) => {
      if (item.settings.accounts.includes(value)) return item;
      return {
        ...item,
        settings: {
          ...item.settings,
          accounts: [...item.settings.accounts, value]
        }
      };
    });
    setNewAccount("");
  }

  function removeKeyword(keyword) {
    updateSettings((item) => ({
      ...item,
      settings: {
        ...item.settings,
        keywords: item.settings.keywords.filter((it) => it !== keyword),
        keywordPlatformMap: Object.fromEntries(
          Object.entries(getKeywordPlatformMap(item.settings)).filter(([k]) => k !== keyword)
        )
      }
    }));
  }

  function removeAccount(account) {
    updateSettings((item) => ({
      ...item,
      settings: {
        ...item.settings,
        accounts: item.settings.accounts.filter((it) => it !== account)
      }
    }));
  }

  return (
    <>
      <header className="sticky top-0 z-30 border-b border-gray-200 bg-[#f8f6f1]/95 backdrop-blur">
        <div className="mx-auto flex max-w-[1400px] items-center justify-between px-4 py-3">
          <div>
            <p className="text-xs text-gray-500">内容监控系统 · 原型</p>
            <h1 className="text-lg font-semibold text-gray-900 md:text-xl">多平台内容监控与 AI 选题分析</h1>
          </div>
          <div className="text-right text-xs text-gray-500">
            <p>每日运行：{activeCategory.settings.runTime}</p>
            <p>当前分类：{activeCategory.name}</p>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1400px] px-4 py-4">
        <div className="grid gap-4 lg:grid-cols-[260px_1fr]">
          <aside className="rounded-2xl border border-gray-200 bg-paper p-4 shadow-soft">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-gray-800">监控分类</h2>
              <button className="rounded-full border border-gray-200 px-2.5 py-1 text-xs text-gray-600">+ 新分类</button>
            </div>

            <div className="space-y-2">
              {categories.map((item) => {
                const active = item.id === activeCategoryId;
                return (
                  <button
                    key={item.id}
                    onClick={() => switchCategory(item.id)}
                    className={`w-full rounded-xl border p-3 text-left transition ${
                      active ? "border-brand bg-[#eef6f7]" : "border-gray-200 bg-[#faf8f3]"
                    }`}
                  >
                    <p className="text-sm font-semibold text-gray-900">{item.name}</p>
                    <p className="mt-1 text-xs text-gray-500">{item.desc}</p>
                  </button>
                );
              })}
            </div>
          </aside>

          <section className="space-y-4">
            <div className="rounded-2xl border border-gray-200 bg-paper p-4 shadow-soft">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-semibold text-gray-900">{activeCategory.name}</h2>
                  <p className="mt-1 text-sm text-gray-500">{activeCategory.desc}</p>
                </div>
                <div className="text-xs text-gray-500">下次自动运行：{activeCategory.settings.runTime}</div>
              </div>
              <div className="mt-3 grid gap-2 md:grid-cols-3">
                <div className="rounded-lg border border-gray-200 bg-mist px-3 py-2 text-xs text-gray-600">
                  平台覆盖：{activeCategory.settings.platforms.join(" · ")}
                </div>
                <div className="rounded-lg border border-gray-200 bg-mist px-3 py-2 text-xs text-gray-600">
                  重点关键词：{activeCategory.settings.keywords.join(" · ")}
                </div>
                <div className="rounded-lg border border-gray-200 bg-mist px-3 py-2 text-xs text-gray-600">
                  目标账号：{activeCategory.settings.accounts.join(" · ")}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {TABS.map((tab) => {
                const active = tab === activeTab;
                return (
                  <button
                    key={tab}
                    onClick={() => setActiveTab(tab)}
                    className={`rounded-full border px-4 py-2 text-sm font-medium transition ${
                      active ? "border-brand bg-brand text-white" : "border-gray-300 bg-white text-gray-700"
                    }`}
                  >
                    {tab}
                  </button>
                );
              })}
            </div>

            {activeTab === "内容" && (
              <section className="rounded-2xl border border-gray-200 bg-paper p-4 shadow-soft">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-xl font-semibold text-gray-900">内容池</h3>
                    <p className="text-sm text-gray-500">按平台和时间轴查看当日采集内容</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setContentQuickFilter("7")}
                      className={`rounded-full border px-3 py-1.5 text-xs ${
                        contentQuickFilter === "7"
                          ? "border-brand bg-brand text-white"
                          : "border-gray-300 bg-white text-gray-600"
                      }`}
                    >
                      近7天
                    </button>
                    <button
                      onClick={() => setContentQuickFilter("30")}
                      className={`rounded-full border px-3 py-1.5 text-xs ${
                        contentQuickFilter === "30"
                          ? "border-brand bg-brand text-white"
                          : "border-gray-300 bg-white text-gray-600"
                      }`}
                    >
                      近30天
                    </button>
                    <button
                      onClick={() => setContentQuickFilter("favorite")}
                      className={`rounded-full border px-3 py-1.5 text-xs ${
                        contentQuickFilter === "favorite"
                          ? "border-brand bg-brand text-white"
                          : "border-gray-300 bg-white text-gray-600"
                      }`}
                    >
                      收藏优先
                    </button>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap gap-2">
                  {allPlatforms.map((platform) => {
                    const active = platform === platformFilter;
                    return (
                      <button
                        key={platform}
                        onClick={() => setPlatformFilter(platform)}
                        className={`rounded-full border px-3 py-1.5 text-sm transition ${
                          active ? "border-brand bg-brand text-white" : "border-gray-300 bg-white text-gray-600"
                        }`}
                      >
                        {platform === "全部平台" ? platform : platformIconLabel(platform)}
                      </button>
                    );
                  })}
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-2 rounded-xl border border-gray-200 bg-[#faf8f3] p-3">
                  <span className="text-xs font-medium text-gray-600">一键快速更新</span>
                  <select
                    value={quickUpdatePlatform}
                    onChange={(e) => setQuickUpdatePlatform(e.target.value)}
                    className="rounded-lg border border-gray-300 bg-white px-2 py-1.5 text-xs text-gray-700"
                  >
                    {QUICK_UPDATE_PLATFORMS.map((platform) => (
                      <option key={platform} value={platform}>
                        {platform}
                      </option>
                    ))}
                  </select>
                  <select
                    value={quickUpdateKeyword}
                    onChange={(e) => setQuickUpdateKeyword(e.target.value)}
                    className="min-w-[180px] rounded-lg border border-gray-300 bg-white px-2 py-1.5 text-xs text-gray-700"
                  >
                    {quickUpdateKeywords.length === 0 && <option value="">暂无可更新关键词</option>}
                    {quickUpdateKeywords.map((kw) => (
                      <option key={kw} value={kw}>
                        {kw}
                      </option>
                    ))}
                  </select>
                  <button
                    onClick={runQuickUpdate}
                    disabled={!quickUpdateKeyword}
                    className="rounded-lg border border-brand bg-brand px-3 py-1.5 text-xs text-white disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    立即更新
                  </button>
                  <Link
                    href={`/history-keywords?category_id=${activeCategoryId}`}
                    className="rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-xs text-gray-700"
                  >
                    历史关键词
                  </Link>
                </div>

                {historyOpen && (
                  <section className="mt-3 rounded-xl border border-gray-200 bg-[#faf8f3] p-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-medium text-gray-600">历史筛选</span>
                      <select
                        value={historyPlatformFilter}
                        onChange={(e) => setHistoryPlatformFilter(e.target.value)}
                        className="rounded-lg border border-gray-300 bg-white px-2 py-1.5 text-xs text-gray-700"
                      >
                        {["全部", "小红书", "公众号"].map((platform) => (
                          <option key={platform} value={platform}>
                            {platform}
                          </option>
                        ))}
                      </select>
                      <select
                        value={historyStatusFilter}
                        onChange={(e) => setHistoryStatusFilter(e.target.value)}
                        className="rounded-lg border border-gray-300 bg-white px-2 py-1.5 text-xs text-gray-700"
                      >
                        {["全部", "success", "failed"].map((status) => (
                          <option key={status} value={status}>
                            {status}
                          </option>
                        ))}
                      </select>
                      <select
                        value={historyDaysFilter}
                        onChange={(e) => setHistoryDaysFilter(e.target.value)}
                        className="rounded-lg border border-gray-300 bg-white px-2 py-1.5 text-xs text-gray-700"
                      >
                        {["7", "14", "30", "90"].map((days) => (
                          <option key={days} value={days}>
                            近{days}天
                          </option>
                        ))}
                      </select>
                    </div>

                    {historyError && <p className="mt-2 text-xs text-red-600">{historyError}</p>}

                    <div className="mt-3 grid gap-3 lg:grid-cols-[1.2fr_1fr]">
                      <div className="max-h-[280px] space-y-2 overflow-y-auto pr-1">
                        {historyLoading && <p className="text-xs text-gray-500">加载历史中...</p>}
                        {!historyLoading && historyList.length === 0 && (
                          <div className="rounded-lg border border-dashed border-gray-300 bg-white px-3 py-4 text-center text-xs text-gray-500">
                            暂无历史关键词记录
                          </div>
                        )}
                        {historyList.map((item) => {
                          const active = historySelectedId === item.id;
                          return (
                            <button
                              key={item.id}
                              onClick={() => setHistorySelectedId(item.id)}
                              className={`w-full rounded-lg border px-3 py-2 text-left ${
                                active ? "border-brand bg-[#eef6f7]" : "border-gray-200 bg-white"
                              }`}
                            >
                              <p className="text-xs font-semibold text-gray-900">
                                {formatTs(item.createdAt)} · {item.platform} · {item.keyword}
                              </p>
                              <p className="mt-1 text-xs text-gray-500">
                                状态 {item.queryStatus} · 结果 {item.resultCount} 条 · 选题 {item.topicCount} 条 · 重试{" "}
                                {item.retryCount} 次
                              </p>
                            </button>
                          );
                        })}
                      </div>

                      <div className="rounded-lg border border-gray-200 bg-white p-3">
                        {historyDetailLoading && <p className="text-xs text-gray-500">加载详情中...</p>}
                        {!historyDetailLoading && historyDetailError && (
                          <p className="text-xs text-red-600">{historyDetailError}</p>
                        )}
                        {!historyDetailLoading && !historyDetail && (
                          <p className="text-xs text-gray-500">请选择一条历史记录查看选题信息。</p>
                        )}
                        {!historyDetailLoading && historyDetail && (
                          <div className="space-y-2">
                            <p className="text-xs font-semibold text-gray-900">
                              {historyDetail.platform} · {historyDetail.keyword}
                            </p>
                            <p className="text-xs text-gray-500">
                              {formatTs(historyDetail.createdAt)} · 状态 {historyDetail.queryStatus} · 结果{" "}
                              {historyDetail.resultCount} 条
                            </p>
                            <div className="space-y-2">
                              {(historyDetail.topics || []).length === 0 && (
                                <p className="text-xs text-gray-500">该记录暂无选题信息。</p>
                              )}
                              {(historyDetail.topics || []).map((topic) => (
                                <article key={topic.id} className="rounded border border-gray-200 bg-[#faf8f3] p-2">
                                  <p className="text-xs font-semibold text-gray-900">{topic.topicTitle}</p>
                                  <p className="mt-1 text-xs text-gray-600">{topic.topicBrief}</p>
                                  <p className="mt-1 text-[11px] text-gray-500">爆点：{topic.burstPoint}</p>
                                  <p className="mt-1 text-[11px] text-gray-500">增长：{topic.growthPoint}</p>
                                </article>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  </section>
                )}

                {platformFilter !== WECHAT_PLATFORM && platformFilter !== XHS_PLATFORM && (
                  <div className="mt-5">
                    <TimelineChart
                      points={timelinePoints}
                      selectedDate={selectedDate}
                      onSelect={setSelectedDate}
                      title="可视化时间轴（7天热度趋势）"
                      subtitle="点击柱状图联动下方内容列表"
                    />
                  </div>
                )}

                {platformFilter === WECHAT_PLATFORM ? (
                  <section className="mt-5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        {wechatKeywords.map((kw) => (
                          <button
                            key={kw}
                            onClick={() => {
                              setWxKeyword(kw);
                              loadWechatArticles(kw, 1, {
                                fetchMode: "cache",
                                markUserSearched: true
                              });
                            }}
                            className={`rounded-full border px-3 py-1 text-xs ${
                              wxKeyword === kw
                                ? "border-brand bg-brand text-white"
                                : "border-gray-300 bg-white text-gray-600"
                            }`}
                          >
                            {kw}
                          </button>
                        ))}
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <input
                          value={wxKeyword}
                          onChange={(e) => setWxKeyword(e.target.value)}
                          onKeyDown={(e) =>
                            e.key === "Enter" &&
                            loadWechatArticles(wxKeyword, 1, {
                              fetchMode: "cache",
                              markUserSearched: true
                            })
                          }
                          placeholder="输入公众号关键词"
                          className="w-52 rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm outline-none ring-brand/20 focus:ring"
                        />
                        <button
                          onClick={() =>
                            loadWechatArticles(wxKeyword, 1, {
                              fetchMode: "cache",
                              markUserSearched: true
                            })
                          }
                          className="rounded-lg border border-brand bg-brand px-3 py-2 text-sm text-white"
                        >
                          搜索
                        </button>
                      </div>
                    </div>

                    {wxError && <p className="mt-3 text-sm text-red-600">{wxError}</p>}
                    <p className="mt-2 text-xs text-gray-500">
                      upstreamStatus: {wxMeta.upstreamStatus} · requestId: {wxMeta.requestId}
                    </p>
                    {wxLoading && <p className="mt-3 text-sm text-gray-500">正在拉取公众号文章...</p>}

                    {!wxLoading && wxTimelinePoints.length > 0 && (
                      <div className="mt-4">
                        <TimelineChart
                          points={wxTimelinePoints}
                          selectedDate={wxSelectedDate}
                          onSelect={setWxSelectedDate}
                          title="公众号可视化时间轴（热度趋势）"
                          subtitle="点击柱状图联动下方公众号文章列表"
                        />
                      </div>
                    )}

                    {!wxLoading && (
                      <div className="mt-4 grid gap-3 md:grid-cols-2">
                        {wxResult.list.length === 0 && (
                          <div className="col-span-full rounded-xl border border-dashed border-gray-300 bg-[#faf8f3] p-6 text-center text-sm text-gray-500">
                            {wxUserSearched
                              ? "暂无本地缓存文章，请点击上方“立即更新”拉取最新数据。"
                              : "未触发公众号搜索。请点击关键词或输入后搜索（当前不会自动消耗额度）。"}
                          </div>
                        )}

                        {wxDisplayList.map((article) => (
                          <article
                            key={article.short_link || article.url}
                            className="rounded-lg border border-gray-200 bg-white p-3 shadow-sm transition-shadow hover:shadow-md"
                          >
                            <div className="flex items-start gap-3">
                              <img
                                src={article.avatar || "https://placehold.co/120x120?text=WX"}
                                alt={article.wx_name || "公众号"}
                                className="h-24 w-24 flex-shrink-0 rounded-md border border-gray-100 bg-gray-100 object-cover"
                                referrerPolicy="no-referrer"
                              />
                              <div className="min-w-0 flex-1">
                                <a
                                  href={article.url}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="line-clamp-2 text-lg font-semibold text-gray-900 hover:text-brand"
                                >
                                  {article.title}
                                </a>
                                <p className="mt-1 text-sm text-gray-500">
                                  {article.wx_name} · {article.publish_time_str || article.update_time_str}
                                </p>
                                <p className="mt-2 line-clamp-2 text-sm text-gray-500">{article.content}</p>
                              </div>
                            </div>
                            <div className="mt-3 flex items-center justify-between text-sm text-gray-500">
                              <span>阅读 {article.read || 0}</span>
                              <span>点赞 {article.praise || 0}</span>
                              <span>在看 {article.looking || 0}</span>
                              <span className="font-semibold text-brand">热度 {toWechatHeat(article)}</span>
                            </div>
                          </article>
                        ))}
                      </div>
                    )}

                    {!wxLoading && wxResult.list.length > 0 && (
                      <p className="mt-3 text-xs text-gray-500">
                        当前关键词共保存 {wxResult.total} 篇 · 当前日期 {wxSelectedDate || "全部"} · 数据来源：本地 SQLite
                      </p>
                    )}
                  </section>
                ) : platformFilter === XHS_PLATFORM ? (
                  <section className="mt-5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        {xhsKeywords.map((kw) => (
                          <button
                            key={kw}
                            onClick={() => {
                              setXhsKeyword(kw);
                              loadXhsNotes(kw, 1, {
                                fetchMode: "cache",
                                markUserSearched: true
                              });
                            }}
                            className={`rounded-full border px-3 py-1 text-xs ${
                              xhsKeyword === kw ? "border-brand bg-brand text-white" : "border-gray-300 bg-white text-gray-600"
                            }`}
                          >
                            {kw}
                          </button>
                        ))}
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <input
                          value={xhsKeyword}
                          onChange={(e) => setXhsKeyword(e.target.value)}
                          onKeyDown={(e) =>
                            e.key === "Enter" &&
                            loadXhsNotes(xhsKeyword, 1, {
                              fetchMode: "cache",
                              markUserSearched: true
                            })
                          }
                          placeholder="输入小红书关键词"
                          className="w-52 rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm outline-none ring-brand/20 focus:ring"
                        />
                        <button
                          onClick={() =>
                            loadXhsNotes(xhsKeyword, 1, {
                              fetchMode: "cache",
                              markUserSearched: true
                            })
                          }
                          className="rounded-lg border border-brand bg-brand px-3 py-2 text-sm text-white"
                        >
                          搜索
                        </button>
                      </div>
                    </div>

                    {xhsError && <p className="mt-3 text-sm text-red-600">{xhsError}</p>}
                    <p className="mt-2 text-xs text-gray-500">
                      upstreamStatus: {xhsMeta.upstreamStatus} · source: {xhsMeta.source}
                    </p>
                    {xhsLoading && <p className="mt-3 text-sm text-gray-500">正在拉取小红书笔记...</p>}

                    {!xhsLoading && xhsTimelinePoints.length > 0 && (
                      <div className="mt-4">
                        <TimelineChart
                          points={xhsTimelinePoints}
                          selectedDate={xhsSelectedDate}
                          onSelect={setXhsSelectedDate}
                          title="小红书可视化时间轴（热度趋势）"
                          subtitle="点击柱状图联动下方笔记列表"
                        />
                      </div>
                    )}

                    {!xhsLoading && (
                      <div className="mt-4 grid gap-3 md:grid-cols-2">
                        {xhsResult.list.length === 0 && (
                          <div className="col-span-full rounded-xl border border-dashed border-gray-300 bg-[#faf8f3] p-6 text-center text-sm text-gray-500">
                            {xhsUserSearched
                              ? "暂无本地缓存笔记，请点击上方“立即更新”拉取最新数据。"
                              : "未触发小红书搜索。请点击关键词或输入后搜索（当前不会自动消耗额度）。"}
                          </div>
                        )}

                        {xhsDisplayList.map((note) => (
                          <article
                            key={note.noteId || note.noteLink}
                            className="rounded-lg border border-gray-200 bg-white p-3 shadow-sm transition-shadow hover:shadow-md"
                          >
                            <div className="flex items-start gap-3">
                              <img
                                src={note.coverImage || note.avatar || "https://placehold.co/120x120?text=XHS"}
                                alt={note.nickName || "小红书"}
                                className="h-24 w-24 flex-shrink-0 rounded-md border border-gray-100 bg-gray-100 object-cover"
                                referrerPolicy="no-referrer"
                              />
                              <div className="min-w-0 flex-1">
                                <a
                                  href={note.noteLink}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="line-clamp-2 text-lg font-semibold text-gray-900 hover:text-brand"
                                >
                                  {note.title}
                                </a>
                                <p className="mt-1 text-sm text-gray-500">
                                  {note.nickName || "未知作者"} · {note.notePublishTime || "-"}
                                </p>
                                <p className="mt-2 text-sm text-gray-500">类型：{note.noteType === 2 ? "视频" : "图文/其他"}</p>
                              </div>
                            </div>
                            <div className="mt-3 flex items-center justify-between text-sm text-gray-500">
                              <span>阅读 {note.readNum || 0}</span>
                              <span>点赞 {note.likeNum || 0}</span>
                              <span>收藏 {note.favNum || 0}</span>
                              <span>评论 {note.cmtNum || 0}</span>
                              <span className="font-semibold text-brand">热度 {toXhsHeat(note)}</span>
                            </div>
                          </article>
                        ))}
                      </div>
                    )}

                    {!xhsLoading && xhsResult.list.length > 0 && (
                      <p className="mt-3 text-xs text-gray-500">
                        当前关键词共保存 {xhsResult.total} 篇 · 当前日期 {xhsSelectedDate || "全部"} · 数据来源：本地 SQLite
                      </p>
                    )}
                  </section>
                ) : (
                  <div className="mt-5 grid gap-3 md:grid-cols-2">
                    {currentContents.length === 0 && (
                      <div className="col-span-full rounded-xl border border-dashed border-gray-300 bg-[#faf8f3] p-6 text-center text-sm text-gray-500">
                        当前日期暂无匹配内容，请切换平台或日期。
                      </div>
                    )}
                    {currentContents.map((item) => (
                      <ContentCard key={item.id} item={item} />
                    ))}
                  </div>
                )}
              </section>
            )}

            {activeTab === "选题分析与报告" && (
              <section className="rounded-2xl border border-gray-200 bg-paper p-4 shadow-soft">
                <h3 className="text-xl font-semibold text-gray-900">AI 日报时间线</h3>
                <p className="mt-1 text-sm text-gray-500">默认展示最新日报，日期卡片附摘要预览。</p>

                <div className="mt-4 flex flex-wrap items-center gap-2 rounded-xl border border-gray-200 bg-[#faf8f3] p-3">
                  <button
                    onClick={runYesterdayAnalysis}
                    disabled={aiRunning}
                    className="rounded-lg border border-brand bg-brand px-3 py-1.5 text-xs text-white disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {aiRunning ? "分析中..." : "分析所选日期全部关键词"}
                  </button>

                  <input
                    type="date"
                    value={aiRunDate}
                    onChange={(e) => setAiRunDate(e.target.value)}
                    className="rounded-lg border border-gray-300 bg-white px-2 py-1.5 text-xs text-gray-700"
                  />

                  <select
                    value={aiRunPlatform}
                    onChange={(e) => setAiRunPlatform(e.target.value)}
                    className="rounded-lg border border-gray-300 bg-white px-2 py-1.5 text-xs text-gray-700"
                  >
                    {[WECHAT_PLATFORM, XHS_PLATFORM].map((platform) => (
                      <option key={platform} value={platform}>
                        {platform}
                      </option>
                    ))}
                  </select>

                  <select
                    value={aiRunKeyword}
                    onChange={(e) => setAiRunKeyword(e.target.value)}
                    className="min-w-[180px] rounded-lg border border-gray-300 bg-white px-2 py-1.5 text-xs text-gray-700"
                  >
                    {activeCategory.settings.keywords.map((kw) => (
                      <option key={kw} value={kw}>
                        {kw}
                      </option>
                    ))}
                  </select>

                  <button
                    onClick={runKeywordAnalysis}
                    disabled={aiRunning || !aiRunKeyword}
                    className="rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-xs text-gray-700 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    定向分析关键词
                  </button>

                  <button
                    onClick={loadAiReports}
                    disabled={aiAnalysisLoading}
                    className="rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-xs text-gray-700"
                  >
                    刷新报告
                  </button>
                </div>

                {aiAnalysisError && <p className="mt-2 text-xs text-red-600">{aiAnalysisError}</p>}
                {aiAnalysisLoading && <p className="mt-2 text-xs text-gray-500">正在加载 AI 报告...</p>}

                <div className="mt-4 overflow-x-auto">
                  <div className="flex min-w-[820px] gap-3">
                    {reportDates.map((date) => {
                      const report = effectiveReports.find((item) => item.date === date);
                      const active = selectedReportDate === date;
                      return (
                        <button
                          key={date}
                          onClick={() => {
                            setSelectedReportDate(date);
                            setAiRunDate(date);
                          }}
                          className={`w-48 rounded-xl border p-3 text-left transition ${
                            active ? "border-brand bg-[#eef6f7]" : "border-gray-200 bg-[#faf8f3]"
                          }`}
                        >
                          <p className="text-base font-semibold text-gray-900">{toDateLabel(date)}</p>
                          <p className="mt-2 line-clamp-2 text-sm text-gray-500">{report?.teaser || "暂无 AI 日报"}</p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {!activeReport && (
                  <div className="mt-6 rounded-xl border border-dashed border-gray-300 bg-[#faf8f3] p-6 text-center text-sm text-gray-500">
                    {selectedReportDate || aiRunDate} 暂无 AI 分析报告。请选择平台/关键词后点击“定向分析关键词”。
                  </div>
                )}

                {activeReport && (
                  <>
                    <article className="mt-6 rounded-xl border border-gray-200 bg-[#faf8f3] p-5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h4 className="text-2xl font-semibold text-gray-900">
                          {activeReport.date} Top{Math.max(1, activeReport.topItemCount || 0)} 内容分析报告
                        </h4>
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-medium text-brand">
                            模型：{activeReport.model || "SiliconFlow · zai-org/GLM-5"}
                          </span>
                          <span
                            className={`rounded-full px-2 py-0.5 text-xs ${
                              activeReport.analysisSource === "llm"
                                ? "bg-emerald-100 text-emerald-700"
                                : "bg-amber-100 text-amber-700"
                            }`}
                          >
                            {activeReport.analysisSource === "llm" ? "AI分析已生效" : "回退结果"}
                          </span>
                        </div>
                      </div>
                      <p className="mt-3 text-base text-gray-600">{activeReport.summary}</p>
                      <p className="mt-1 text-xs text-gray-500">
                        候选样本 {activeReport.sourceItemCount} 篇 · 入选分析 {activeReport.topItemCount} 篇
                        {activeReport.errorText ? ` · 备注：${activeReport.errorText}` : ""}
                      </p>
                      <div className="mt-4 flex flex-wrap gap-2">
                        {(activeReport.hotspots || []).map((tag) => (
                          <span key={tag} className="rounded-full bg-orange-100 px-3 py-1 text-sm font-medium text-orange-700">
                            {tag}
                          </span>
                        ))}
                      </div>

                      <div className="mt-4 grid gap-3 md:grid-cols-3">
                        {(activeReport.articleBriefs || []).length === 0 && (
                          <div className="md:col-span-3 rounded-lg border border-dashed border-gray-300 bg-white p-4 text-sm text-gray-500">
                            暂无 Top3 内容摘要
                          </div>
                        )}
                        {(activeReport.articleBriefs || []).map((item, idx) => (
                          <article key={`${item.title}-${idx}`} className="rounded-lg border border-gray-200 bg-white p-3">
                            <p className="text-xs font-medium text-gray-500">样本 {item.rank || idx + 1}</p>
                            <p className="mt-1 line-clamp-2 text-sm font-semibold text-gray-900">{item.title}</p>
                            <p className="mt-1 line-clamp-3 text-xs text-gray-600">{item.summary}</p>
                            {item.whySelected && <p className="mt-1 text-xs text-gray-600">入选原因：{item.whySelected}</p>}
                            <p className="mt-2 text-xs text-gray-500">
                              发布时间：{item.publishTime || "-"} · 热度：{item.heat || 0}
                            </p>
                            {item.sourceUrl && (
                              <a
                                href={item.sourceUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="mt-2 inline-flex text-xs font-medium text-brand hover:underline"
                              >
                                查看原文
                              </a>
                            )}
                          </article>
                        ))}
                      </div>
                    </article>

                    <div className="mt-6 flex flex-wrap items-center justify-between gap-2">
                      <h4 className="text-lg font-semibold text-gray-900">延展推荐选题（3条）</h4>
                    </div>

                    <div className="mt-3 grid gap-3 md:grid-cols-3">
                      {selectedTopics.length === 0 && (
                        <div className="col-span-full rounded-xl border border-dashed border-gray-300 bg-[#faf8f3] p-6 text-center text-sm text-gray-500">
                          暂无选题方向，点击“定向分析关键词”可生成。
                        </div>
                      )}
                      {selectedTopics.map((topic, idx) => (
                        <article key={`${topic.title}-${idx}`} className="rounded-xl border border-gray-200 bg-white p-4">
                          <h5 className="text-base font-semibold text-gray-900">{topic.title}</h5>
                          <p className="mt-2 text-sm text-gray-600">选题简介：{topic.brief}</p>
                          <p className="mt-1 text-sm text-gray-600">为什么做：{topic.reason}</p>
                          <p className="mt-1 text-sm text-gray-600">亮点：{topic.burst}</p>
                          <p className="mt-1 text-sm text-gray-600">增长空间：{topic.growth}</p>
                        </article>
                      ))}
                    </div>
                  </>
                )}
              </section>
            )}

            {activeTab === "监控设置" && (
              <section className="rounded-2xl border border-gray-200 bg-paper p-4 shadow-soft">
                <h3 className="text-xl font-semibold text-gray-900">监控设置</h3>

                <div className="mt-4">
                  <p className="mb-2 text-sm font-medium text-gray-700">监控平台</p>
                  <div className="flex flex-wrap gap-2">
                    {["抖音", "小红书", "微博", "B站", "快手", "知乎"].map((platform) => {
                      const selected = activeCategory.settings.platforms.includes(platform);
                      return (
                        <button
                          key={platform}
                          onClick={() => toggleMonitoringPlatform(platform)}
                          className={`rounded-full border px-3 py-1.5 text-sm transition ${
                            selected
                              ? "border-brand bg-brand text-white"
                              : "border border-gray-300 bg-white text-gray-500"
                          }`}
                        >
                          {platformIconLabel(platform)}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="mt-5">
                  <p className="mb-2 text-sm font-medium text-gray-700">对标关键词</p>
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      value={newKeyword}
                      onChange={(e) => setNewKeyword(e.target.value)}
                      onKeyDown={(e) => e.key === "Enter" && addKeyword()}
                      placeholder="输入关键词"
                      className="w-full max-w-sm rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm outline-none ring-brand/20 focus:ring"
                    />
                    <button
                      onClick={addKeyword}
                      className="rounded-lg border border-brand bg-brand px-3 py-2 text-sm text-white"
                    >
                      添加关键词
                    </button>
                  </div>
                  <p className="mt-3 text-xs text-gray-500">新增关键词生效平台（至少选择一个）</p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {keywordBindingPlatformOptions.map((platform) => {
                      const selected = newKeywordPlatforms.includes(platform);
                      return (
                        <button
                          key={`bind-${platform}`}
                          onClick={() => toggleNewKeywordPlatform(platform)}
                          className={`rounded-full border px-3 py-1 text-xs ${
                            selected ? "border-brand bg-brand text-white" : "border-gray-300 bg-white text-gray-600"
                          }`}
                        >
                          {platform}
                        </button>
                      );
                    })}
                  </div>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {activeCategory.settings.keywords.map((keyword) => (
                      <button
                        key={keyword}
                        onClick={() => removeKeyword(keyword)}
                        className="rounded-full border border-gray-200 bg-gray-50 px-3 py-1 text-xs text-gray-600"
                      >
                        {keyword} · {getKeywordPlatforms(activeCategory.settings, keyword).join("/")} ×
                      </button>
                    ))}
                  </div>
                </div>

                <div className="mt-5">
                  <p className="mb-2 text-sm font-medium text-gray-700">对标账号</p>
                  <input
                    value={newAccount}
                    onChange={(e) => setNewAccount(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && addAccount()}
                    placeholder="输入账号后回车"
                    className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm outline-none ring-brand/20 focus:ring"
                  />
                  <div className="mt-2 flex flex-wrap gap-2">
                    {activeCategory.settings.accounts.map((account) => (
                      <button
                        key={account}
                        onClick={() => removeAccount(account)}
                        className="rounded-full border border-gray-200 bg-gray-50 px-3 py-1 text-xs text-gray-600"
                      >
                        {account} ×
                      </button>
                    ))}
                  </div>
                </div>
              </section>
            )}
          </section>
        </div>
      </main>
    </>
  );
}
