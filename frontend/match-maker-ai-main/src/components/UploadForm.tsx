import { useState, useRef, type ChangeEvent, type DragEvent } from "react";
import { Upload, FileText, AlertCircle, X, CheckCircle2, Sparkles } from "lucide-react";

interface UploadFormProps {
  onUpload: (resumes: File[], jobDescription: File) => void;
  isLoading: boolean;
}

const ACCEPTED = ".pdf,.txt";
const ACCEPTED_TYPES = ["application/pdf", "text/plain"];

function isValidFile(file: File) {
  return ACCEPTED_TYPES.includes(file.type) || file.name.endsWith(".txt") || file.name.endsWith(".pdf");
}

interface FileDropZoneProps {
  label: string;
  files: File[];
  onFile: (files: File[]) => void;
  inputRef: React.RefObject<HTMLInputElement>;
  multiple?: boolean;
}

function FileDropZone({ label, files, onFile, inputRef, multiple = false }: FileDropZoneProps) {
  const [dragOver, setDragOver] = useState(false);
  const file = files[0] ?? null;

  const handleDrop = (e: DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const dropped = Array.from(e.dataTransfer.files).filter(isValidFile);
    if (dropped.length > 0) onFile(multiple ? dropped : [dropped[0]]);
  };

  return (
    <div
      onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
      onDragLeave={() => setDragOver(false)}
      onDrop={handleDrop}
      onClick={() => inputRef.current?.click()}
      className={`
        group relative flex cursor-pointer flex-col items-center justify-center gap-3 rounded-2xl p-8 text-center
        transition-all duration-500 ease-out
        ${dragOver
          ? "glass border-glow-primary/40 scale-[1.02] shadow-[0_0_40px_-10px_hsl(var(--glow-primary)/0.3)]"
          : file
            ? "glass border-glow-accent/20 shadow-[0_0_30px_-10px_hsl(var(--glow-accent)/0.15)]"
            : "glass hover:border-white/[0.12] hover:shadow-[0_0_40px_-10px_hsl(var(--glow-primary)/0.1)]"
        }
      `}
    >
      <div className={`
        rounded-xl p-3 transition-all duration-500
        ${file
          ? "bg-glow-accent/10 text-accent shadow-[0_0_20px_-5px_hsl(var(--glow-accent)/0.3)]"
          : "bg-white/[0.04] text-muted-foreground group-hover:bg-glow-primary/10 group-hover:text-primary group-hover:shadow-[0_0_20px_-5px_hsl(var(--glow-primary)/0.2)]"
        }
      `}>
        {file ? <CheckCircle2 className="h-7 w-7" /> : <FileText className="h-7 w-7" />}
      </div>

      <div>
        <span className={`block text-sm font-semibold transition-colors ${file ? "text-accent" : "text-foreground"}`}>
          {file ? file.name : label}
        </span>
        <span className="mt-1 block text-xs text-muted-foreground">
          {file
            ? `${(file.size / 1024).toFixed(1)} KB • Click to replace`
            : "Drop file here or click to browse"
          }
        </span>
      </div>

      {file && (
        <button
          type="button"
          onClick={(e) => { e.stopPropagation(); onFile([]); }}
          className="absolute right-3 top-3 rounded-full p-1.5 text-muted-foreground transition-all hover:bg-destructive/20 hover:text-destructive"
        >
          <X className="h-4 w-4" />
        </button>
      )}

      <input
        ref={inputRef}
        type="file"
        multiple={multiple}
        accept={ACCEPTED}
        className="hidden"
        onChange={(e: ChangeEvent<HTMLInputElement>) => {
          const selected = Array.from(e.target.files ?? []).filter(isValidFile);
          if (selected.length > 0) onFile(multiple ? selected : [selected[0]]);
        }}
      />
    </div>
  );
}

export default function UploadForm({ onUpload, isLoading }: UploadFormProps) {
  const [resumes, setResumes] = useState<File[]>([]);
  const [jd, setJd] = useState<File | null>(null);
  const [error, setError] = useState("");
  const resumeRef = useRef<HTMLInputElement>(null!);
  const jdRef = useRef<HTMLInputElement>(null!);

  const handleSubmit = () => {
    if (resumes.length === 0 || !jd) {
      setError("Please select at least one resume and one job description.");
      return;
    }
    setError("");
    onUpload(resumes, jd);
  };

  const ready = resumes.length > 0 && jd && !isLoading;
  const isRankingMode = resumes.length > 1;

  return (
    <div className="glass glow-border rounded-3xl p-6 sm:p-8 animate-fade-in">
      <div className="grid gap-4 sm:grid-cols-2">
        <FileDropZone
          label="Resume(s)"
          files={resumes}
          onFile={(selected) => { setResumes(selected); setError(""); }}
          inputRef={resumeRef}
          multiple
        />
        <FileDropZone
          label="Job Description"
          files={jd ? [jd] : []}
          onFile={(selected) => { setJd(selected[0] ?? null); setError(""); }}
          inputRef={jdRef}
        />
      </div>

      <div className="mt-3 text-xs text-muted-foreground">
        {isRankingMode
          ? `Ranking mode enabled: ${resumes.length} resumes selected.`
          : "Select 2+ resumes to enable candidate ranking mode."}
      </div>

      {error && (
        <div className="mt-4 flex animate-fade-in items-center gap-2 rounded-xl bg-destructive/10 border border-destructive/20 px-4 py-2.5 text-sm text-destructive">
          <AlertCircle className="h-4 w-4 shrink-0" />
          {error}
        </div>
      )}

      <button
        onClick={handleSubmit}
        disabled={isLoading}
        className={`
          mt-6 w-full flex items-center justify-center gap-2.5 rounded-2xl px-6 py-4 text-sm font-semibold
          transition-all duration-500 ease-out
          ${isLoading
            ? "bg-muted text-muted-foreground cursor-not-allowed"
            : ready
              ? "bg-gradient-to-r from-primary via-glow-warm to-accent text-white shadow-[0_0_40px_-8px_hsl(var(--glow-primary)/0.5)] hover:shadow-[0_0_60px_-8px_hsl(var(--glow-primary)/0.7)] hover:scale-[1.02] active:scale-[0.98]"
              : "bg-secondary text-secondary-foreground hover:bg-secondary/80"
          }
          ${ready ? "animate-gradient-shift bg-[length:200%_200%]" : ""}
        `}
      >
        {isLoading ? (
          <>
            <span className="h-4 w-4 animate-spin rounded-full border-2 border-muted-foreground border-t-transparent" />
            {isRankingMode ? "Ranking candidates…" : "Analyzing your documents…"}
          </>
        ) : (
          <>
            {ready ? <Sparkles className="h-4 w-4" /> : <Upload className="h-4 w-4" />}
            {ready ? (isRankingMode ? "Rank Candidates" : "Analyze Match") : "Upload & Analyze"}
          </>
        )}
      </button>
    </div>
  );
}
