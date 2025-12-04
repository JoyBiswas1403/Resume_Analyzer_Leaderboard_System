'use client'

import { useEffect, useState } from 'react'
import { Search, History, Trophy, Settings as Cog } from 'lucide-react'
import { SignedIn, SignedOut, SignInButton, UserButton, useUser } from "@clerk/nextjs";
import LandingPage from '../components/LandingPage'
import Dashboard from '../components/Dashboard'
import Leaderboard from '../components/Leaderboard'

const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'

type LeaderRow = { alias: string; cohort?: string; total: number; match: number; rank: number; resume_id: string }

export default function Page() {
  const { user } = useUser()
  const [active, setActive] = useState<'landing' | 'analyze' | 'history' | 'leaderboard' | 'battle' | 'interview' | 'settings'>('landing')
  const [file, setFile] = useState<File | null>(null)
  const [resumeId, setResumeId] = useState<string>('')
  const [rawText, setRawText] = useState<string>('')
  const [roastId, setRoastId] = useState<string | null>(null)

  const [jd, setJd] = useState<string>('')
  const [cohort, setCohort] = useState<string>('global')
  const [league, setLeague] = useState<string>('all')
  const [score, setScore] = useState<any>(null)
  const [ats, setAts] = useState<any>(null)
  const [board, setBoard] = useState<LeaderRow[]>([])

  const [loading, setLoading] = useState(false)
  const [exporting, setExporting] = useState(false)

  const [roastData, setRoastData] = useState<any>(null)
  const [comments, setComments] = useState<any[]>([])
  const [newComment, setNewComment] = useState('')
  const [battleItems, setBattleItems] = useState<any[]>([null, null])
  const [history, setHistory] = useState<any[]>([])

  const [interviewSession, setInterviewSession] = useState<string | null>(null)
  const [interviewMessages, setInterviewMessages] = useState<{ role: string, content: string }[]>([])
  const [interviewInput, setInterviewInput] = useState('')

  async function sendInterviewMessage() {
    if (!interviewInput.trim() || !interviewSession) return
    const msg = interviewInput
    setInterviewMessages(prev => [...prev, { role: 'user', content: msg }])
    setInterviewInput('')

    const fd = new FormData()
    fd.append('sessionId', interviewSession)
    fd.append('message', msg)
    const res = await fetch(`${API}/interview/chat`, { method: 'POST', body: fd })
    const j = await res.json()
    setInterviewMessages(prev => [...prev, { role: 'system', content: j.message }])
  }

  async function fetchBoard(scope: 'global' | 'cohort' = 'global', lg: string = 'all') {
    const url = `${API}/leaderboard?scope=${scope}&cohort=${encodeURIComponent(cohort)}&league=${lg}`
    const res = await fetch(url)
    const j = await res.json()
    setBoard(j.rows || [])
  }
  useEffect(() => { fetchBoard('global', league) }, [league])

  async function fetchHistory() {
    if (!user?.id) return
    const res = await fetch(`${API}/resumes/${user.id}`)
    const j = await res.json()
    setHistory(j)
  }

  useEffect(() => {
    if (active === 'battle') fetchHistory()
  }, [active, user?.id])

  useEffect(() => {
    if (!roastId) return
    async function loadRoast() {
      const res = await fetch(`${API}/public/${roastId}`)
      const j = await res.json()
      if (j.error) { alert(j.error); setRoastId(null); return }
      setRoastData(j)

      const cRes = await fetch(`${API}/comments/${roastId}`)
      const cJ = await cRes.json()
      setComments(cJ)
    }
    loadRoast()
  }, [roastId])

  async function onUpload() {
    if (!file) return
    setLoading(true)
    const fd = new FormData()
    fd.append('file', file)
    const res = await fetch(`${API}/upload`, { method: 'POST', body: fd })
    const j = await res.json()
    setResumeId(j.resumeId)
    setRawText(j.parse?.rawText || '')
    setLoading(false)
  }


  async function onScore() {
    if (!resumeId || !rawText) return
    setLoading(true)
    const fd = new FormData()
    fd.append('resumeId', resumeId)
    fd.append('rawText', rawText)
    fd.append('alias', user?.fullName || 'User' + Math.floor(Math.random() * 999))
    fd.append('userId', user?.id || '')
    fd.append('jdText', jd)
    fd.append('cohort', cohort)

    // Start Async Task
    const res = await fetch(`${API}/score/async`, { method: 'POST', body: fd })
    const j = await res.json()
    const taskId = j.task_id

    // Poll for results
    const poll = setInterval(async () => {
      const check = await fetch(`${API}/tasks/${taskId}`)
      const status = await check.json()

      if (status.status === 'completed') {
        clearInterval(poll)
        setScore({
          scores: status.result.scores,
          metrics: status.result.metrics,
          suggestions: status.result.suggestions,
          badges: status.result.badges || []
        })

        // ATS sandbox (still sync for now, or move to async too)
        const f2 = new FormData()
        f2.append('resumeId', resumeId)
        f2.append('rawText', rawText)
        const atsRes = await fetch(`${API}/ats-sim`, { method: 'POST', body: f2 })
        const atsJ = await atsRes.json()
        setAts(atsJ)

        setLoading(false)
        fetchBoard(cohort === 'global' ? 'global' : 'cohort')
      } else if (status.status === 'failed') {
        clearInterval(poll)
        setLoading(false)
        alert("Scoring failed: " + status.error)
      }
    }, 2000) // check every 2s
  }


  // helpers for dynamic bars
  const s = score?.scores;
  const clamp = (n: number) => Math.max(5, Math.min(100, n || 0));
  const w = (n: number) => `${clamp(n)}%`;

  if (active === 'landing') {
    return <LandingPage setActive={setActive} />
  }

  return (
    <div className="container">
      <div style={{ position: 'absolute', top: 20, right: 20, zIndex: 100 }}>
        <SignedOut>
          <SignInButton mode="modal">
            <button className="primary">Sign In</button>
          </SignInButton>
        </SignedOut>
        <SignedIn>
          <UserButton afterSignOutUrl="/" />
        </SignedIn>
      </div>

      {/* Sidebar */}
      <div className="sidenav">
        <div className="logo">Resume<span style={{ color: 'var(--primary)' }}>Checker</span></div>
        {[
          { label: 'Analyze', id: 'analyze', Icon: Search },
          { label: 'History', id: 'history', Icon: History },
          { label: 'Leaderboard', id: 'leaderboard', Icon: Trophy },
          { label: 'Battle', id: 'battle', Icon: Trophy },
          { label: 'Interview', id: 'interview', Icon: Trophy },
          { label: 'Settings', id: 'settings', Icon: Cog },
        ].map(({ label, id, Icon }) => (
          <button
            key={id}
            className={'item ' + (active === id ? 'active' : '')}
            onClick={() => setActive(id as any)}
          >
            <Icon size={20} />
            <span>{label}</span>
          </button>
        ))}
      </div>

      {/* Center panel - Analyze */}
      {active === 'analyze' && (
        <div className="card">
          <h2>Analyze</h2>

          {!resumeId ? (
            <div className="upload-container">
              <div className="upload-box" onClick={() => document.getElementById('file-upload')?.click()}>
                <div style={{ marginBottom: 24, color: 'var(--primary)' }}>
                  <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><polyline points="17 8 12 3 7 8" /><line x1="12" y1="3" x2="12" y2="15" /></svg>
                </div>
                <h3 style={{ fontSize: 24, marginBottom: 12 }}>Drag and drop zone</h3>
                <p style={{ color: 'var(--text-light)', marginBottom: 32 }}>Drag and drop resume PDF here</p>
                <input
                  id="file-upload"
                  type="file"
                  style={{ display: 'none' }}
                  onChange={e => {
                    setFile(e.target.files?.[0] || null)
                    if (e.target.files?.[0]) setTimeout(onUpload, 100)
                  }}
                />
                <button className="primary" disabled={loading} onClick={(e) => { e.stopPropagation(); onUpload() }}>
                  {loading ? 'Uploading...' : 'Upload and Analyze'}
                </button>
              </div>

              <div className="analysis-tips sticky-sidebar">
                <h3>Analysis tips</h3>
                {[
                  { title: 'Resume Structure', desc: 'Ensure standard headers and clear sections.' },
                  { title: 'Keyword Usage', desc: 'Use industry-specific terms for ATS.' },
                  { title: 'Content Impact', desc: 'Use metrics and action verbs.' },
                  { title: 'Skills Match', desc: 'Align skills with the job description.' }
                ].map((tip, i) => (
                  <div className="tip-item" key={i}>
                    <div className="tip-icon">{i + 1}</div>
                    <div>
                      <div style={{ fontWeight: 600, fontSize: 14 }}>{tip.title}</div>
                      <div style={{ fontSize: 12, color: 'var(--text-light)', lineHeight: 1.4 }}>{tip.desc}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <Dashboard
              score={score}
              resumeId={resumeId}
              rawText={rawText}
              setResumeId={setResumeId}
              setRawText={setRawText}
              exporting={exporting}
              setExporting={setExporting}
              API={API}
            />
          )}
        </div>
      )}

      {/* Leaderboard View */}
      {active === 'leaderboard' && (
        <Leaderboard
          board={board}
          league={league}
          setLeague={setLeague}
          setRoastId={setRoastId}
        />
      )}

      {/* Battle View */}
      {active === 'battle' && (
        <div className="card" style={{ width: '100%', maxWidth: 900 }}>
          <h2>⚔️ Resume Battle</h2>
          <p style={{ opacity: 0.7, marginBottom: 20 }}>Select two resumes from your history to compare.</p>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
            {[0, 1].map(i => (
              <div key={i} style={{ background: 'rgba(255,255,255,0.03)', padding: 20, borderRadius: 12 }}>
                <h3>Contender #{i + 1}</h3>
                <select
                  style={{ width: '100%', padding: 10, background: 'rgba(0,0,0,0.3)', border: '1px solid rgba(255,255,255,0.1)', color: 'white', borderRadius: 6, marginBottom: 20 }}
                  onChange={async (e) => {
                    const rid = e.target.value
                    if (!rid) return
                    // Fetch details
                    const res = await fetch(`${API}/public/${rid}`)
                    const j = await res.json()
                    const newBattle = [...(battleItems || [null, null])]
                    newBattle[i] = j
                    setBattleItems(newBattle)
                  }}
                >
                  <option value="">Select Resume...</option>
                  {history.map((h: any) => (
                    <option key={h.resume_id} value={h.resume_id}>
                      {new Date(h.created_at).toLocaleDateString()} - {h.total}%
                    </option>
                  ))}
                </select>

                {battleItems && battleItems[i] ? (
                  <div>
                    <div className="gauge" style={{ transform: 'scale(0.6)', margin: '-20px auto' }}>
                      <svg width="180" height="180">
                        <circle className="ring" cx="90" cy="90" r="78"></circle>
                        <circle className="val" cx="90" cy="90" r="78" style={{ ['--dash' as any]: `${440 - 440 * ((battleItems[i].scores?.total || 0) / 100)}` as any }} />
                      </svg>
                      <div style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%,-50%)', textAlign: 'center' }}>
                        <div style={{ fontSize: 26, fontWeight: 800 }}>{battleItems[i].scores?.total ?? 0}%</div>
                      </div>
                    </div>
                    <div style={{ marginTop: 0 }}>
                      <div className="section"><h3>Experience</h3><div className="bar"><div style={{ width: w(battleItems[i].scores?.impact) }} /></div></div>
                      <div className="section"><h3>Skills</h3><div className="bar"><div style={{ width: w(battleItems[i].scores?.match) }} /></div></div>
                      <div className="section"><h3>Education</h3><div className="bar"><div style={{ width: w(battleItems[i].scores?.structure) }} /></div></div>
                    </div>
                  </div>
                ) : (
                  <div style={{ height: 200, display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: 0.3 }}>Select a resume</div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Interview View */}
      {active === 'interview' && (
        <div className="card" style={{ width: '100%', maxWidth: 600, height: '80vh', display: 'flex', flexDirection: 'column' }}>
          <h2>🎤 Mock Interview</h2>
          <div style={{ flex: 1, overflowY: 'auto', marginBottom: 20, background: 'rgba(0,0,0,0.2)', padding: 15, borderRadius: 8, display: 'flex', flexDirection: 'column', gap: 10 }}>
            {interviewMessages.map((m, i) => (
              <div key={i} style={{ alignSelf: m.role === 'user' ? 'flex-end' : 'flex-start', background: m.role === 'user' ? '#2563eb' : 'rgba(255,255,255,0.1)', padding: '8px 12px', borderRadius: 12, maxWidth: '80%' }}>
                {m.content}
              </div>
            ))}
          </div>
          <div style={{ display: 'flex', gap: 10 }}>
            <input
              type="text"
              placeholder="Type your answer..."
              value={interviewInput}
              onChange={e => setInterviewInput(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter') sendInterviewMessage() }}
              style={{ flex: 1, padding: 10, borderRadius: 20, border: 'none', background: 'rgba(255,255,255,0.1)', color: 'white' }}
            />
            <button
              className="primary"
              style={{ borderRadius: 20, width: 'auto', padding: '0 20px' }}
              onClick={sendInterviewMessage}
            >
              Send
            </button>
          </div>
          {!interviewSession && (
            <div style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.8)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', zIndex: 10 }}>
              <h3>Ready to practice?</h3>
              <button
                className="primary"
                style={{ marginTop: 20 }}
                onClick={async () => {
                  if (!resumeId) { alert("Please upload/select a resume first!"); return }
                  const fd = new FormData()
                  fd.append('resumeId', resumeId)
                  const res = await fetch(`${API}/interview/start`, { method: 'POST', body: fd })
                  const j = await res.json()
                  setInterviewSession(j.sessionId)
                  setInterviewMessages([{ role: 'system', content: j.message }])
                }}
              >
                Start Interview
              </button>
            </div>
          )}
        </div>
      )}

      {/* Right rail - Analyze Results */}
      {active === 'analyze' && (
        <div className="card right">
          <div style={{ textAlign: 'center' }}>
            <div className="gauge">
              <svg width="200" height="200">
                <circle className="ring" cx="100" cy="100" r="88"></circle>
                <circle
                  className="val"
                  cx="100" cy="100" r="88"
                  style={{ strokeDasharray: 550, strokeDashoffset: 550 - 550 * ((score?.scores?.total || 0) / 100), transition: 'stroke-dashoffset 1s ease-out' }}
                />
              </svg>
              <div className="gauge-text">
                <div className="score">{score?.scores?.total ?? 0}%</div>
                <div className="label">{score?.scores ? 'Overall Score' : 'Waiting…'}</div>
              </div>
            </div>
          </div>

          <div className="section" style={{ marginTop: 16 }}>
            <h3>Readability</h3>
            <div className="bar"><div style={{ width: (score?.metrics?.readability?.avgSentenceLen ? Math.min(100, 200 / (score.metrics.readability.avgSentenceLen)) : 70) + '%' }} /></div>
            <div className="bar" style={{ marginTop: 6 }}><div style={{ width: (score?.metrics?.readability?.grade ? Math.max(5, 100 - (score.metrics.readability.grade * 6)) : 60) + '%' }} /></div>
          </div>

          <div className="section">
            <h3>✨ Magic Rewrite</h3>
            <div style={{ fontSize: 12, opacity: 0.7, marginBottom: 8 }}>Select a bullet point to improve:</div>
            <textarea
              placeholder="Paste text here..."
              style={{ width: '100%', padding: 12, borderRadius: 12, background: '#fff', border: '1px solid #E4E4E4', color: 'var(--text-main)', fontSize: 13, minHeight: 80 }}
              id="rewrite-input"
            />
            <button
              className="primary"
              style={{ width: '100%', marginTop: 8, background: '#8b5cf6' }}
              onClick={async () => {
                const el = document.getElementById('rewrite-input') as HTMLTextAreaElement
                const text = el.value
                if (!text) return
                const fd = new FormData()
                fd.append('text', text)
                fd.append('instruction', 'Make it more impactful with metrics')
                const res = await fetch(`${API}/rewrite`, { method: 'POST', body: fd })
                const j = await res.json()
                alert(j.rewritten)
              }}
            >
              🪄 Rewrite with AI
            </button>
          </div>

          <div className="section">
            <h3>Keyword Density</h3>
            <div className="bar"><div style={{ width: (score?.metrics?.keywordDensity || 15) + '%' }} /></div>
          </div>

          <div className="section" style={{ marginTop: 16 }}>
            <h3>Badges</h3>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {(score?.badges || []).map((b: string) => (
                <span key={b} style={{ padding: '6px 10px', background: 'rgba(255,255,255,0.06)', borderRadius: 999 }}>{b}</span>
              ))}
            </div>
          </div>

          <div className="section">
            <h3>Actions</h3>
            <button
              className="primary"
              style={{ width: '100%', background: '#2563eb' }}
              disabled={!resumeId}
              onClick={async () => {
                const fd = new FormData();
                fd.append('resumeId', resumeId);
                fd.append('public', 'true');
                await fetch(`${API}/share`, { method: 'POST', body: fd });
                alert("Resume is now public! (Anyone with link can roast it)");
              }}
            >
              🌍 Share for Roasting
            </button>
          </div>

          <div className="section">
            <h3>ATS Sandbox</h3>
            <div style={{ marginBottom: 10 }}>
              <button
                style={{ fontSize: 12, padding: '4px 8px', background: ats?.view === 'raw' ? '#fff' : 'rgba(255,255,255,0.1)', color: ats?.view === 'raw' ? '#000' : '#fff', border: 'none', borderRadius: 4, cursor: 'pointer', marginRight: 8 }}
                onClick={() => setAts({ ...ats, view: 'raw' })}
              >
                Raw Text
              </button>
              <button
                style={{ fontSize: 12, padding: '4px 8px', background: ats?.view === 'flags' ? '#fff' : 'rgba(255,255,255,0.1)', color: ats?.view === 'flags' ? '#000' : '#fff', border: 'none', borderRadius: 4, cursor: 'pointer' }}
                onClick={() => setAts({ ...ats, view: 'flags' })}
              >
                Issues
              </button>
            </div>

            {ats?.view === 'raw' ? (
              <div style={{ fontSize: 10, fontFamily: 'monospace', background: 'rgba(0,0,0,0.3)', padding: 10, borderRadius: 4, maxHeight: 150, overflowY: 'auto', whiteSpace: 'pre-wrap' }}>
                {ats?.preview || "No text parsed."}
              </div>
            ) : (
              <div>
                <div className="bar"><div style={{ width: (ats?.flags?.length ? Math.max(10, 100 - ats.flags.length * 20) : 100) + '%' }} /></div>
                <div style={{ fontSize: 12, opacity: .85, marginTop: 6 }}>
                  {(ats?.flags || []).length === 0 && <div>✅ No major ATS issues found.</div>}
                  {(ats?.flags || []).map((f: string) => <div key={f} style={{ color: '#ff4b4b' }}>• {f}</div>)}
                </div>
              </div>
            )}
          </div>

          <div className="section">
            <h3>Leaderboard (Top)</h3>
            {board.map(b => (
              <div className="leader-row" key={b.rank}>
                <div>#{b.rank} <strong style={{ marginLeft: 6 }}>{b.alias}</strong></div>
                <div>{b.total}</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
