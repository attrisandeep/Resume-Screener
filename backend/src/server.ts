import cors from 'cors'
import crypto from 'crypto'
import dotenv from 'dotenv'
import express from 'express'
import multer from 'multer'
import { PDFParse } from 'pdf-parse'
import OpenAI from 'openai'
import { Pinecone } from '@pinecone-database/pinecone'
import { z } from 'zod'

dotenv.config()

const app = express()
const port = Number(process.env.PORT ?? 4000)

const allowedOrigins = (process.env.FRONTEND_ORIGIN ?? 'http://localhost:5173')
  .split(',')
  .map((origin) => origin.trim())
  .filter((origin) => origin.length > 0)

app.use(express.json())
app.use(
  cors({
    origin: allowedOrigins,
  }),
)

const upload = multer({ storage: multer.memoryStorage() })

const llm = new OpenAI({
  apiKey: process.env.GROQ_API_KEY,
  baseURL: 'https://api.groq.com/openai/v1',
})

const pinecone = new Pinecone({ apiKey: process.env.PINECONE_API_KEY ?? '' })
const pineconeIndexName = process.env.PINECONE_INDEX ?? ''

const commonSkills = [
  'react',
  'node',
  'express',
  'typescript',
  'javascript',
  'python',
  'django',
  'flask',
  'fastapi',
  'postgresql',
  'mysql',
  'mongodb',
  'aws',
  'azure',
  'gcp',
  'docker',
  'kubernetes',
  'redis',
  'graphql',
  'rest',
  'microservices',
  'system design',
  'llm',
  'rag',
]

type ChatTurn = {
  role: 'user' | 'assistant'
  content: string
}

type SessionData = {
  resumeFileName?: string
  resumeText: string
  jdText: string
  matchScore: number
  strengths: string[]
  gaps: string[]
  keyInsights: string[]
  history: ChatTurn[]
}

const sessionStore = new Map<string, SessionData>()

