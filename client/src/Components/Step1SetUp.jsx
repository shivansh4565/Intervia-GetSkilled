import React, { useState } from "react";
import { motion } from "framer-motion";
import {
  FaUserTie,
  FaBriefcase,
  FaFileUpload,
  FaCheckCircle,
  FaSlidersH,
  FaBuilding,
  FaClipboardList,
} from "react-icons/fa";
import axios from "axios";
import { serverUrl } from "../App";
import { useDispatch, useSelector } from "react-redux";
import { setUserData } from "../redux/userSlice";
import { getAuth } from "firebase/auth";

const ROLE_OPTIONS = [
  "Frontend Developer",
  "Backend Developer",
  "Full Stack Developer",
  "Software Engineer",
  "AI/ML Engineer",
  "Data Analyst",
  "Custom Role",
];

const SKILL_OPTIONS = [
  "JavaScript",
  "React",
  "Node.js",
  "Express.js",
  "MongoDB",
  "Python",
  "C++",
  "DSA",
  "DBMS",
  "Operating Systems",
  "Computer Networks",
  "SQL",
  "System Design",
  "Machine Learning",
  "Generative AI",
];

const DIFFICULTIES = ["Easy", "Medium", "Hard"];
const QUESTION_COUNTS = [5, 10, 15];
const INTERVIEW_TYPES = ["Technical", "HR", "Behavioral", "Mixed"];

