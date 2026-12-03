import React, { useEffect, useState } from "react";
import axios from "axios";
import { getAuth, onAuthStateChanged } from "firebase/auth";
import Step1SetUp from "../Components/Step1SetUp";
import Step2Interview from "../Components/Step2Interview";
import Step3Report from "../Components/Step3Report";
import Navbar from "../Components/Navbar";
import { serverUrl } from "../App";

function InterviewPage() {
  const [step, setStep] = useState(1);
  const [interviewData, setInterviewData] = useState(null);
  const [activeSession, setActiveSession] = useState(null);
  const [checkingSession, setCheckingSession] = useState(true);

  useEffect(() => {
    const auth = getAuth();
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (!firebaseUser) {
        setCheckingSession(false);
        return;
      }
      try {
        const token = await firebaseUser.getIdToken();
        const res = await axios.get(`${serverUrl}/api/interview/active`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.data?.activeInterview) {
          setActiveSession(res.data.activeInterview);
        }
      } catch (err) {
        console.error("Failed to check active interview:", err.message);
      } finally {
        setCheckingSession(false);
      }
    });

    return () => unsubscribe();
  }, []);

  const handleResumeSession = () => {
    if (!activeSession) return;
    setInterviewData({
      interviewId: activeSession._id,
      ...activeSession,
      questions: activeSession.questions || [],
    });
    setActiveSession(null);
    setStep(2);
  };

  return (
    <div className="min-h-screen bg-linear-to-br from-gray-50 to-emerald-50">
      <Navbar />
      {step === 1 && activeSession && !checkingSession && (
        <div className="max-w-4xl mx-auto pt-6 px-4">
          <div className="bg-indigo-950 text-white rounded-2xl p-5 shadow-lg flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border border-indigo-800">
            <div>
              <p className="text-xs uppercase tracking-wider text-indigo-300 font-semibold">
                Interrupted Session Found
              </p>
              <h3 className="text-lg font-semibold mt-0.5">
                {activeSession.role} ({activeSession.interviewType || activeSession.mode} • {activeSession.difficulty || "Medium"})
              </h3>
              <p className="text-sm text-indigo-200">
                Question {(activeSession.currentQuestionIndex || 0) + 1} of {activeSession.questions?.length || 0}
              </p>
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={() => setActiveSession(null)}
                className="px-4 py-2 rounded-xl text-sm font-medium bg-indigo-900 hover:bg-indigo-800 text-indigo-100 transition"
              >
                Start New
              </button>
              <button
                onClick={handleResumeSession}
                className="px-5 py-2 rounded-xl text-sm font-semibold bg-emerald-500 hover:bg-emerald-400 text-slate-950 transition shadow"
              >
                Resume Interview
              </button>
            </div>
          </div>
        </div>
      )}

      {step === 1 && (
        <Step1SetUp
          onStart={(data) => {
            setActiveSession(null);
            setInterviewData(data);
            setStep(2);
          }}
        />
      )}

      {step === 2 && interviewData && (
        <Step2Interview
          interviewData={interviewData}
          onFinish={(report) => {
            setInterviewData(report);
            setStep(3);
          }}
        />
      )}

      {step === 3 && (
        <Step3Report
          report={interviewData}
          interviewId={interviewData?.interviewId || interviewData?._id}
        />
      )}
    </div>
  );
}

export default InterviewPage;
