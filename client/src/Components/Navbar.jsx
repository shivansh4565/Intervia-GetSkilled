import React, { useState, useEffect, useCallback } from "react";
import { getAuth, signOut } from "firebase/auth";
import { useDispatch, useSelector } from "react-redux";
import { motion as Motion, AnimatePresence } from "framer-motion";
import { FaLaptop, FaUserAstronaut } from "react-icons/fa6";
import { HiOutlineLogout } from "react-icons/hi";
import { BsCoin } from "react-icons/bs";
import axios from "axios";
import { Link, useLocation, useNavigate } from "react-router-dom";

import { setUserData } from "../redux/userSlice";
import Authmodel from "./Authmodel";
import { serverUrl } from "../App";

function Navbar() {
  const { userData } = useSelector((state) => state.user);

  const [showAuth, setShowAuth] = useState(false);
  const [showCreditPopup, setShowCreditPopup] = useState(false);
  const [showUserPopup, setShowUserPopup] = useState(false);

  const navigate = useNavigate();
  const location = useLocation();
  const dispatch = useDispatch();

  const fetchUser = useCallback(async () => {
    try {
      const auth = getAuth();
      const firebaseUser = auth.currentUser;
      if (!firebaseUser) {
        dispatch(setUserData(null));
        return;
      }
      const token = await firebaseUser.getIdToken();
      const res = await axios.get(`${serverUrl}/api/user/current-user`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      dispatch(setUserData(res.data));
    } catch (err) {
      console.log("User fetch error:", err.response?.data || err.message);
    }
  }, [dispatch]);

  useEffect(() => {
    if (!showAuth) {
      fetchUser();
    }
  }, [showAuth, fetchUser]);

  useEffect(() => {
    const handleClick = () => {
      setShowCreditPopup(false);
      setShowUserPopup(false);
    };
    document.addEventListener("click", handleClick);
    return () => document.removeEventListener("click", handleClick);
  }, []);

  const handleLogout = async () => {
    try {
      const auth = getAuth();
      await signOut(auth);
      dispatch(setUserData(null));
      setShowUserPopup(false);
      navigate("/");
    } catch (err) {
      console.log("Logout error:", err);
    }
  };

  const navLinks = [
    { label: "Home", path: "/" },
    { label: "Interview", path: "/interview" },
    { label: "History", path: "/history" },
    { label: "Pricing", path: "/pricing" },
  ];

  return (
    <>
      <header className="sticky top-0 z-40 w-full border-b border-gray-200 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center shadow-xs">
              <FaLaptop size={16} />
            </div>
            <span className="font-bold text-lg tracking-tight text-gray-900">
              Intervia
            </span>
          </Link>

          <nav className="hidden md:flex items-center gap-1">
            {navLinks.map((item) => {
              const active = location.pathname === item.path;
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  className={`px-3.5 py-2 rounded-xl text-sm font-medium transition ${
                    active
                      ? "bg-emerald-50 text-emerald-700"
                      : "text-gray-600 hover:bg-gray-100"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-2.5">
            {userData && (
              <div className="relative">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setShowCreditPopup((prev) => !prev);
                    setShowUserPopup(false);
                  }}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold hover:bg-emerald-100 transition"
                >
                  <BsCoin size={14} />
                  <span>{userData.credits ?? 0}</span>
                </button>

                <AnimatePresence>
                  {showCreditPopup && (
                    <Motion.div
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 6 }}
                      onClick={(e) => e.stopPropagation()}
                      className="absolute right-0 mt-2 w-56 rounded-2xl bg-white dark:bg-neutral-950 border border-gray-200 dark:border-neutral-800 shadow-xl p-4 z-50"
                    >
                      <p className="text-xs text-gray-500 dark:text-neutral-400">
                        Available Credits
                      </p>
                      <p className="text-xl font-bold text-gray-900 dark:text-white mt-0.5">
                        {userData.credits ?? 0} Credits
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          setShowCreditPopup(false);
                          navigate("/pricing");
                        }}
                        className="mt-3 w-full py-2 rounded-xl bg-emerald-600 dark:bg-white hover:bg-emerald-700 dark:hover:bg-neutral-200 text-white dark:text-black text-xs font-semibold transition"
                      >
                        Buy More Credits
                      </button>
                    </Motion.div>
                  )}
                </AnimatePresence>
              </div>
            )}

            {userData ? (
              <div className="relative">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setShowUserPopup((prev) => !prev);
                    setShowCreditPopup(false);
                  }}
                  className="flex items-center gap-2 px-3 py-1.5 rounded-xl border border-gray-200 bg-white hover:bg-gray-50 text-gray-800 text-sm font-medium transition"
                >
                  <FaUserAstronaut className="text-emerald-600" />
                  <span className="hidden sm:inline max-w-[110px] truncate">
                    {userData.name || "User"}
                  </span>
                </button>

                <AnimatePresence>
                  {showUserPopup && (
                    <Motion.div
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 6 }}
                      onClick={(e) => e.stopPropagation()}
                      className="absolute right-0 mt-2 w-52 rounded-2xl bg-white dark:bg-neutral-950 border border-gray-200 dark:border-neutral-800 shadow-xl p-2 z-50"
                    >
                      <div className="px-3 py-2 border-b border-gray-100 dark:border-neutral-800">
                        <p className="text-xs font-semibold text-gray-900 dark:text-white truncate">
                          {userData.name}
                        </p>
                        <p className="text-[11px] text-gray-500 dark:text-neutral-400 truncate">
                          {userData.email}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setShowUserPopup(false);
                          navigate("/history");
                        }}
                        className="w-full text-left px-3 py-2 rounded-xl text-xs font-medium text-gray-700 dark:text-neutral-300 hover:bg-gray-100 dark:hover:bg-neutral-900 mt-1"
                      >
                        Interview History
                      </button>
                      <button
                        type="button"
                        onClick={handleLogout}
                        className="w-full text-left px-3 py-2 rounded-xl text-xs font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-neutral-900 flex items-center gap-2"
                      >
                        <HiOutlineLogout size={15} /> Sign Out
                      </button>
                    </Motion.div>
                  )}
                </AnimatePresence>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setShowAuth(true)}
                className="px-4 py-2 rounded-xl bg-emerald-600 dark:bg-white hover:bg-emerald-700 dark:hover:bg-neutral-200 text-white dark:text-black text-xs sm:text-sm font-semibold transition"
              >
                Sign In
              </button>
            )}
          </div>
        </div>
      </header>

      {showAuth && <Authmodel onClose={() => setShowAuth(false)} />}
    </>
  );
}

export default Navbar;