function Step1SetUp({ onStart }) {
  const { userData } = useSelector((state) => state.user);
  const dispatch = useDispatch();

  const [selectedRole, setSelectedRole] = useState("Full Stack Developer");
  const [customRole, setCustomRole] = useState("");
  const [experience, setExperience] = useState("Fresher / 0-1 years");
  const [skills, setSkills] = useState(["JavaScript", "React", "Node.js"]);
  const [difficulty, setDifficulty] = useState("Medium");
  const [questionCount, setQuestionCount] = useState(5);
  const [interviewType, setInterviewType] = useState("Technical");
  const [company, setCompany] = useState("");
  const [jobDescription, setJobDescription] = useState("");
  const [questionProvider, setQuestionProvider] = useState("gemini");

  const [resumeFile, setResumeFile] = useState(null);
  const [resumeText, setResumeText] = useState("");
  const [projects, setProjects] = useState([]);
  const [analyzing, setAnalyzing] = useState(false);
  const [analysisDone, setAnalysisDone] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const effectiveRole = selectedRole === "Custom Role" ? customRole.trim() : selectedRole;

  const toggleSkill = (skill) => {
    setSkills((prev) =>
      prev.includes(skill) ? prev.filter((s) => s !== skill) : [...prev, skill]
    );
  };

  const handleUploadResume = async () => {
    if (!resumeFile) return;
    setAnalyzing(true);
    setErrorMsg("");

    try {
      const auth = getAuth();
      const user = auth.currentUser;
      if (!user) throw new Error("Please sign in to analyze your resume.");
      const token = await user.getIdToken();

      const formData = new FormData();
      formData.append("resume", resumeFile);

      const result = await axios.post(`${serverUrl}/api/interview/resume`, formData, {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "multipart/form-data",
        },
      });

      if (result.data.role) {
        if (ROLE_OPTIONS.includes(result.data.role)) {
          setSelectedRole(result.data.role);
        } else {
          setSelectedRole("Custom Role");
          setCustomRole(result.data.role);
        }
      }
      if (result.data.experience) setExperience(result.data.experience);
      if (Array.isArray(result.data.skills) && result.data.skills.length > 0) {
        setSkills((prev) => Array.from(new Set([...prev, ...result.data.skills])));
      }
      setProjects(result.data.projects || []);
      setResumeText(result.data.resumeText || "");
      setAnalysisDone(true);
    } catch (error) {
      setErrorMsg(error.response?.data?.message || error.message || "Failed to analyze resume");
    } finally {
      setAnalyzing(false);
    }
  };

  const handleStart = async () => {
    if (!effectiveRole) {
      setErrorMsg("Please select or enter a target role.");
      return;
    }

    setLoading(true);
    setErrorMsg("");

    try {
      const auth = getAuth();
      const user = auth.currentUser;
      if (!user) throw new Error("Please sign in first.");
      const token = await user.getIdToken();

      const result = await axios.post(
        `${serverUrl}/api/interview/generate-questions`,
        {
          role: effectiveRole,
          experience,
          skills,
          difficulty,
          interviewType,
          mode: interviewType,
          questionCount,
          company,
          jobDescription,
          resumeText,
          projects,
          questionProvider,
        },
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      if (userData && typeof result.data.credits === "number") {
        dispatch(setUserData({ ...userData, credits: result.data.credits }));
      }

      onStart(result.data);
    } catch (error) {
      setErrorMsg(
        error.response?.data?.message || error.message || "Failed to start interview"
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-linear-to-br from-gray-50 to-emerald-50 py-10 px-4">
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-3 gap-6"
      >
        {/* Left/Main Configuration */}
        <div className="lg:col-span-2 bg-white rounded-3xl shadow-sm border border-gray-200 p-6 sm:p-8 space-y-6">
          <div>
            <span className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full">
              <FaSlidersH /> Interview Configuration
            </span>
            <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 mt-3">
              Configure Your AI Mock Interview
            </h1>
            <p className="text-gray-500 text-sm mt-1">
              Customize role, skills, difficulty, and question count for a tailored voice interview.
            </p>
          </div>

          {errorMsg && (
            <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
              {errorMsg}
            </div>
          )}

          {/* Role & Experience */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                <FaUserTie className="inline mr-1.5 text-indigo-600" />
                Target Role
              </label>
              <select
                value={selectedRole}
                onChange={(e) => setSelectedRole(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none"
              >
                {ROLE_OPTIONS.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
              {selectedRole === "Custom Role" && (
                <input
                  type="text"
                  value={customRole}
                  onChange={(e) => setCustomRole(e.target.value)}
                  placeholder="Enter custom role (e.g. DevOps Engineer)"
                  className="mt-2 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                />
              )}
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                <FaBriefcase className="inline mr-1.5 text-indigo-600" />
                Experience Level
              </label>
              <input
                type="text"
                value={experience}
                onChange={(e) => setExperience(e.target.value)}
                placeholder="e.g. Fresher, 1-3 years, Senior"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
              />
            </div>
          </div>

          {/* Interview Type, Difficulty, Question Count */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                Interview Type
              </label>
              <div className="grid grid-cols-2 gap-2">
                {INTERVIEW_TYPES.map((type) => (
                  <button
                    key={type}
                    type="button"
                    onClick={() => setInterviewType(type)}
                    className={`py-2 px-2.5 rounded-xl text-xs font-semibold border transition ${
                      interviewType === type
                        ? "bg-indigo-600 text-white border-indigo-600 shadow-sm"
                        : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                    }`}
                  >
                    {type}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                Difficulty
              </label>
              <div className="grid grid-cols-3 gap-2">
                {DIFFICULTIES.map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => setDifficulty(lvl)}
                    className={`py-2 px-2 rounded-xl text-xs font-semibold border transition ${
                      difficulty === lvl
                        ? "bg-slate-900 text-white border-slate-900 shadow-sm"
                        : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                    }`}
                  >
                    {lvl}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                Question Count
              </label>
              <div className="grid grid-cols-3 gap-2">
                {QUESTION_COUNTS.map((cnt) => (
                  <button
                    key={cnt}
                    type="button"
                    onClick={() => setQuestionCount(cnt)}
                    className={`py-2 px-2 rounded-xl text-xs font-semibold border transition ${
                      questionCount === cnt
                        ? "bg-emerald-600 text-white border-emerald-600 shadow-sm"
                        : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                    }`}
                  >
                    {cnt} Qs
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Skills */}
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-2">
              Focus Skills ({skills.length} selected)
            </label>
            <div className="flex flex-wrap gap-2">
              {SKILL_OPTIONS.map((skill) => {
                const active = skills.includes(skill);
                return (
                  <button
                    key={skill}
                    type="button"
                    onClick={() => toggleSkill(skill)}
                    className={`px-3 py-1.5 rounded-full text-xs font-medium border transition ${
                      active
                        ? "bg-indigo-50 text-indigo-700 border-indigo-300"
                        : "bg-white text-slate-600 border-slate-200 hover:border-slate-300"
                    }`}
                  >
                    {skill}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Optional Company & JD */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                <FaBuilding className="inline mr-1.5 text-slate-500" />
                Target Company (Optional)
              </label>
              <input
                type="text"
                value={company}
                onChange={(e) => setCompany(e.target.value)}
                placeholder="e.g. Google, Razorpay, Startup"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                Question Provider
              </label>
              <select
                value={questionProvider}
                onChange={(e) => setQuestionProvider(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
              >
                <option value="gemini">Gemini AI (Dynamic)</option>
                <option value="margdarshak">MargdarshakAI Adapter (Mock Fallback)</option>
                <option value="mock">Mock Question Bank</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1.5">
              <FaClipboardList className="inline mr-1.5 text-slate-500" />
              Job Description (Optional)
            </label>
            <textarea
              rows={3}
              value={jobDescription}
              onChange={(e) => setJobDescription(e.target.value)}
              placeholder="Paste key responsibilities or requirements from the job posting..."
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
            />
          </div>

          {/* Resume Upload */}
          <div className="p-4 rounded-2xl bg-slate-50 border border-dashed border-slate-300">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-slate-800 flex items-center gap-2">
                  <FaFileUpload className="text-indigo-600" />
                  Resume Upload (Optional PDF)
                </p>
                <p className="text-xs text-slate-500 mt-0.5">
                  Extract skills and projects automatically for personalized questions.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="file"
                  accept=".pdf"
                  onChange={(e) => {
                    setResumeFile(e.target.files?.[0] || null);
                    setAnalysisDone(false);
                  }}
                  className="text-xs text-slate-600 file:mr-2 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100"
                />
                {resumeFile && !analysisDone && (
                  <button
                    type="button"
                    onClick={handleUploadResume}
                    disabled={analyzing}
                    className="px-3.5 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 disabled:opacity-50"
                  >
                    {analyzing ? "Analyzing..." : "Analyze"}
                  </button>
                )}
                {analysisDone && (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600">
                    <FaCheckCircle /> Analyzed
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Right Summary Panel */}
        <div className="bg-white text-gray-900 border border-gray-200 rounded-3xl p-6 sm:p-8 flex flex-col justify-between shadow-sm">
          <div className="space-y-5">
            <div>
              <p className="text-xs uppercase tracking-wider text-emerald-600 font-semibold">
                Interview Summary
              </p>
              <h2 className="text-xl font-bold mt-1 text-gray-900">{effectiveRole || "Select a Role"}</h2>
              {company && <p className="text-sm text-gray-500 mt-0.5">Target: {company}</p>}
            </div>

            <div className="space-y-3 text-sm border-t border-gray-100 pt-4">
              <div className="flex justify-between">
                <span className="text-gray-500">Type</span>
                <span className="font-medium text-gray-900">{interviewType}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Difficulty</span>
                <span className="font-medium text-gray-900">{difficulty}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Questions</span>
                <span className="font-medium text-gray-900">{questionCount} Questions</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Experience</span>
                <span className="font-medium text-gray-900">{experience}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Resume</span>
                <span className="font-medium text-gray-900">{analysisDone ? "Attached" : "Optional"}</span>
              </div>
            </div>

            {skills.length > 0 && (
              <div className="border-t border-gray-100 pt-4">
                <p className="text-xs text-gray-500 mb-2">Selected Skills</p>
                <div className="flex flex-wrap gap-1.5">
                  {skills.slice(0, 8).map((s) => (
                    <span
                      key={s}
                      className="text-xs bg-emerald-50 text-emerald-700 border border-emerald-200 px-2.5 py-1 rounded-full"
                    >
                      {s}
                    </span>
                  ))}
                  {skills.length > 8 && (
                    <span className="text-xs text-gray-500 px-1">+{skills.length - 8} more</span>
                  )}
                </div>
              </div>
            )}
          </div>

          <div className="mt-8 space-y-3">
            <div className="flex justify-between text-xs text-gray-500">
              <span>Session Cost</span>
              <span>50 Credits (Available: {userData?.credits ?? 0})</span>
            </div>
            <button
              type="button"
              onClick={handleStart}
              disabled={loading || analyzing}
              className="w-full py-3.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm transition shadow-md disabled:opacity-50"
            >
              {loading ? "Generating Interview..." : "Start Voice Interview"}
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}

export default Step1SetUp;
