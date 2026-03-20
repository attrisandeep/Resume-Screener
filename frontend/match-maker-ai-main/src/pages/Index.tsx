import { useState } from "react";
import { rankResumes, uploadFiles } from "@/lib/api";
import type { RankResponse, RankedCandidate, UploadResponse } from "@/types/api";
import UploadForm from "@/components/UploadForm";
import MatchAnalysis from "@/components/MatchAnalysis";
import ChatPanel from "@/components/ChatPanel";
import RankingPanel from "@/components/RankingPanel";
import AnimatedBackground from "@/components/AnimatedBackground";
import { AlertCircle, ScanSearch, ArrowLeft, Sparkles } from "lucide-react";

export default function Index() {
  const [result, setResult] = useState<UploadResponse | null>(null);
  const [rankingResult, setRankingResult] = useState<RankResponse | null>(null);
  const [selectedCandidate, setSelectedCandidate] = useState<RankedCandidate | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");

  const handleUpload = async (resumes: File[], jd: File) => {
    setIsUploading(true);
    setUploadError("");
    try {
      if (resumes.length > 1) {
        const data = await rankResumes(resumes, jd);
        setRankingResult(data);
        const topCandidate = data.rankedCandidates[0] ?? null;
        setSelectedCandidate(topCandidate);
        setResult(topCandidate);
      } else {
        const data = await uploadFiles(resumes[0], jd);
        setResult(data);
        setRankingResult(null);
        setSelectedCandidate(null);
      }
    } catch (err: unknown) {
      setUploadError(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setIsUploading(false);
    }
  };

  const handleReset = () => {
    setResult(null);
    setRankingResult(null);
    setSelectedCandidate(null);
    setUploadError("");
  };

  const activeAnalysis = selectedCandidate ?? result;

  return (
    <div className="relative min-h-screen">
      <AnimatedBackground />

      {/* Header */}
      <header className="sticky top-0 z-50 border-b border-white/[0.06] bg-background/60 backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-3 sm:px-6">
          <div className="relative">
            <div className="absolute inset-0 rounded-xl bg-primary/30 blur-lg" />
            <div className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-primary-foreground">
              <ScanSearch className="h-5 w-5" />
            </div>
          </div>
          <div>
            <h1 className="text-sm font-bold text-foreground leading-tight tracking-tight">
              Resume Screener
            </h1>
            <p className="text-[10px] text-muted-foreground leading-tight tracking-wide uppercase">
              Intelligent Matching
            </p>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        {!result ? (
          <div className="mx-auto max-w-xl">
            {/* Hero */}
            <div className="mb-10 text-center animate-fade-in">
              <div className="mx-auto mb-5 relative inline-block">
                <div className="absolute inset-0 rounded-3xl bg-primary/20 blur-2xl animate-pulse-glow" />
                <div className="relative flex h-20 w-20 items-center justify-center rounded-3xl glass border-primary/20">
                  <Sparkles className="h-10 w-10 text-primary" />
                </div>
              </div>
              <h2 className="text-4xl font-black tracking-tight sm:text-5xl">
                <span className="gradient-text">Screen</span>{" "}
                <span className="text-foreground">Candidates</span>
              </h2>
              <h2 className="text-4xl font-black tracking-tight sm:text-5xl mt-1">
                <span className="text-foreground">in</span>{" "}
                <span className="gradient-text-warm">Seconds</span>
              </h2>
              <p className="mt-4 text-sm text-muted-foreground leading-relaxed max-w-sm mx-auto">
                Upload a resume and job description — our AI analyzes fit,
                surfaces strengths and gaps, and answers your questions.
              </p>
            </div>

            <UploadForm onUpload={handleUpload} isLoading={isUploading} />

            {uploadError && (
              <div className="mt-4 flex animate-fade-in items-center gap-2 rounded-xl bg-destructive/10 border border-destructive/20 px-4 py-3 text-sm text-destructive">
                <AlertCircle className="h-4 w-4 shrink-0" />
                {uploadError}
              </div>
            )}

            {/* Trust badges */}
            <div className="mt-8 flex items-center justify-center gap-6 text-[11px] text-muted-foreground opacity-0 animate-fade-in" style={{ animationDelay: '400ms', animationFillMode: 'forwards' }}>
              <span className="flex items-center gap-1.5">
                <span className="h-1.5 w-1.5 rounded-full bg-score-high shadow-[0_0_6px_hsl(var(--score-high))]" />
                Instant Analysis
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-1.5 w-1.5 rounded-full bg-primary shadow-[0_0_6px_hsl(var(--glow-primary))]" />
                RAG-Powered Chat
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-1.5 w-1.5 rounded-full bg-accent shadow-[0_0_6px_hsl(var(--glow-accent))]" />
                PDF & TXT Support
              </span>
            </div>
          </div>
        ) : (
          <div className="animate-fade-in">
            <div className="mb-6">
              <button
                onClick={handleReset}
                className="flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground group"
              >
                <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-1" />
                New Analysis
              </button>
            </div>

            <div className="grid gap-8 lg:grid-cols-[1fr_380px]">
              <div className="space-y-4">
                {rankingResult && selectedCandidate && (
                  <RankingPanel
                    candidates={rankingResult.rankedCandidates}
                    selectedSessionId={selectedCandidate.sessionId}
                    onSelect={(candidate) => setSelectedCandidate(candidate)}
                  />
                )}
                {activeAnalysis && <MatchAnalysis data={activeAnalysis} />}
              </div>
              <div className="h-[640px] lg:sticky lg:top-16">
                {activeAnalysis && <ChatPanel sessionId={activeAnalysis.sessionId} />}
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
