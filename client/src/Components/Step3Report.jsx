import React, { useEffect, useState } from "react";
import { FaArrowLeft, FaDownload, FaCheckCircle, FaExclamationCircle, FaForward } from "react-icons/fa";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { buildStyles, CircularProgressbar } from "react-circular-progressbar";
import "react-circular-progressbar/dist/styles.css";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import axios from "axios";
import { getAuth } from "firebase/auth";
import { serverUrl } from "../App";

function Step3Report({ report: initialReport, interviewId }) {
  const navigate = useNavigate();
  const [report, setReport] = useState(initialReport || null);
  const [loading, setLoading] = useState(!initialReport && Boolean(interviewId));
  const [error, setError] = useState("");

  useEffect(() => {
    if (initialReport?.summary && initialReport?.metrics) {
      setReport(initialReport);
      setLoading(false);
      return;
    }

    if (!interviewId) return;

    const fetchReport = async () => {
      setLoading(true);
      try {
        const auth = getAuth();
        const user = auth.currentUser;
        if (!user) throw new Error("Please sign in to view this report.");
        const token = await user.getIdToken();

        const res = await axios.get(`${serverUrl}/api/interview/report/${interviewId}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        setReport(res.data);
      } catch (err) {
        setError(err.response?.data?.message || err.message || "Failed to load report");
      } finally {
        setLoading(false);
      }
    };

    fetchReport();
  }, [interviewId, initialReport]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <p className="text-slate-600 font-medium">Loading performance report...</p>
      </div>
    );
  }

  if (error || !report) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 p-6 text-center">
        <p className="text-red-600 font-medium mb-4">{error || "Report unavailable"}</p>
        <button
          onClick={() => navigate("/history")}
          className="px-5 py-2.5 rounded-xl bg-slate-900 text-white text-sm font-semibold"
        >
          Back to History
        </button>
      </div>
    );
  }

  const finalScore = report.finalScore ?? 0;
  const metrics = report.metrics || {
    technicalAccuracy: 0,
    depth: 0,
    relevance: 0,
    clarity: 0,
    communication: 0,
  };
  const summary = report.summary || {
    totalQuestions: report.questionWiseScore?.length || 0,
    answeredCount: 0,
    evaluatedCount: 0,
    skippedCount: 0,
    failedEvaluationCount: 0,
    strengths: [],
    weaknesses: [],
    missingConcepts: [],
    recommendations: [],
  };
  const questions = report.questionWiseScore || [];

  const chartData = [
    { name: "Tech Accuracy", score: metrics.technicalAccuracy },
    { name: "Depth", score: metrics.depth },
    { name: "Relevance", score: metrics.relevance },
    { name: "Clarity", score: metrics.clarity },
    { name: "Communication", score: metrics.communication },
  ];

  const downloadPDF = () => {
    const doc = new jsPDF();
    doc.setFontSize(18);
    doc.text("Intervia — AI Interview Performance Report", 14, 18);

    doc.setFontSize(11);
    doc.text(`Role: ${report.role || "N/A"} | Type: ${report.interviewType || "Technical"} | Difficulty: ${report.difficulty || "Medium"}`, 14, 27);
    doc.text(`Overall Score: ${finalScore}/100`, 14, 34);

    autoTable(doc, {
      startY: 42,
      head: [["Metric", "Score (out of 10)"]],
      body: chartData.map((m) => [m.name, String(m.score)]),
    });

    autoTable(doc, {
      startY: doc.lastAutoTable.finalY + 10,
      head: [["#", "Question", "Status", "Score"]],
      body: questions.map((q, i) => [
        i + 1,
        q.question.slice(0, 70),
        q.skipped ? "Skipped" : q.evaluation?.status || q.answerStatus || "unanswered",
        q.skipped ? "N/A" : q.evaluation?.status === "failed" ? "Unavailable" : `${q.score ?? 0}/100`,
      ]),
    });

    doc.save(`intervia-report-${report.interviewId || "session"}.pdf`);
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-black py-8 px-4 transition-colors">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-6xl mx-auto space-y-6"
      >
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 bg-white dark:bg-neutral-950 p-6 rounded-3xl border border-gray-200 dark:border-neutral-800 shadow-sm">
          <div className="flex items-center gap-4">
            <button
              onClick={() => navigate("/history")}
              className="p-2.5 rounded-xl bg-gray-100 dark:bg-neutral-900 hover:bg-gray-200 dark:hover:bg-neutral-800 text-gray-700 dark:text-neutral-300 transition"
            >
              <FaArrowLeft />
            </button>
            <div>
              <h1 className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-white">
                Interview Performance Report
              </h1>
              <p className="text-sm text-gray-500 dark:text-neutral-400">
                {report.role} • {report.interviewType || "Technical"} • {report.difficulty || "Medium"}
                {report.company ? ` • ${report.company}` : ""}
              </p>
            </div>
          </div>

          <button
            onClick={downloadPDF}
            className="px-5 py-2.5 rounded-xl bg-emerald-600 dark:bg-white hover:bg-emerald-700 dark:hover:bg-neutral-200 text-white dark:text-black text-sm font-semibold flex items-center gap-2 shadow-sm transition"
          >
            <FaDownload /> Download PDF
          </button>
        </div>

        {/* Score + Chart */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="bg-slate-900 text-white rounded-3xl p-6 flex flex-col items-center justify-center text-center shadow-sm">
            <div className="w-36 h-36">
              <CircularProgressbar
                value={finalScore}
                text={`${finalScore}/100`}
                styles={buildStyles({
                  textSize: "16px",
                  pathColor: finalScore >= 70 ? "#10b981" : finalScore >= 45 ? "#f59e0b" : "#ef4444",
                  textColor: "#ffffff",
                  trailColor: "#1e293b",
                })}
              />
            </div>
            <h2 className="text-lg font-bold mt-4">Overall Readiness Score</h2>
            <p className="text-xs text-slate-400 mt-1">
              Evaluated: {summary.evaluatedCount} • Skipped: {summary.skippedCount} • Failed: {summary.failedEvaluationCount}
            </p>
          </div>

          <div className="lg:col-span-2 bg-white rounded-3xl p-6 border border-slate-200 shadow-sm">
            <h3 className="text-base font-bold text-slate-900 mb-4">
              Rubric Breakdown (out of 10)
            </h3>
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                  <YAxis domain={[0, 10]} tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Bar dataKey="score" fill="#4f46e5" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Strengths, Weaknesses, Recommendations */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm">
            <h3 className="text-sm font-bold text-emerald-700 uppercase tracking-wider mb-3">
              Strengths
            </h3>
            <ul className="space-y-2 text-sm text-slate-700 list-disc pl-4">
              {summary.strengths?.length ? (
                summary.strengths.map((s, i) => <li key={i}>{s}</li>)
              ) : (
                <li className="text-slate-400 list-none">No evaluated strengths recorded yet.</li>
              )}
            </ul>
          </div>

          <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm">
            <h3 className="text-sm font-bold text-amber-700 uppercase tracking-wider mb-3">
              Areas to Improve & Missing Concepts
            </h3>
            <ul className="space-y-2 text-sm text-slate-700 list-disc pl-4">
              {[...(summary.weaknesses || []), ...(summary.missingConcepts || [])].length ? (
                [...(summary.weaknesses || []), ...(summary.missingConcepts || [])]
                  .slice(0, 8)
                  .map((w, i) => <li key={i}>{w}</li>)
              ) : (
                <li className="text-slate-400 list-none">No gaps recorded.</li>
              )}
            </ul>
          </div>

          <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm">
            <h3 className="text-sm font-bold text-indigo-700 uppercase tracking-wider mb-3">
              Preparation Recommendations
            </h3>
            <ul className="space-y-2 text-sm text-slate-700 list-disc pl-4">
              {summary.recommendations?.length ? (
                summary.recommendations.map((r, i) => <li key={i}>{r}</li>)
              ) : (
                <li className="text-slate-400 list-none">Complete more questions for tailored recommendations.</li>
              )}
            </ul>
          </div>
        </div>

        {/* Question-wise Breakdown */}
        <div className="space-y-4">
          <h3 className="text-lg font-bold text-slate-900">Question-by-Question Review</h3>
          {questions.map((q, idx) => {
            const evalStatus = q.evaluation?.status;
            const isSkipped = q.skipped || q.answerStatus === "skipped" || evalStatus === "skipped";
            const isFailed = evalStatus === "failed";

            return (
              <div
                key={idx}
                className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-3"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <span className="text-xs font-semibold text-indigo-600 uppercase">
                      Q{idx + 1} • {q.topic || "General"} • {q.difficulty || "Medium"}
                    </span>
                    <h4 className="text-base font-semibold text-slate-900 mt-1">
                      {q.question}
                    </h4>
                  </div>

                  {isSkipped ? (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-600">
                      <FaForward /> Skipped
                    </span>
                  ) : isFailed ? (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-red-50 text-red-700">
                      <FaExclamationCircle /> Evaluation Unavailable
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700">
                      <FaCheckCircle /> Score: {q.score ?? 0}/100
                    </span>
                  )}
                </div>

                {q.transcript && (
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                    <p className="text-xs font-semibold text-slate-500 uppercase mb-1">
                      Your Transcript
                    </p>
                    <p className="text-sm text-slate-800">{q.transcript}</p>
                  </div>
                )}

                {q.feedback && (
                  <p className="text-sm text-slate-700">
                    <span className="font-semibold">AI Feedback:</span> {q.feedback}
                  </p>
                )}

                {q.evaluation?.suggestedAnswer && (
                  <div className="p-3.5 rounded-xl bg-indigo-50/60 border border-indigo-100">
                    <p className="text-xs font-semibold text-indigo-700 uppercase mb-1">
                      Suggested Answer
                    </p>
                    <p className="text-sm text-slate-800">{q.evaluation.suggestedAnswer}</p>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </motion.div>
    </div>
  );
}

export default Step3Report;
