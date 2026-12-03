import React, { useEffect, useState } from "react";
import { getAuth, onAuthStateChanged } from "firebase/auth";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { serverUrl } from "../App";
import { FaArrowLeft, FaPlus, FaCalendarAlt } from "react-icons/fa";
import Navbar from "../Components/Navbar";

function InterviewHistory() {
  const [interviews, setInterviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    const auth = getAuth();
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      try {
        if (!user) {
          setError("Please sign in to view your interview history.");
          setLoading(false);
          return;
        }
        const token = await user.getIdToken();
        const result = await axios.get(`${serverUrl}/api/interview/get-interview`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        setInterviews(Array.isArray(result.data) ? result.data : []);
      } catch (err) {
        setError(err.response?.data?.message || "Failed to load interview history.");
      } finally {
        setLoading(false);
      }
    });

    return () => unsubscribe();
  }, []);

  return (
    <div className="min-h-screen bg-linear-to-br from-gray-50 to-emerald-50">
      <Navbar />
      <div className="max-w-5xl mx-auto px-4 py-10">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
          <div className="flex items-center gap-3">
            <button
              onClick={() => navigate("/")}
              className="p-2.5 rounded-xl bg-white border border-gray-200 text-gray-700 hover:bg-gray-100 transition"
            >
              <FaArrowLeft />
            </button>
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">
                Interview History
              </h1>
              <p className="text-sm text-gray-500">
                Track your past mock interviews and performance reports.
              </p>
            </div>
          </div>

          <button
            onClick={() => navigate("/interview")}
            className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold flex items-center gap-2 transition shadow-xs"
          >
            <FaPlus size={12} /> New Interview
          </button>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[1, 2, 3, 4].map((n) => (
              <div
                key={n}
                className="h-32 rounded-2xl bg-white border border-gray-200 animate-pulse"
              />
            ))}
          </div>
        ) : error ? (
          <div className="p-6 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-sm">
            {error}
          </div>
        ) : interviews.length === 0 ? (
          <div className="bg-white border border-gray-200 rounded-3xl p-12 text-center">
            <h3 className="text-lg font-semibold text-gray-900">
              No interviews yet
            </h3>
            <p className="text-sm text-gray-500 mt-1 mb-6">
              Start your first AI voice mock interview to see your analytics here.
            </p>
            <button
              onClick={() => navigate("/interview")}
              className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold transition"
            >
              Start Mock Interview
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {interviews.map((item) => {
              const isCompleted =
                item.sessionStatus === "completed" || item.status === "completed";
              return (
                <div
                  key={item._id}
                  onClick={() => navigate(`/report/${item._id}`)}
                  className="cursor-pointer bg-white border border-gray-200 hover:border-emerald-400 rounded-2xl p-5 shadow-xs hover:shadow-md transition flex flex-col justify-between gap-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="font-bold text-gray-900 text-base">
                        {item.role}
                      </h3>
                      <p className="text-xs text-gray-500 mt-0.5">
                        {item.interviewType || item.mode} • {item.difficulty || "Medium"}
                        {item.company ? ` • ${item.company}` : ""}
                      </p>
                    </div>
                    <span
                      className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                        isCompleted
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-amber-50 text-amber-700"
                      }`}
                    >
                      {isCompleted ? "Completed" : "In Progress"}
                    </span>
                  </div>

                  <div className="flex items-center justify-between pt-3 border-t border-gray-100 text-xs">
                    <span className="text-gray-500 flex items-center gap-1.5">
                      <FaCalendarAlt />
                      {new Date(item.createdAt).toLocaleDateString()}
                    </span>
                    <span className="font-bold text-emerald-600">
                      Score: {item.finalScore ?? 0}/100
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

export default InterviewHistory;
