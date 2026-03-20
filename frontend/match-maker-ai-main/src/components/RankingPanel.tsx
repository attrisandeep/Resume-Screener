import type { RankedCandidate } from "@/types/api";
import { Trophy, FileText } from "lucide-react";

interface RankingPanelProps {
  candidates: RankedCandidate[];
  selectedSessionId: string;
  onSelect: (candidate: RankedCandidate) => void;
}

export default function RankingPanel({ candidates, selectedSessionId, onSelect }: RankingPanelProps) {
  return (
    <div className="glass glow-border rounded-2xl p-4 space-y-3">
      <div className="flex items-center gap-2">
        <Trophy className="h-4 w-4 text-primary" />
        <h3 className="text-sm font-bold text-foreground">Candidate Ranking</h3>
      </div>

      <div className="space-y-2">
        {candidates.map((candidate) => {
          const selected = candidate.sessionId === selectedSessionId;
          return (
            <button
              key={candidate.sessionId}
              onClick={() => onSelect(candidate)}
              className={`w-full rounded-xl border px-3 py-2 text-left transition-all ${
                selected
                  ? "border-primary/40 bg-primary/10"
                  : "border-white/[0.08] bg-white/[0.03] hover:border-primary/20 hover:bg-primary/5"
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-muted-foreground">Rank #{candidate.rank}</span>
                <span className="text-sm font-bold text-foreground">{candidate.matchScore}%</span>
              </div>
              <div className="mt-1 flex items-center gap-1.5 text-xs text-secondary-foreground">
                <FileText className="h-3 w-3" />
                <span className="truncate">{candidate.resumeFileName}</span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
