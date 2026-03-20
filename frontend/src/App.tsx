import { useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import './App.css'

type UploadResponse = {
  sessionId: string
  matchScore: number
  strengths: string[]
  gaps: string[]
  keyInsights: string[]
  resumeHighlights: {
    skills: string[]
    experienceYears: number | null
    education: string[]
    summary: string
  }
}

type ChatMessage = {
  role: 'user' | 'assistant'
  content: string
}

function App() {
  const [resumeFile, setResumeFile] = useState<File | null>(null)
  const [jobDescriptionFile, setJobDescriptionFile] = useState<File | null>(null)
  const [analysis, setAnalysis] = useState<UploadResponse | null>(null)
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([])
  const [question, setQuestion] = useState('')
  const [isUploading, setIsUploading] = useState(false)
  const [isAsking, setIsAsking] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const apiUrl = useMemo(() => import.meta.env.VITE_API_URL ?? 'http://localhost:4000', [])

  const handleUpload = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError(null)

    if (!resumeFile || !jobDescriptionFile) {
      setError('Please select both resume and job description files.')
      return
    }

    const formData = new FormData()
    formData.append('resume', resumeFile)
    formData.append('jobDescription', jobDescriptionFile)

    try {
      setIsUploading(true)
      const response = await fetch(`${apiUrl}/api/upload`, {
        method: 'POST',
        body: formData,
      })

      const payload = (await response.json()) as UploadResponse & { error?: string }
      if (!response.ok) {
        throw new Error(payload.error ?? 'Upload failed.')
      }

      setAnalysis(payload)
      setChatMessages([])
      setQuestion('')
    } catch (uploadError) {
      setError(uploadError instanceof Error ? uploadError.message : 'Upload failed.')
    } finally {
      setIsUploading(false)
    }
  }

  const handleAsk = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError(null)

    if (!analysis?.sessionId) {
      setError('Upload files first to start chat.')
      return
    }

    if (!question.trim()) {
      return
    }

    const userQuestion = question.trim()
    setQuestion('')
    setChatMessages((prev) => [...prev, { role: 'user', content: userQuestion }])

    try {
      setIsAsking(true)
      const response = await fetch(`${apiUrl}/api/chat`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          sessionId: analysis.sessionId,
          question: userQuestion,
        }),
      })

      const payload = (await response.json()) as { answer?: string; error?: string }
      if (!response.ok) {
        throw new Error(payload.error ?? 'Chat failed.')
      }

      setChatMessages((prev) => [...prev, { role: 'assistant', content: payload.answer ?? 'No answer generated.' }])
    } catch (chatError) {
      setError(chatError instanceof Error ? chatError.message : 'Chat failed.')
    } finally {
      setIsAsking(false)
    }
  }

  return (
    <main className="app-shell">
      <h1>Resume Screening Tool</h1>

      <section className="panel">
        <h2>Upload</h2>
        <form className="stack" onSubmit={handleUpload}>
          <label>
            Resume (PDF/TXT)
            <input type="file" accept=".pdf,.txt" onChange={(event) => setResumeFile(event.target.files?.[0] ?? null)} />
          </label>

          <label>
            Job Description (PDF/TXT)
            <input
              type="file"
              accept=".pdf,.txt"
              onChange={(event) => setJobDescriptionFile(event.target.files?.[0] ?? null)}
            />
          </label>

          <button type="submit" disabled={isUploading}>
            {isUploading ? 'Analyzing...' : 'Upload & Analyze'}
          </button>
        </form>
      </section>

      {error && <p className="error">{error}</p>}

      {analysis && (
        <section className="panel">
          <h2>Match Analysis</h2>
          <p className="score">{analysis.matchScore}% Match</p>

          <div className="columns">
            <div>
              <h3>Strengths</h3>
              <ul>
                {analysis.strengths.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>

            <div>
              <h3>Gaps</h3>
              <ul>
                {analysis.gaps.length > 0 ? analysis.gaps.map((item) => <li key={item}>{item}</li>) : <li>No major gaps detected</li>}
              </ul>
            </div>
          </div>

          <h3>Key Insights</h3>
          <ul>
            {analysis.keyInsights.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>

          <h3>Resume Highlights</h3>
          <ul>
            <li>Skills: {analysis.resumeHighlights.skills.join(', ') || 'Not found'}</li>
            <li>
              Experience: {analysis.resumeHighlights.experienceYears ? `${analysis.resumeHighlights.experienceYears}+ years` : 'Not found'}
            </li>
            <li>Education: {analysis.resumeHighlights.education.join(' | ') || 'Not found'}</li>
            <li>Summary: {analysis.resumeHighlights.summary || 'Not found'}</li>
          </ul>
        </section>
      )}

      <section className="panel">
        <h2>Ask Questions About This Candidate</h2>
        <div className="chat-box">
          {chatMessages.length === 0 && <p>No chat yet. Upload files and ask your first question.</p>}
          {chatMessages.map((message, index) => (
            <p key={`${message.role}-${index}`}>
              <strong>{message.role === 'user' ? 'You' : 'AI'}:</strong> {message.content}
            </p>
          ))}
        </div>

        <form className="chat-form" onSubmit={handleAsk}>
          <input
            value={question}
            onChange={(event) => setQuestion(event.target.value)}
            placeholder="Type your question..."
            disabled={!analysis || isAsking}
          />
          <button type="submit" disabled={!analysis || isAsking}>
            {isAsking ? 'Thinking...' : 'Ask'}
          </button>
        </form>
      </section>
    </main>
  )
}

export default App
