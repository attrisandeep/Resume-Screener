import { useEffect, useState } from "react";
import type { UploadResponse } from "@/types/api";
import { CheckCircle2, AlertTriangle, Lightbulb, GraduationCap, Briefcase, Code2, Zap } from "lucide-react";

interface MatchAnalysisProps {
  data: UploadResponse;
}

function scoreColorClass(score: number) {
  if (score >= 70) return "text-score-high";
  if (score >= 40) return "text-score-mid";
  return "text-score-low";
}

function scoreRingClass(score: number) {
  if (score >= 70) return "stroke-score-high";
  if (score >= 40) return "stroke-score-mid";
  return "stroke-score-low";
}

function scoreGlowVar(score: number) {
  if (score >= 70) return "--score-high";
  if (score >= 40) return "--score-mid";
  return "--score-low";
}

function AnimatedScore({ value }: { value: number }) {
  const [displayed, setDisplayed] = useState(0);
  const radius = 54;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (displayed / 100) * circumference;

  useEffect(() => {
    let frame: number;
    const duration = 1400;
    const start = performance.now();

    const tick = (now: number) => {
      const t = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - t, 4);
      setDisplayed(Math.round(eased * value));
      if (t < 1) frame = requestAnimationFrame(tick);
    };

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value]);

  const glowVar = scoreGlowVar(value);

  return (
    <div className="relative flex items-center justify-center animate-count-up">
      {/* Glow behind ring */}
      <div
        className="absolute h-40 w-40 rounded-full blur-2xl opacity-20 animate-pulse-glow"
        style={{ background: `hsl(var(${glowVar}))` }}
      />
      <svg width="180" height="180" viewBox="0 0 120 120">
        <circle cx="60" cy="60" r={radius} fill="none" strokeWidth="6" className="stroke-white/[0.06]" />
        <circle
          cx="60" cy="60" r={radius}
          fill="none" strokeWidth="6" strokeLinecap="round"
          className={`${scoreRingClass(value)} transition-all duration-1000 drop-shadow-[0_0_8px_hsl(var(${glowVar})/0.5)]`}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          transform="rotate(-90 60 60)"
        />
      </svg>
      <div className="absolute flex flex-col items-center">
        <span className={`text-5xl font-black tabular-nums font-mono ${scoreColorClass(value)}`}
          style={{ textShadow: `0 0 30px hsl(var(${glowVar}) / 0.4)` }}>
          {displayed}
        </span>
        <span className="text-xs font-semibold text-muted-foreground tracking-widest uppercase mt-0.5">
          % Match
        </span>
      </div>
    </div>
  );
}

function Section({
  icon, title, children, delay = 0, accentColor,
}: {
  icon: React.ReactNode; title: string; children: React.ReactNode; delay?: number; accentColor?: string;
}) {
  return (
    <div
      className="glass-hover rounded-2xl p-5 card-glow opacity-0 animate-slide-up"
      style={{ animationDelay: `${delay}ms`, animationFillMode: "forwards" }}
    >
      <div className="mb-3 flex items-center gap-2.5">
        <div className={`flex h-8 w-8 items-center justify-center rounded-lg ${accentColor || "bg-primary/10"}`}>
          {icon}
        </div>
        <h3 className="text-sm font-bold text-foreground tracking-tight">{title}</h3>
      </div>
      {children}
    </div>
  );
}

function SkillBadge({ skill, index }: { skill: string; index: number }) {
  return (
    <span
      className="inline-flex items-center rounded-lg border border-white/[0.06] bg-white/[0.04] px-2.5 py-1 text-xs font-medium text-secondary-foreground
        transition-all duration-300 hover:border-primary/30 hover:bg-primary/10 hover:text-primary hover:shadow-[0_0_15px_-5px_hsl(var(--glow-primary)/0.3)]
        cursor-default opacity-0 animate-scale-in"
      style={{ animationDelay: `${index * 50 + 300}ms`, animationFillMode: "forwards" }}
    >
      {skill}
    </span>
  );
}

