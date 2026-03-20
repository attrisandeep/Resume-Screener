import type { UploadResponse, ChatRequest, ChatResponse, HealthResponse, RankResponse } from "@/types/api";

const BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:4000";

export async function checkHealth(): Promise<HealthResponse> {
  const res = await fetch(`${BASE_URL}/api/health`);
  if (!res.ok) throw new Error("Backend health check failed");
  return res.json();
}

export async function uploadFiles(resume: File, jobDescription: File): Promise<UploadResponse> {
  const formData = new FormData();
  formData.append("resume", resume);
  formData.append("jobDescription", jobDescription);

  const res = await fetch(`${BASE_URL}/api/upload`, {
    method: "POST",
    body: formData,
  });

  if (!res.ok) {
    const error = await res.json().catch(() => ({ error: "Upload failed" }));
    throw new Error(error.error || error.message || `Upload failed (${res.status})`);
  }

  return res.json();
}

export async function sendChatMessage(payload: ChatRequest): Promise<ChatResponse> {
  const res = await fetch(`${BASE_URL}/api/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    const error = await res.json().catch(() => ({ error: "Chat request failed" }));
    throw new Error(error.error || error.message || `Chat failed (${res.status})`);
  }

  return res.json();
}

export async function rankResumes(resumes: File[], jobDescription: File): Promise<RankResponse> {
  const formData = new FormData();
  resumes.forEach((resume) => formData.append("resumes", resume));
  formData.append("jobDescription", jobDescription);

  const res = await fetch(`${BASE_URL}/api/rank`, {
    method: "POST",
    body: formData,
  });

  if (!res.ok) {
    const error = await res.json().catch(() => ({ error: "Ranking request failed" }));
    throw new Error(error.error || error.message || `Ranking failed (${res.status})`);
  }

  return res.json();
}
