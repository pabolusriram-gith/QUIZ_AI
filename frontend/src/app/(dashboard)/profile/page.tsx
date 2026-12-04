"use client";

import React from "react";
import { useAuth } from "@/context/AuthContext";
import PageHeader from "@/components/layout/PageHeader";
import { motion } from "framer-motion";
import { User, Mail, ShieldAlert, Calendar } from "lucide-react";

export default function ProfilePage() {
  const { currentUser, switchRole } = useAuth();

  // Derive initials
  const initials = currentUser?.full_name
    ? currentUser.full_name.split(" ").map(n => n[0]).join("").substring(0, 2).toUpperCase()
    : currentUser?.email[0].toUpperCase();

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Reusable page header */}
      <PageHeader
        title="Profile"
        description={
          currentUser?.role === "student"
            ? "View and verify your student identity details."
            : "View and verify your teacher identity details."
        }
      />

      {/* Profile Card */}
      <motion.div
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="glass-panel border-border shadow-[0_12px_40px_-12px_rgba(0,0,0,0.08)] dark:shadow-[0_12px_40px_-12px_rgba(0,0,0,0.25)] rounded-3xl p-6 md:p-8 space-y-8"
      >
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-6 pb-8 border-b border-border">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-tr from-indigo-600 to-cyan-600 font-extrabold text-white text-xl shadow-lg shadow-indigo-500/20">
            {initials}
          </div>
          <div>
            <h3 className="text-xl font-bold text-foreground font-display">
              {currentUser?.full_name || (currentUser?.role === "student" ? "QuizVerse Student" : "QuizVerse Teacher")}
            </h3>
            <p className="text-sm text-muted-foreground font-medium mt-0.5">{currentUser?.email}</p>
          </div>
        </div>
 
        {currentUser && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="p-4 rounded-xl bg-black/5 dark:bg-white/3 border border-border space-y-1">
              <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest flex items-center gap-1.5">
                <User className="h-3.5 w-3.5 text-indigo-500 dark:text-indigo-400" />
                <span>Full Name</span>
              </span>
              <span className="text-sm text-foreground/80 font-semibold block pt-1">{currentUser.full_name || "Not set"}</span>
            </div>
 
            <div className="p-4 rounded-xl bg-black/5 dark:bg-white/3 border border-border space-y-1">
              <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest flex items-center gap-1.5">
                <Mail className="h-3.5 w-3.5 text-cyan-600 dark:text-cyan-400" />
                <span>Account Email</span>
              </span>
              <span className="text-sm text-foreground/80 font-semibold block pt-1">{currentUser.email}</span>
            </div>
 
            <div className="p-4 rounded-xl bg-black/5 dark:bg-white/3 border border-border space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest flex items-center gap-1.5">
                  <ShieldAlert className="h-3.5 w-3.5 text-rose-600 dark:text-rose-400" />
                  <span>Role Type</span>
                </span>
                <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-indigo-500/10 text-indigo-500 border border-indigo-500/20 capitalize">
                  {currentUser.role}
                </span>
              </div>
              <p className="text-xs text-muted-foreground">
                {currentUser.role === "teacher"
                  ? "Educator account: create AI quizzes, launch live arenas, and view student analytics."
                  : "Student account: take quizzes and monitor personal learning progress."}
              </p>
              <button
                type="button"
                onClick={async () => {
                  try {
                    const targetRole = currentUser.role === "teacher" ? "student" : "teacher";
                    await switchRole(targetRole);
                    window.location.reload();
                  } catch (e) {
                    console.error("Failed to switch role", e);
                  }
                }}
                className="w-full py-2 px-3 text-xs font-bold text-white bg-gradient-to-r from-indigo-600 to-cyan-600 hover:from-indigo-500 hover:to-cyan-500 rounded-lg shadow-sm transition-all cursor-pointer"
              >
                Switch to {currentUser.role === "teacher" ? "Student" : "Teacher"} Mode
              </button>
            </div>
 
            <div className="p-4 rounded-xl bg-black/5 dark:bg-white/3 border border-border space-y-1">
              <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest flex items-center gap-1.5">
                <Calendar className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                <span>Account Created At</span>
              </span>
              <span className="text-sm text-foreground/80 font-semibold block pt-1">
                {new Date(currentUser.created_at).toLocaleDateString(undefined, {
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric'
                })}
              </span>
            </div>
          </div>
        )}
      </motion.div>
    </div>
  );
}