export default function MatchAnalysis({ data }: MatchAnalysisProps) {
  const { matchScore, strengths, gaps, keyInsights, resumeHighlights } = data;

  return (
    <div className="space-y-6">
      {/* Score Hero */}
      <div className="relative glass glow-border rounded-3xl p-10 flex flex-col items-center overflow-hidden">
        {/* Background glow */}
        <div className="orb h-64 w-64 top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-glow-primary/[0.06] animate-pulse-glow" />
        <AnimatedScore value={matchScore} />
        <div className="mt-4 flex items-center gap-2 text-sm text-muted-foreground animate-fade-in" style={{ animationDelay: '800ms' }}>
          <Zap className="h-3.5 w-3.5 text-primary" />
          AI-powered candidate analysis
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Section
          icon={<CheckCircle2 className="h-4 w-4 text-score-high" />}
          title="Strengths"
          delay={0}
          accentColor="bg-score-high/10"
        >
          <ul className="space-y-2.5">
            {strengths.map((s, i) => (
              <li key={i} className="flex items-start gap-2.5 text-sm text-secondary-foreground opacity-0 animate-fade-in" style={{ animationDelay: `${i * 80 + 100}ms`, animationFillMode: 'forwards' }}>
                <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-score-high shadow-[0_0_6px_hsl(var(--score-high))]" />
                {s}
              </li>
            ))}
          </ul>
        </Section>

        <Section
          icon={<AlertTriangle className="h-4 w-4 text-score-mid" />}
          title="Gaps & Missing Skills"
          delay={100}
          accentColor="bg-score-mid/10"
        >
          <ul className="space-y-2.5">
            {gaps.map((g, i) => (
              <li key={i} className="flex items-start gap-2.5 text-sm text-secondary-foreground opacity-0 animate-fade-in" style={{ animationDelay: `${i * 80 + 200}ms`, animationFillMode: 'forwards' }}>
                <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-score-mid shadow-[0_0_6px_hsl(var(--score-mid))]" />
                {g}
              </li>
            ))}
          </ul>
        </Section>

        <Section
          icon={<Lightbulb className="h-4 w-4 text-primary" />}
          title="Key Insights"
          delay={200}
          accentColor="bg-primary/10"
        >
          <ul className="space-y-2.5">
            {keyInsights.map((k, i) => (
              <li key={i} className="flex items-start gap-2.5 text-sm text-secondary-foreground opacity-0 animate-fade-in" style={{ animationDelay: `${i * 80 + 300}ms`, animationFillMode: 'forwards' }}>
                <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-primary shadow-[0_0_6px_hsl(var(--glow-primary))]" />
                {k}
              </li>
            ))}
          </ul>
        </Section>

        <Section
          icon={<Briefcase className="h-4 w-4 text-accent" />}
          title="Resume Highlights"
          delay={300}
          accentColor="bg-accent/10"
        >
          <div className="space-y-4">
            <div>
              <div className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                <Code2 className="h-3 w-3" /> Skills
              </div>
              <div className="flex flex-wrap gap-1.5">
                {resumeHighlights.skills.map((s, i) => (
                  <SkillBadge key={i} skill={s} index={i} />
                ))}
              </div>
            </div>
            <div className="flex items-center gap-2 text-sm">
              <Briefcase className="h-3.5 w-3.5 text-muted-foreground" />
              <span className="text-muted-foreground">Experience:</span>
              <span className="font-bold font-mono text-foreground">{resumeHighlights.experienceYears ?? "N/A"} {resumeHighlights.experienceYears ? "yrs" : ""}</span>
            </div>
            <div>
              <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                <GraduationCap className="h-3 w-3" /> Education
              </div>
              <ul className="space-y-1">
                {resumeHighlights.education.map((e, i) => (
                  <li key={i} className="text-sm text-secondary-foreground">{e}</li>
                ))}
              </ul>
            </div>
            <p className="text-sm leading-relaxed text-muted-foreground border-l-2 border-accent/30 pl-3">
              {resumeHighlights.summary}
            </p>
          </div>
        </Section>
      </div>
    </div>
  );
}
