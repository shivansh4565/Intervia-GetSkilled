import React, { useState } from "react";
import { motion } from "framer-motion";
import { FcGoogle } from "react-icons/fc";
import { RiRobot3Fill } from "react-icons/ri";
import { signInWithPopup } from "firebase/auth";
import { auth, provider } from "../Utils/Firebase";
import axios from "axios";
import { serverUrl } from "../App";
import { useDispatch } from "react-redux";
import { setUserData } from "../redux/userSlice";
import { useNavigate } from "react-router-dom";

const Auth = ({ isModel = false }) => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const handleGoogleAuth = async () => {
    setLoading(true);
    setErrorMsg("");
    try {
      const response = await signInWithPopup(auth, provider);
      const user = response.user;
      if (!user) {
        setErrorMsg("Google user not found.");
        return;
      }

      const token = await user.getIdToken();
      const result = await axios.post(
        `${serverUrl}/api/auth/google`,
        { name: user.displayName, email: user.email, uid: user.uid },
        {
          withCredentials: true,
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      dispatch(setUserData(result.data.user));
      if (!isModel) {
        navigate("/");
      }
    } catch (error) {
      dispatch(setUserData(null));
      setErrorMsg(error.response?.data?.message || error.message || "Authentication failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className={`w-full flex items-center justify-center px-4 ${
        isModel ? "" : "min-h-screen bg-gray-50 dark:bg-black py-20"
      }`}
    >
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="w-full max-w-md p-8 rounded-3xl bg-white dark:bg-neutral-950 shadow-xl border border-gray-200 dark:border-neutral-800"
      >
        <div className="flex items-center justify-center gap-2.5 mb-6">
          <div className="bg-emerald-600 dark:bg-white text-white dark:text-black p-2.5 rounded-xl shadow-sm">
            <RiRobot3Fill size={20} />
          </div>
          <h2 className="font-bold text-xl text-gray-900 dark:text-white">
            Intervia
          </h2>
        </div>

        <h1 className="text-2xl font-bold text-center text-gray-900 dark:text-white mb-2">
          Welcome Back
        </h1>
        <p className="text-sm text-center text-gray-500 dark:text-neutral-400 mb-6">
          Sign in to start AI voice mock interviews and track your progress.
        </p>

        {errorMsg && (
          <div className="mb-4 p-3 rounded-xl bg-red-50 dark:bg-neutral-900 border border-red-200 dark:border-neutral-800 text-red-700 dark:text-red-400 text-xs text-center">
            {errorMsg}
          </div>
        )}

        <button
          type="button"
          onClick={handleGoogleAuth}
          disabled={loading}
          className="w-full flex items-center justify-center gap-3 py-3 px-4 rounded-xl border border-gray-300 dark:border-neutral-800 bg-white dark:bg-neutral-900 hover:bg-gray-50 dark:hover:bg-neutral-800 text-gray-800 dark:text-white font-semibold text-sm transition shadow-xs disabled:opacity-50"
        >
          <FcGoogle size={20} />
          <span>{loading ? "Signing in..." : "Continue with Google"}</span>
        </button>
      </motion.div>
    </div>
  );
};

export default Auth;
