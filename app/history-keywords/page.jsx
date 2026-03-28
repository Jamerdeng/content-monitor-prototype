"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";

const CATEGORY_OPTIONS = [
  { id: "claudecode", label: "ClaudeCode 的选题监控" },
  { id: "vibecoding", label: "VibeCoding 的选题监控" }
];

function formatTs(ts) {
  const n = Number(ts || 0);
  if (!Number.isFinite(n) || n <= 0) return "-";
  const d = new Date(n * 1000);
  const y = d.getFullYear();
  const m = `${d.getMonth() + 1}`.padStart(2, "0");
  const day = `${d.getDate()}`.padStart(2, "0");
  const hh = `${d.getHours()}`.padStart(2, "0");
  const mm = `${d.getMinutes()}`.padStart(2, "0");
  return `${y}-${m}-${day} ${hh}:${mm}`;
}

export default function HistoryKeywordsPage() {
  const [categoryId, setCategoryId] = useState("claudecode");
  const [platformFilter, setPlatformFilter] = useState("全部");
  const [statusFilter, setStatusFilter] = useState("全部");
  const [daysFilter, setDaysFilter] = useState("30");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [list, setList] = useState([]);
  const [selectedId, setSelectedId] = useState(0);

  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState("");
  const [detail, setDetail] = useState(null);

  const selectedCategoryLabel = useMemo(() => {
    return CATEGORY_OPTIONS.find((c) => c.id === categoryId)?.label || categoryId;
  }, [categoryId]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const id = params.get("category_id");
    if (id) {
      setCategoryId(id);
    }
  }, []);

  async function loadList() {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams({
        category_id: categoryId,
        platform: platformFilter,
        status: statusFilter,
        days: daysFilter,
        limit: "200"
      });
      const res = await fetch(`/api/query-history?${params.toString()}`);
      const payload = await res.json();
      const nextList = Array.isArray(payload?.data?.list) ? payload.data.list : [];
      setList(nextList);
      if (!selectedId && nextList.length > 0) {
        setSelectedId(nextList[0].id);
      }
      if (selectedId && !nextList.some((it) => it.id === selectedId)) {
        setSelectedId(nextList[0]?.id || 0);
      }
    } catch (err) {
      setError(err?.message || "加载历史记录失败");
      setList([]);
      setSelectedId(0);
    } finally {
      setLoading(false);
    }
  }

  async function loadDetail(id) {
    if (!id) {
      setDetail(null);
      return;
    }
    setDetailLoading(true);
    setDetailError("");
    try {
      const res = await fetch(`/api/query-history?id=${id}`);
      const payload = await res.json();
      setDetail(payload?.data || null);
    } catch (err) {
      setDetailError(err?.message || "加载详情失败");
      setDetail(null);
    } finally {
      setDetailLoading(false);
    }
  }

  useEffect(() => {
    loadList();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [categoryId, platformFilter, statusFilter, daysFilter]);

  useEffect(() => {
    loadDetail(selectedId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId]);

  return (
    <main className="min-h-screen bg-[#f8f6f1] px-4 py-4">
      <div className="mx-auto max-w-[1480px] space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-gray-200 bg-white p-3">
          <div>
            <p className="text-xs text-gray-500">历史关键词与选题信息</p>
            <h1 className="text-lg font-semibold text-gray-900">{selectedCategoryLabel}</h1>
          </div>
          <Link href="/" className="rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm text-gray-700">
            返回主页面
          </Link>
        </div>

        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-gray-200 bg-white p-3">
          <span className="text-xs font-medium text-gray-600">筛选</span>
          <select
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            className="rounded-lg border border-gray-300 bg-white px-2 py-1.5 text-sm text-gray-700"
          >
            {CATEGORY_OPTIONS.map((option) => (
              <option key={option.id} value={option.id}>
                {option.label}
              </option>
            ))}
          </select>
          <select
            value={platformFilter}
            onChange={(e) => setPlatformFilter(e.target.value)}
            className="rounded-lg border border-gray-300 bg-white px-2 py-1.5 text-sm text-gray-700"
          >
            {["全部", "公众号", "小红书"].map((platform) => (
              <option key={platform} value={platform}>
                {platform}
              </option>
            ))}
          </select>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-lg border border-gray-300 bg-white px-2 py-1.5 text-sm text-gray-700"
          >
            {["全部", "success", "failed"].map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </select>
          <select
            value={daysFilter}
            onChange={(e) => setDaysFilter(e.target.value)}
            className="rounded-lg border border-gray-300 bg-white px-2 py-1.5 text-sm text-gray-700"
          >
            {["7", "14", "30", "90"].map((days) => (
              <option key={days} value={days}>
                近{days}天
              </option>
            ))}
          </select>
        </div>

        <div className="grid gap-4 lg:grid-cols-[1.25fr_1fr]">
          <section className="space-y-2 rounded-xl border border-gray-200 bg-white p-3">
            {loading && <p className="text-sm text-gray-500">加载中...</p>}
            {error && <p className="text-sm text-red-600">{error}</p>}
            {!loading && !error && list.length === 0 && <p className="text-sm text-gray-500">暂无历史记录</p>}
            {list.map((item) => {
              const active = selectedId === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setSelectedId(item.id)}
                  className={`w-full rounded-lg border px-4 py-3 text-left ${
                    active ? "border-brand bg-[#eef6f7]" : "border-gray-200 bg-[#faf8f3]"
                  }`}
                >
                  <p className="text-sm font-semibold text-gray-900">
                    {formatTs(item.createdAt)} · {item.platform} · {item.keyword}
                  </p>
                  <p className="mt-1 text-sm text-gray-500">
                    状态 {item.queryStatus} · 结果 {item.resultCount} 条 · 选题 {item.topicCount} 条 · 内容 {item.itemCount} 条
                    · 重试 {item.retryCount} 次
                  </p>
                </button>
              );
            })}
          </section>

          <section className="space-y-3 rounded-xl border border-gray-200 bg-white p-3">
            {detailLoading && <p className="text-sm text-gray-500">加载详情中...</p>}
            {detailError && <p className="text-sm text-red-600">{detailError}</p>}
            {!detailLoading && !detailError && !detail && <p className="text-sm text-gray-500">请选择左侧历史记录</p>}

            {detail && (
              <>
                <article className="rounded-lg border border-gray-200 bg-[#faf8f3] p-3">
                  <h2 className="text-lg font-semibold text-gray-900">
                    {detail.platform} · {detail.keyword}
                  </h2>
                  <p className="mt-1 text-sm text-gray-500">
                    {formatTs(detail.createdAt)} · 状态 {detail.queryStatus} · 结果 {detail.resultCount} 条
                  </p>
                  <p className="mt-1 text-sm text-gray-500">
                    上游状态 {detail.upstreamStatus} · 重试 {detail.retryCount} 次 / 尝试 {detail.attempts} 次
                  </p>
                </article>

                <article className="rounded-lg border border-gray-200 bg-[#faf8f3] p-3">
                  <p className="text-sm font-semibold text-gray-900">选题摘要</p>
                  <div className="mt-2 space-y-2">
                    {(detail.topics || []).length === 0 && <p className="text-sm text-gray-500">暂无选题摘要</p>}
                    {(detail.topics || []).map((topic) => (
                      <div key={topic.id} className="rounded border border-gray-200 bg-white p-2">
                        <p className="text-sm font-semibold text-gray-900">{topic.topicTitle}</p>
                        <p className="mt-1 text-sm text-gray-600">{topic.topicBrief}</p>
                        <p className="mt-1 text-xs text-gray-500">爆点：{topic.burstPoint}</p>
                        <p className="mt-1 text-xs text-gray-500">增长：{topic.growthPoint}</p>
                      </div>
                    ))}
                  </div>
                </article>

                <article className="rounded-lg border border-gray-200 bg-[#faf8f3] p-3">
                  <p className="text-sm font-semibold text-gray-900">
                    原始内容列表（全量 {detail.resultItems?.length || 0} 条）
                  </p>
                  <div className="mt-2 max-h-[420px] space-y-2 overflow-y-auto">
                    {(detail.resultItems || []).length === 0 && <p className="text-sm text-gray-500">暂无原始内容</p>}
                    {(detail.resultItems || []).map((item) => (
                      <a
                        key={item.id}
                        href={item.contentUrl || "#"}
                        target={item.contentUrl ? "_blank" : undefined}
                        rel={item.contentUrl ? "noreferrer" : undefined}
                        className={`block rounded border border-gray-200 bg-white p-2 transition ${
                          item.contentUrl ? "hover:border-brand hover:bg-[#f7fbfc]" : ""
                        }`}
                      >
                        <div className="flex gap-2">
                          <div className="h-12 w-12 flex-shrink-0 overflow-hidden rounded bg-gray-100">
                            {item.coverImage ? (
                              <img
                                src={item.coverImage}
                                alt={item.sourceName || "封面"}
                                className="h-full w-full object-cover"
                                referrerPolicy="no-referrer"
                              />
                            ) : (
                              <div className="flex h-full w-full items-center justify-center text-[10px] text-gray-400">IMG</div>
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="line-clamp-2 text-sm font-semibold text-gray-900">{item.contentTitle || "无标题"}</p>
                            <p className="mt-1 text-xs text-gray-500">
                              {item.sourceName || "未知来源"} · {item.publishTime || "-"} · 热度 {item.heat || 0}
                            </p>
                            <p className="mt-1 text-xs text-gray-500">
                              {item.metric1Label || "-"} {item.metric1Value || 0} · {item.metric2Label || "-"}{" "}
                              {item.metric2Value || 0} · {item.metric3Label || "-"} {item.metric3Value || 0}
                            </p>
                            {item.contentUrl ? (
                              <span className="mt-1 inline-block text-xs font-medium text-brand">查看原文</span>
                            ) : (
                              <span className="mt-1 inline-block text-xs text-gray-400">暂无原文链接</span>
                            )}
                          </div>
                        </div>
                      </a>
                    ))}
                  </div>
                </article>
              </>
            )}
          </section>
        </div>
      </div>
    </main>
  );
}
