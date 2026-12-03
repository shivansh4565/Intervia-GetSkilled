import React, { useEffect, useRef, useState, useCallback } from "react";
import maleVideo from "../assets/Videos/male-ai.mp4";
import femaleVideo from "../assets/Videos/female-ai.mp4";
import Timer from "./Timer";
import { motion } from "framer-motion";
import {
  FaMicrophone,
  FaMicrophoneSlash,
  FaRedo,
  FaStop,
  FaForward,
  FaCheck,
  FaExclamationTriangle,
  FaVolumeUp,
} from "react-icons/fa";
import axios from "axios";
import { serverUrl } from "../App";
import { getAuth } from "firebase/auth";

const VOICE_STATES = {
  READY: "READY",
  SPEAKING: "SPEAKING",
  LISTENING: "LISTENING",
  PROCESSING: "PROCESSING",
  ANSWER_REVIEW: "ANSWER_REVIEW",
  COMPLETED: "COMPLETED",
  ERROR: "ERROR",
};

function Step2Interview({ interviewData, onFinish }) {
  const interviewId = interviewData?.interviewId || interviewData?._id;
  const questions = interviewData?.questions || [];

  const [currentIndex, setCurrentIndex] = useState(
    interviewData?.currentQuestionIndex || 0
  );
  const currentQuestion = questions[currentIndex] || null;

  const [voiceState, setVoiceState] = useState(VOICE_STATES.READY);
  const [gender, setGender] = useState("female");
  const [timeLeft, setTimeLeft] = useState(currentQuestion?.timeLimit || 120);

  const [answerText, setAnswerText] = useState("");
  const [interimText, setInterimText] = useState("");
  const [micPermissionError, setMicPermissionError] = useState("");
  const [speechSupported, setSpeechSupported] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");
  const [evaluationResult, setEvaluationResult] = useState(null);
  const [evaluationFailed, setEvaluationFailed] = useState(false);

  const videoRef = useRef(null);
  const recognitionRef = useRef(null);
  const isListeningRef = useRef(false);
  const isSubmittingRef = useRef(false);
  const currentIndexRef = useRef(currentIndex);

  useEffect(() => {
    currentIndexRef.current = currentIndex;
  }, [currentIndex]);

  useEffect(() => {
    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setSpeechSupported(false);
    }
    return () => {
      stopSpeaking();
      stopListening();
    };
  }, []);

  // Sync video playback with SPEAKING state
  useEffect(() => {
    if (!videoRef.current) return;
    if (voiceState === VOICE_STATES.SPEAKING) {
      videoRef.current.play().catch(() => {});
    } else {
      videoRef.current.pause();
    }
  }, [voiceState, gender]);

  // Countdown timer
  useEffect(() => {
    if (!currentQuestion) return;
    setTimeLeft(currentQuestion.timeLimit || 120);
  }, [currentIndex, currentQuestion]);

  useEffect(() => {
    if (
      voiceState === VOICE_STATES.COMPLETED ||
      voiceState === VOICE_STATES.ANSWER_REVIEW ||
      voiceState === VOICE_STATES.PROCESSING
    ) {
      return;
    }

    const timer = setInterval(() => {
      setTimeLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);

    return () => clearInterval(timer);
  }, [voiceState, currentIndex]);

  const stopSpeaking = useCallback(() => {
    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
  }, []);

  const speakQuestion = useCallback(
    (text) => {
      if (!text || !("speechSynthesis" in window)) {
        setVoiceState(VOICE_STATES.READY);
        return;
      }

      stopSpeaking();
      const utterance = new SpeechSynthesisUtterance(text);
      const voices = window.speechSynthesis.getVoices();
      if (voices.length > 0) {
        const preferred = voices.find((v) =>
          gender === "female"
            ? /female|samantha|victoria|zira|google us english/i.test(v.name)
            : /male|daniel|david|alex|google uk english male/i.test(v.name)
        );
        if (preferred) utterance.voice = preferred;
      }

      utterance.rate = 0.98;
      utterance.pitch = 1.0;

      utterance.onstart = () => {
        setVoiceState(VOICE_STATES.SPEAKING);
      };
      utterance.onend = () => {
        setVoiceState((prev) =>
          prev === VOICE_STATES.SPEAKING ? VOICE_STATES.READY : prev
        );
      };
      utterance.onerror = () => {
        setVoiceState(VOICE_STATES.READY);
      };

      window.speechSynthesis.speak(utterance);
    },
    [gender, stopSpeaking]
  );

  // Auto-speak when question changes
  useEffect(() => {
    if (currentQuestion?.question) {
      setAnswerText(currentQuestion.answer || "");
      setInterimText("");
      setEvaluationResult(
        currentQuestion.evaluation?.status === "evaluated"
          ? currentQuestion.evaluation
          : null
      );
      setEvaluationFailed(currentQuestion.evaluation?.status === "failed");
      setErrorMsg("");
      speakQuestion(currentQuestion.question);
    }
  }, [currentIndex]);

  const stopListening = useCallback(() => {
    isListeningRef.current = false;
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore
      }
      recognitionRef.current = null;
    }
    setInterimText("");
    setVoiceState((prev) =>
      prev === VOICE_STATES.LISTENING ? VOICE_STATES.READY : prev
    );
  }, []);

  const startListening = async () => {
    if (isListeningRef.current) return;
    setErrorMsg("");
    setMicPermissionError("");

    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setSpeechSupported(false);
      setMicPermissionError(
        "Speech recognition is not supported in this browser. Please type your answer below."
      );
      return;
    }

    try {
      await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      setMicPermissionError(
        "Microphone permission denied. Please allow microphone access or type your answer manually."
      );
      setVoiceState(VOICE_STATES.ERROR);
      return;
    }

    stopSpeaking();

    const recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = "en-US";

    recognition.onstart = () => {
      isListeningRef.current = true;
      setVoiceState(VOICE_STATES.LISTENING);
    };

    recognition.onresult = (event) => {
      let finalChunk = "";
      let interimChunk = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const transcript = event.results[i][0].transcript;
        if (event.results[i].isFinal) {
          finalChunk += transcript + " ";
        } else {
          interimChunk += transcript;
        }
      }
      if (finalChunk) {
        setAnswerText((prev) => (prev ? `${prev.trim()} ${finalChunk.trim()}` : finalChunk.trim()));
      }
      setInterimText(interimChunk);
    };

    recognition.onerror = (event) => {
      if (event.error === "not-allowed" || event.error === "service-not-allowed") {
        setMicPermissionError("Microphone access was denied.");
      } else if (event.error === "network") {
        setErrorMsg("Network error during speech recognition. Your partial transcript is preserved.");
      } else if (event.error !== "aborted") {
        setErrorMsg(`Speech recognition error: ${event.error}`);
      }
      isListeningRef.current = false;
      setInterimText("");
      setVoiceState(VOICE_STATES.READY);
    };

    recognition.onend = () => {
      isListeningRef.current = false;
      setInterimText("");
      setVoiceState((prev) =>
        prev === VOICE_STATES.LISTENING ? VOICE_STATES.READY : prev
      );
    };

    recognitionRef.current = recognition;
    recognition.start();
  };

  const getToken = async () => {
    const auth = getAuth();
    const user = auth.currentUser;
    if (!user) throw new Error("Authentication required");
    return await user.getIdToken();
  };

  const handleSubmitAnswer = async () => {
    if (isSubmittingRef.current) return;
    const trimmed = answerText.trim();
    if (!trimmed) {
      setErrorMsg("Please record or type an answer before submitting, or click Skip Question.");
      return;
    }

    stopListening();
    stopSpeaking();
    isSubmittingRef.current = true;
    setVoiceState(VOICE_STATES.PROCESSING);
    setErrorMsg("");
    setEvaluationFailed(false);

    try {
      const token = await getToken();
      const timeTaken = (currentQuestion?.timeLimit || 120) - timeLeft;

      const res = await axios.post(
        `${serverUrl}/api/interview/submit-answer`,
        {
          interviewId,
          questionIndex: currentIndexRef.current,
          answer: trimmed,
          transcript: trimmed,
          timeTaken,
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      setEvaluationResult(res.data.evaluation);
      setVoiceState(VOICE_STATES.ANSWER_REVIEW);
    } catch (error) {
      if (error.response?.data?.evaluationFailed) {
        setEvaluationFailed(true);
        setErrorMsg(
          error.response.data.message ||
            "Answer saved, but AI evaluation failed. You can retry evaluation."
        );
        setVoiceState(VOICE_STATES.ERROR);
      } else {
        setErrorMsg(error.response?.data?.message || "Failed to submit answer.");
        setVoiceState(VOICE_STATES.READY);
      }
    } finally {
      isSubmittingRef.current = false;
    }
  };

  const handleRetryEvaluation = async () => {
    if (isSubmittingRef.current) return;
    isSubmittingRef.current = true;
    setVoiceState(VOICE_STATES.PROCESSING);
    setErrorMsg("");

    try {
      const token = await getToken();
      const res = await axios.post(
        `${serverUrl}/api/interview/evaluate-answer`,
        {
          interviewId,
          questionIndex: currentIndexRef.current,
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setEvaluationFailed(false);
      setEvaluationResult(res.data.evaluation);
      setVoiceState(VOICE_STATES.ANSWER_REVIEW);
    } catch (error) {
      setErrorMsg(error.response?.data?.message || "Evaluation retry failed.");
      setVoiceState(VOICE_STATES.ERROR);
    } finally {
      isSubmittingRef.current = false;
    }
  };

  const handleSkipQuestion = async () => {
    stopListening();
    stopSpeaking();
    setVoiceState(VOICE_STATES.PROCESSING);
    try {
      const token = await getToken();
      await axios.post(
        `${serverUrl}/api/interview/skip-question`,
        { interviewId, questionIndex: currentIndex },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      handleNextOrFinish();
    } catch (error) {
      setErrorMsg(error.response?.data?.message || "Failed to skip question.");
      setVoiceState(VOICE_STATES.READY);
    }
  };

  const handleEndInterview = async () => {
    stopListening();
    stopSpeaking();
    setVoiceState(VOICE_STATES.PROCESSING);
    try {
      const token = await getToken();
      const res = await axios.post(
        `${serverUrl}/api/interview/finish`,
        { interviewId },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setVoiceState(VOICE_STATES.COMPLETED);
      onFinish(res.data);
    } catch (error) {
      setErrorMsg(error.response?.data?.message || "Failed to finish interview.");
      setVoiceState(VOICE_STATES.READY);
    }
  };

  const handleNextOrFinish = () => {
    if (currentIndex + 1 < questions.length) {
      setCurrentIndex((prev) => prev + 1);
      setVoiceState(VOICE_STATES.READY);
    } else {
      handleEndInterview();
    }
  };

  if (!currentQuestion) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 p-6">
        <div className="bg-white p-8 rounded-2xl shadow text-center">
          <p className="text-slate-700 font-medium">No interview questions found.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-linear-to-br from-gray-50 to-emerald-50 text-gray-900 py-6 px-4">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Top Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 bg-white border border-gray-200 rounded-2xl px-5 py-3.5 shadow-sm">
          <div>
            <p className="text-xs text-emerald-700 font-semibold uppercase tracking-wider">
              {interviewData?.role} • {interviewData?.interviewType || interviewData?.mode}
            </p>
            <h2 className="text-sm sm:text-base font-semibold text-gray-900">
              Question {currentIndex + 1} of {questions.length}
              <span className="ml-2 text-xs px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700">
                {currentQuestion.difficulty || "Medium"}
              </span>
            </h2>
          </div>

          <div className="flex items-center gap-4">
            <div className="text-xs px-3 py-1 rounded-full bg-gray-100 text-gray-700 font-mono">
              State: <span className="text-emerald-600 font-semibold">{voiceState}</span>
            </div>
            <Timer timeLeft={timeLeft} totalTime={currentQuestion.timeLimit || 120} />
            <button
              type="button"
              onClick={handleEndInterview}
              className="px-4 py-2 rounded-xl bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 text-xs font-semibold transition"
            >
              End Interview
            </button>
          </div>
        </div>

        {/* Main Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left: AI Interviewer Avatar */}
          <div className="lg:col-span-5 bg-white border border-gray-200 rounded-3xl p-5 flex flex-col justify-between space-y-4 shadow-sm">
            <div className="relative rounded-2xl overflow-hidden bg-gray-900 aspect-video border border-gray-200">
              <video
                ref={videoRef}
                src={gender === "female" ? femaleVideo : maleVideo}
                loop
                muted
                playsInline
                className="w-full h-full object-cover"
              />
              {voiceState === VOICE_STATES.SPEAKING && (
                <div className="absolute bottom-3 left-3 flex items-center gap-2 bg-indigo-600/90 backdrop-blur px-3 py-1.5 rounded-full text-xs font-semibold">
                  <FaVolumeUp className="animate-pulse" /> AI Speaking...
                </div>
              )}
              {voiceState === VOICE_STATES.LISTENING && (
                <div className="absolute bottom-3 left-3 flex items-center gap-2 bg-emerald-600/90 backdrop-blur px-3 py-1.5 rounded-full text-xs font-semibold">
                  <span className="w-2 h-2 rounded-full bg-white animate-ping" /> Listening...
                </div>
              )}
            </div>

            <div className="flex items-center justify-between gap-2">
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setGender("female")}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium ${
                    gender === "female"
                      ? "bg-indigo-600 text-white"
                      : "bg-slate-800 text-slate-300"
                  }`}
                >
                  Female AI
                </button>
                <button
                  type="button"
                  onClick={() => setGender("male")}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium ${
                    gender === "male"
                      ? "bg-indigo-600 text-white"
                      : "bg-slate-800 text-slate-300"
                  }`}
                >
                  Male AI
                </button>
              </div>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => speakQuestion(currentQuestion.question)}
                  className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium flex items-center gap-1.5"
                >
                  <FaRedo /> Repeat
                </button>
                {voiceState === VOICE_STATES.SPEAKING && (
                  <button
                    type="button"
                    onClick={stopSpeaking}
                    className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium flex items-center gap-1.5"
                  >
                    <FaStop /> Stop
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Right: Question, Transcript & Controls */}
          <div className="lg:col-span-7 bg-white border border-gray-200 rounded-3xl p-6 flex flex-col justify-between space-y-5 shadow-sm">
            <div>
              <span className="text-xs font-semibold text-emerald-600 uppercase tracking-wider">
                {currentQuestion.topic || "Interview Question"}
              </span>
              <h3 className="text-lg sm:text-xl font-semibold text-gray-900 mt-1.5 leading-relaxed">
                {currentQuestion.question}
              </h3>
            </div>

            {(micPermissionError || errorMsg) && (
              <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-200 text-xs flex items-start gap-2.5">
                <FaExclamationTriangle className="mt-0.5 shrink-0 text-amber-400" />
                <div>
                  <p>{micPermissionError || errorMsg}</p>
                  {evaluationFailed && (
                    <button
                      type="button"
                      onClick={handleRetryEvaluation}
                      className="mt-2 px-3 py-1 rounded-lg bg-amber-500 text-slate-950 font-semibold text-xs hover:bg-amber-400"
                    >
                      Retry Gemini Evaluation
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* Transcript / Manual Input */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                  Your Answer (Editable Transcript)
                </label>
                {!speechSupported && (
                  <span className="text-xs text-amber-400">
                    Voice input unavailable — manual mode
                  </span>
                )}
              </div>
              <textarea
                rows={5}
                value={interimText ? `${answerText} ${interimText}`.trim() : answerText}
                onChange={(e) => {
                  setInterimText("");
                  setAnswerText(e.target.value);
                }}
                disabled={voiceState === VOICE_STATES.PROCESSING}
                placeholder="Click 'Start Recording' to speak your answer, or type directly here..."
                className="w-full rounded-2xl bg-gray-50 border border-gray-200 p-4 text-sm text-gray-900 focus:ring-2 focus:ring-emerald-500 outline-none resize-none"
              />
            </div>

            {/* Evaluation Preview */}
            {voiceState === VOICE_STATES.ANSWER_REVIEW && evaluationResult && (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 space-y-2"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-emerald-400 uppercase">
                    AI Evaluation Complete
                  </span>
                  <span className="text-sm font-bold text-white">
                    Score: {evaluationResult.overallScore}/100
                  </span>
                </div>
                <p className="text-xs text-slate-200 leading-relaxed">
                  {evaluationResult.feedback}
                </p>
              </motion.div>
            )}

            {/* Action Buttons */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-800">
              <div className="flex items-center gap-2.5">
                {voiceState !== VOICE_STATES.LISTENING ? (
                  <button
                    type="button"
                    onClick={startListening}
                    disabled={voiceState === VOICE_STATES.PROCESSING}
                    className="px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-xs sm:text-sm flex items-center gap-2 transition disabled:opacity-50"
                  >
                    <FaMicrophone /> Start Recording
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={stopListening}
                    className="px-4 py-2.5 rounded-xl bg-red-500 hover:bg-red-400 text-white font-semibold text-xs sm:text-sm flex items-center gap-2 transition"
                  >
                    <FaMicrophoneSlash /> Stop Recording
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleSkipQuestion}
                  disabled={voiceState === VOICE_STATES.PROCESSING}
                  className="px-3.5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs sm:text-sm font-medium flex items-center gap-1.5 transition"
                >
                  <FaForward /> Skip
                </button>
              </div>

              {voiceState === VOICE_STATES.ANSWER_REVIEW ? (
                <button
                  type="button"
                  onClick={handleNextOrFinish}
                  className="px-5 py-2.5 rounded-xl bg-indigo-500 hover:bg-indigo-400 text-white font-semibold text-xs sm:text-sm transition"
                >
                  {currentIndex + 1 < questions.length ? "Next Question →" : "Finish & View Report"}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleSubmitAnswer}
                  disabled={voiceState === VOICE_STATES.PROCESSING}
                  className="px-5 py-2.5 rounded-xl bg-indigo-500 hover:bg-indigo-400 text-white font-semibold text-xs sm:text-sm flex items-center gap-2 transition disabled:opacity-50"
                >
                  <FaCheck />
                  {voiceState === VOICE_STATES.PROCESSING ? "Evaluating..." : "Submit Answer"}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Step2Interview;
