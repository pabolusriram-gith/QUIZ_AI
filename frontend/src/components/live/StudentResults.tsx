import React, { useState } from "react";
import { Award, Trophy, CheckCircle, XCircle, Clock, FileText, Home, Loader2, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import api from "@/services/api";
import { toast } from "sonner";

interface StudentResultsProps {
  pin: string;
  nickname: string;
  results: any;
  onGoHome: () => void;
}

export default function StudentResults({ pin, nickname, results, onGoHome }: StudentResultsProps) {
  const [downloading, setDownloading] = useState(false);

  const handleDownloadCertificate = async () => {
    if (!results?.certificate_id) {
      toast.error("Certificate not generated for this session.");
      return;
    }
    setDownloading(true);
    try {
      // Trigger download for certificate PDF
      const response = await api.get(`/certificates/${results.certificate_id}/download`, {
        responseType: "blob"
      });
      const blob = new Blob([response.data], { type: "application/pdf" });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", `QuizVerse_Certificate_${nickname}_${pin}.pdf`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      toast.success("Certificate downloaded successfully!");
    } catch (err: any) {
      console.error(err);
      toast.error("Failed to download certificate. Please contact instructor.");
    } finally {
      setDownloading(false);
    }
  };

  const getRankEmoji = (rank: number) => {
    if (rank === 1) return "🥇";
    if (rank === 2) return "🥈";
    if (rank === 3) return "🥉";
    return "🏆";
  };

  const displayName = nickname?.trim() || "Student";
  const accuracyPct = Math.round(results?.accuracy ?? results?.percentage ?? 0);
  const correctCount = results?.correct_count ?? 0;
  const wrongCount = results?.wrong_count ?? results?.incorrect_count ?? 0;
  const timeTakenSec = results?.time_taken ?? results?.time_spent_seconds;
  const gradedQuestions: any[] = Array.isArray(results?.graded_questions) ? results.graded_questions : [];

  const formatDuration = (secs?: number | null) => {
    if (secs === null || secs === undefined) return "--";
    const total = Math.max(0, Math.round(secs));
    if (total < 60) return `${total}s`;
    const mins = Math.floor(total / 60);
    const rem = total % 60;
    return `${mins}m ${rem}s`;
  };

  return (
    <div className="w-full max-w-2xl mx-auto space-y-6 animate-fade-in">
      <div className="bg-slate-50/80 dark:bg-slate-800/90 backdrop-blur-xl border border-slate-200/80 dark:border-slate-700/80 rounded-3xl p-6 md:p-8 space-y-8 shadow-xl text-center">
        <div className="space-y-3">
          <div className="h-16 w-16 rounded-full bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-500 dark:text-amber-400 mx-auto animate-pulse">
            <Trophy className="h-8 w-8" />
          </div>
          <div className="space-y-1">
            <h2 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">Quiz Completed!</h2>
            <p className="text-slate-500 dark:text-slate-400 text-xs font-semibold">Great effort, {displayName}!</p>
          </div>
        </div>

        {/* Main score metrics */}
        <div className="grid grid-cols-2 gap-4">
          {results?.rank ? (
            <div className="bg-slate-100/70 dark:bg-slate-700/60 border border-slate-200 dark:border-slate-600/60 rounded-2xl p-4.5 text-center">
              <span className="text-[9px] font-extrabold text-slate-500 dark:text-slate-400 uppercase tracking-widest block">Final Rank</span>
              <span className="text-2xl font-black text-transparent bg-clip-text bg-gradient-to-r from-amber-500 via-purple-500 to-indigo-500 mt-1 block">
                {getRankEmoji(results.rank)} #{results.rank}
              </span>
            </div>
          ) : (
            <div className="bg-slate-100/70 dark:bg-slate-700/60 border border-slate-200 dark:border-slate-600/60 rounded-2xl p-4.5 text-center">
              <span className="text-[9px] font-extrabold text-slate-500 dark:text-slate-400 uppercase tracking-widest block">Outcome</span>
              <span className={`text-xl font-black mt-1 block ${results?.passed ? "text-emerald-600 dark:text-emerald-400" : "text-amber-600 dark:text-amber-400"}`}>
                {results?.passed ? "Passed" : "Completed"}
              </span>
            </div>
          )}
          <div className="bg-slate-100/70 dark:bg-slate-700/60 border border-slate-200 dark:border-slate-600/60 rounded-2xl p-4.5 text-center">
            <span className="text-[9px] font-extrabold text-slate-500 dark:text-slate-400 uppercase tracking-widest block">Score Earned</span>
            <span className="text-2xl font-black text-slate-900 dark:text-white mt-1 block">
              {results?.score ?? 0} <span className="text-xs text-slate-400 dark:text-slate-500 font-bold">pts</span>
            </span>
          </div>
        </div>

        {/* Accuracy and answer metrics list */}
        <div className="bg-slate-100/70 dark:bg-slate-700/60 border border-slate-200 dark:border-slate-600/60 rounded-2xl p-5 text-left text-xs font-semibold text-slate-700 dark:text-slate-300 space-y-4">
          <div className="flex justify-between items-center border-b border-slate-200 dark:border-slate-800 pb-2.5">
            <span className="text-slate-500 dark:text-slate-400 text-[10px] uppercase tracking-wider">Accuracy</span>
            <span className="text-emerald-600 dark:text-emerald-400 font-bold">{accuracyPct}%</span>
          </div>
          <div className="flex justify-between items-center border-b border-slate-200 dark:border-slate-800 pb-2.5">
            <span className="text-slate-500 dark:text-slate-400 text-[10px] uppercase tracking-wider">Correct Options</span>
            <span className="text-slate-900 dark:text-white flex items-center gap-1.5 font-bold">
              <CheckCircle className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
              <span>{correctCount} Answers</span>
            </span>
          </div>
          <div className="flex justify-between items-center border-b border-slate-200 dark:border-slate-800 pb-2.5">
            <span className="text-slate-500 dark:text-slate-400 text-[10px] uppercase tracking-wider">Incorrect Options</span>
            <span className="text-slate-900 dark:text-white flex items-center gap-1.5 font-bold">
              <XCircle className="h-4 w-4 text-rose-600 dark:text-rose-400" />
              <span>{wrongCount} Answers</span>
            </span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-slate-500 dark:text-slate-400 text-[10px] uppercase tracking-wider">Total Time Spent</span>
            <span className="text-slate-900 dark:text-white flex items-center gap-1.5 font-bold">
              <Clock className="h-4 w-4 text-cyan-600 dark:text-cyan-400" />
              <span>{formatDuration(timeTakenSec)}</span>
            </span>
          </div>
        </div>

        {/* Buttons */}
        <div className="flex flex-col sm:flex-row gap-3.5 pt-2">
          {results?.certificate_id && (
            <Button
              onClick={handleDownloadCertificate}
              disabled={downloading}
              className="flex-1 h-11 bg-gradient-to-r from-indigo-600 via-indigo-500 to-cyan-600 hover:from-indigo-550 hover:to-cyan-550 text-white font-bold rounded-xl flex items-center justify-center gap-2 cursor-pointer border-none shadow-md shadow-indigo-500/20"
            >
              {downloading ? (
                <Loader2 className="h-4.5 w-4.5 animate-spin" />
              ) : (
                <FileText className="h-4.5 w-4.5" />
              )}
              <span>Download Certificate</span>
            </Button>
          )}
          <Button
            onClick={onGoHome}
            className="flex-1 h-11 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white font-bold rounded-xl flex items-center justify-center gap-2 cursor-pointer transition-colors"
          >
            <Home className="h-4.5 w-4.5" />
            <span>Return Home</span>
          </Button>
        </div>
      </div>

      {/* Question-by-Question Review */}
      {gradedQuestions.length > 0 && (
        <div className="bg-slate-50/80 dark:bg-slate-800/90 backdrop-blur-xl border border-slate-200/80 dark:border-slate-700/80 rounded-3xl p-6 md:p-8 space-y-4 shadow-xl text-left">
          <h3 className="text-base font-bold text-slate-900 dark:text-white">Question Review</h3>
          <div className="space-y-4">
            {gradedQuestions.map((q: any, idx: number) => {
              const selectedSet = new Set<string>((q.selected_answers || []).map((x: any) => String(x)));
              const isTextType = q.question_type === "fill_in_the_blank" || q.question_type === "short_answer";
              return (
                <div
                  key={q.id || idx}
                  className="p-4 rounded-2xl bg-slate-100/70 dark:bg-slate-700/60 border border-slate-200 dark:border-slate-600/60 space-y-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <p className="text-sm font-bold text-slate-900 dark:text-white leading-snug">
                      {idx + 1}. {q.text}
                    </p>
                    <span
                      className={`shrink-0 px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                        q.is_correct
                          ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                          : "bg-rose-500/15 text-rose-600 dark:text-rose-400"
                      }`}
                    >
                      {q.is_correct ? "Correct" : "Incorrect"}
                    </span>
                  </div>

                  {isTextType ? (
                    <div className="text-xs space-y-1">
                      <div className="text-slate-600 dark:text-slate-300">
                        <span className="font-bold">Your answer:</span>{" "}
                        {q.selected_answers?.[0] ? q.selected_answers[0] : <span className="italic text-slate-400">No answer</span>}
                      </div>
                      {results?.show_answers && Array.isArray(q.options) && q.options.length > 0 && (
                        <div className="text-emerald-600 dark:text-emerald-400">
                          <span className="font-bold">Accepted answer:</span>{" "}
                          {q.options.map((o: any) => o.text).join(", ")}
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="space-y-1.5">
                      {(q.options || []).map((opt: any) => {
                        const optId = String(opt.id);
                        const isSelected = selectedSet.has(optId);
                        const isCorrectOpt = Boolean(opt.is_correct);
                        let rowClass = "bg-white/70 dark:bg-slate-900/40 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300";
                        if (results?.show_answers && isCorrectOpt) {
                          rowClass = "bg-emerald-500/10 border-emerald-500/40 text-emerald-700 dark:text-emerald-300";
                        } else if (isSelected && !q.is_correct && results?.show_answers) {
                          rowClass = "bg-rose-500/10 border-rose-500/40 text-rose-700 dark:text-rose-300";
                        } else if (isSelected) {
                          rowClass = "bg-indigo-500/10 border-indigo-500/40 text-indigo-700 dark:text-indigo-300";
                        }
                        return (
                          <div key={optId} className={`px-3 py-2 rounded-xl border text-xs flex items-center justify-between gap-2 ${rowClass}`}>
                            <span>{opt.text}</span>
                            <span className="text-[10px] font-bold shrink-0">
                              {isSelected ? "Your choice" : ""}
                              {isSelected && results?.show_answers && isCorrectOpt ? " • " : ""}
                              {results?.show_answers && isCorrectOpt ? "Correct" : ""}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {q.explanation && (
                    <div className="pt-2 border-t border-slate-200/80 dark:border-slate-700/60 text-xs text-slate-600 dark:text-slate-300 leading-relaxed whitespace-pre-line">
                      <span className="font-bold text-indigo-600 dark:text-indigo-400">Explanation: </span>
                      {q.explanation}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
export const MemoizedStudentResults = React.memo(StudentResults);