type CandidateAnalysis = {
  sessionId: string
  resumeFileName: string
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

function normalizeText(input: string): string {
  return input.replace(/\u0000/g, '').replace(/\s+/g, ' ').trim()
}

async function extractTextFromFile(file: Express.Multer.File): Promise<string> {
  const isPdf = file.mimetype === 'application/pdf' || file.originalname.toLowerCase().endsWith('.pdf')

  if (isPdf) {
    const parser = new PDFParse({ data: file.buffer })
    const parsed = await parser.getText()
    await parser.destroy()
    return normalizeText(parsed.text ?? '')
  }

  return normalizeText(file.buffer.toString('utf-8'))
}

function extractSkills(text: string): string[] {
  const lowered = text.toLowerCase()
  return commonSkills.filter((skill) => new RegExp(`\\b${skill.replace(/[.*+?^${}()|[\\]\\]/g, '\\$&')}\\b`, 'i').test(lowered))
}

function extractExperienceYears(text: string): number | null {
  const values = [...text.matchAll(/(\d+)\+?\s+years?/gi)].map((m) => Number(m[1]))
  if (values.length === 0) return null
  return Math.max(...values)
}

function extractEducation(text: string): string[] {
  const lines = text.split(/[\r\n.]/).map((line) => line.trim())
  const educationKeywords = /(b\.?s\.?|m\.?s\.?|bachelor|master|phd|university|college)/i
  return lines.filter((line) => educationKeywords.test(line)).slice(0, 5)
}

function getSummary(text: string): string {
  const sentenceSplit = text.split(/(?<=[.!?])\s+/)
  const summary = sentenceSplit.slice(0, 3).join(' ')
  return summary.slice(0, 450)
}

function chunkText(text: string, chunkSize = 900, overlap = 180): string[] {
  const chunks: string[] = []
  let start = 0

  while (start < text.length) {
    const end = Math.min(start + chunkSize, text.length)
    chunks.push(text.slice(start, end))
    if (end === text.length) break
    start = Math.max(0, end - overlap)
  }

  return chunks
}

function simpleEmbedding(text: string, dimensions = 256): number[] {
  const vector = new Array<number>(dimensions).fill(0)
  const tokens = text.toLowerCase().match(/[a-z0-9]+/g) ?? []

  for (const token of tokens) {
    const hash = crypto.createHash('sha256').update(token).digest()
    const index = hash.readUInt16BE(0) % dimensions
    const sign = (hash[2] & 1) === 0 ? 1 : -1
    vector[index] += sign
  }

  const norm = Math.sqrt(vector.reduce((sum, value) => sum + value * value, 0)) || 1
  return vector.map((value) => value / norm)
}

async function upsertResumeChunks(sessionId: string, chunks: string[]): Promise<void> {
  const index = pinecone.index(pineconeIndexName)
  const vectors = chunks.map((chunk, idx) => ({
    id: `${sessionId}-chunk-${idx}`,
    values: simpleEmbedding(chunk),
    metadata: {
      sessionId,
      chunkIndex: idx,
      text: chunk,
    },
  }))

  await index.namespace(sessionId).upsert({ records: vectors })
}

async function retrieveContext(sessionId: string, question: string): Promise<string[]> {
  const index = pinecone.index(pineconeIndexName)
  const queryEmbedding = simpleEmbedding(question)

  const result = await index.namespace(sessionId).query({
    vector: queryEmbedding,
    topK: 4,
    includeMetadata: true,
  })

  return (
    result.matches
      ?.map((match) => String(match.metadata?.text ?? '').trim())
      .filter((text) => text.length > 0) ?? []
  )
}

function calculateMatchScore(resumeText: string, jdText: string): {
  score: number
  strengths: string[]
  gaps: string[]
  keyInsights: string[]
} {
  const resumeSkills = extractSkills(resumeText)
  const jdSkills = extractSkills(jdText)

  const matched = jdSkills.filter((skill) => resumeSkills.includes(skill))
  const gaps = jdSkills.filter((skill) => !resumeSkills.includes(skill))

  const skillScore = jdSkills.length === 0 ? 0.5 : matched.length / jdSkills.length

  const resumeExp = extractExperienceYears(resumeText) ?? 0
  const jdExp = extractExperienceYears(jdText) ?? 0
  const expScore = jdExp === 0 ? 1 : Math.min(1, resumeExp / jdExp)

  const score = Math.round((skillScore * 0.7 + expScore * 0.3) * 100)

  const strengths = [
    ...matched.map((skill) => `${skill} experience`),
    ...(resumeExp > 0 ? [`Up to ${resumeExp}+ years total experience`] : []),
    ...(extractEducation(resumeText).length > 0 ? ['Education details identified'] : []),
  ].slice(0, 5)

  const keyInsights = [
    `Matched ${matched.length} out of ${jdSkills.length || 0} required skills`,
    resumeExp > 0 ? `Resume indicates up to ${resumeExp}+ years experience` : 'No clear years of experience found',
    extractEducation(resumeText).length > 0 ? 'Education section appears present' : 'Education details are limited',
  ]

  return {
    score,
    strengths,
    gaps,
    keyInsights,
  }
}

function buildCandidateAnalysis(
  resumeText: string,
  jdText: string,
  resumeFileName: string,
): CandidateAnalysis {
  const match = calculateMatchScore(resumeText, jdText)
  const sessionId = crypto.randomUUID()

  const analysis: CandidateAnalysis = {
    sessionId,
    resumeFileName,
    matchScore: match.score,
    strengths: match.strengths,
    gaps: match.gaps,
    keyInsights: match.keyInsights,
    resumeHighlights: {
      skills: extractSkills(resumeText),
      experienceYears: extractExperienceYears(resumeText),
      education: extractEducation(resumeText),
      summary: getSummary(resumeText),
    },
  }

  sessionStore.set(sessionId, {
    resumeFileName,
    resumeText,
    jdText,
    matchScore: analysis.matchScore,
    strengths: analysis.strengths,
    gaps: analysis.gaps,
    keyInsights: analysis.keyInsights,
    history: [],
  })

  return analysis
}

app.get('/api/health', (_req, res) => {
  res.json({ ok: true })
})

app.post(
  '/api/upload',
  upload.fields([
    { name: 'resume', maxCount: 1 },
    { name: 'jobDescription', maxCount: 1 },
  ]),
  async (req, res) => {
    try {
      if (!process.env.GROQ_API_KEY || !process.env.PINECONE_API_KEY || !pineconeIndexName) {
        return res.status(500).json({
          error:
            'Missing required env vars. Set GROQ_API_KEY, PINECONE_API_KEY, and PINECONE_INDEX in backend/.env',
        })
      }

      const files = req.files as {
        resume?: Express.Multer.File[]
        jobDescription?: Express.Multer.File[]
      }

      const resumeFile = files?.resume?.[0]
      const jdFile = files?.jobDescription?.[0]

      if (!resumeFile || !jdFile) {
        return res.status(400).json({ error: 'Please upload both resume and job description files.' })
      }

      const [resumeText, jdText] = await Promise.all([
        extractTextFromFile(resumeFile),
        extractTextFromFile(jdFile),
      ])

      if (!resumeText || !jdText) {
        return res.status(400).json({ error: 'Could not extract text from one or both files.' })
      }

      const analysis = buildCandidateAnalysis(resumeText, jdText, resumeFile.originalname)
      const resumeChunks = chunkText(resumeText)
      await upsertResumeChunks(analysis.sessionId, resumeChunks)

      return res.json(analysis)
    } catch (error) {
      console.error(error)
      return res.status(500).json({ error: 'Upload processing failed.' })
    }
  },
)

app.post(
  '/api/rank',
  upload.fields([
    { name: 'resumes', maxCount: 10 },
    { name: 'jobDescription', maxCount: 1 },
  ]),
  async (req, res) => {
    try {
      if (!process.env.GROQ_API_KEY || !process.env.PINECONE_API_KEY || !pineconeIndexName) {
        return res.status(500).json({
          error:
            'Missing required env vars. Set GROQ_API_KEY, PINECONE_API_KEY, and PINECONE_INDEX in backend/.env',
        })
      }

      const files = req.files as {
        resumes?: Express.Multer.File[]
        jobDescription?: Express.Multer.File[]
      }

      const resumeFiles = files?.resumes ?? []
      const jdFile = files?.jobDescription?.[0]

      if (resumeFiles.length < 2 || !jdFile) {
        return res.status(400).json({ error: 'Please upload at least 2 resumes and 1 job description.' })
      }

      const jdText = await extractTextFromFile(jdFile)
      if (!jdText) {
        return res.status(400).json({ error: 'Could not extract text from job description file.' })
      }

      const rankedCandidates: CandidateAnalysis[] = []

      for (const resumeFile of resumeFiles) {
        const resumeText = await extractTextFromFile(resumeFile)
        if (!resumeText) {
          continue
        }

        const analysis = buildCandidateAnalysis(resumeText, jdText, resumeFile.originalname)
        await upsertResumeChunks(analysis.sessionId, chunkText(resumeText))
        rankedCandidates.push(analysis)
      }

      const sorted = rankedCandidates
        .sort((a, b) => b.matchScore - a.matchScore)
        .map((candidate, index) => ({
          rank: index + 1,
          ...candidate,
        }))

      return res.json({
        totalCandidates: sorted.length,
        jobDescriptionName: jdFile.originalname,
        rankedCandidates: sorted,
      })
    } catch (error) {
      console.error(error)
      return res.status(500).json({ error: 'Ranking failed.' })
    }
  },
)

const chatRequestSchema = z.object({
  sessionId: z.string().min(1),
  question: z.string().min(2),
})

app.post('/api/chat', async (req, res) => {
  try {
    if (!process.env.GROQ_API_KEY || !process.env.PINECONE_API_KEY || !pineconeIndexName) {
      return res.status(500).json({
        error:
          'Missing required env vars. Set GROQ_API_KEY, PINECONE_API_KEY, and PINECONE_INDEX in backend/.env',
      })
    }

    const parsed = chatRequestSchema.safeParse(req.body)
    if (!parsed.success) {
      return res.status(400).json({ error: 'Invalid request body.', details: parsed.error.flatten() })
    }

    const { sessionId, question } = parsed.data
    const sessionData = sessionStore.get(sessionId)

    if (!sessionData) {
      return res.status(404).json({ error: 'Session not found. Upload documents first.' })
    }

    const contextChunks = await retrieveContext(sessionId, question)

    const history = sessionData.history.slice(-6)

    const completion = await llm.chat.completions.create({
      model: process.env.GROQ_MODEL ?? 'llama-3.1-8b-instant',
      temperature: 0.2,
      messages: [
        {
          role: 'system',
          content:
            'You are a resume screening assistant. Answer only from the retrieved resume context and known analysis. If context is insufficient, say so clearly.',
        },
        ...history,
        {
          role: 'user',
          content: `Job Description:\n${sessionData.jdText.slice(0, 2500)}\n\nRetrieved Resume Context:\n${contextChunks
            .map((chunk, idx) => `(${idx + 1}) ${chunk}`)
            .join('\n\n')}\n\nQuestion:\n${question}`,
        },
      ],
    })

    const answer = completion.choices[0]?.message?.content?.trim() ?? 'No answer generated.'

    sessionData.history.push({ role: 'user', content: question })
    sessionData.history.push({ role: 'assistant', content: answer })

    return res.json({ answer, contextSnippets: contextChunks.slice(0, 2) })
  } catch (error) {
    console.error(error)
    return res.status(500).json({ error: 'Chat failed.' })
  }
})

app.listen(port, () => {
  console.log(`Backend listening on http://localhost:${port}`)
})
