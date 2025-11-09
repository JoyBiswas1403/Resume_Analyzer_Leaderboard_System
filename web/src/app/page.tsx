'use client'

import { useEffect, useState } from 'react'
import { Search, History, Trophy, Settings as Cog } from 'lucide-react'

const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'

type LeaderRow = { alias: string; cohort?: string; total: number; match: number; rank: number }

export default function Page(){
  const [active, setActive] = useState<'analyze'|'history'|'leaderboard'|'settings'>('analyze')
  const [file, setFile] = useState<File | null>(null)
  const [resumeId, setResumeId] = useState<string>('')
  const [rawText, setRawText] = useState<string>('')

  const [jd, setJd] = useState<string>('')              // job description (optional)
  const [cohort, setCohort] = useState<string>('global')
  const [score, setScore] = useState<any>(null)
  const [ats, setAts] = useState<any>(null)
  const [board, setBoard] = useState<LeaderRow[]>([])

  const [loading, setLoading] = useState(false)
  const [exporting, setExporting] = useState(false)

  async function fetchBoard(scope: 'global'|'cohort' = 'global'){
    const url = scope === 'global'
      ? `${API}/leaderboard?scope=global`
      : `${API}/leaderboard?scope=cohort&cohort=${encodeURIComponent(cohort)}`
    const res = await fetch(url)
    const j = await res.json()
    setBoard(j.rows || [])
  }
  useEffect(() => { fetchBoard('global') }, [])

  async function onUpload(){
    if(!file) return
    setLoading(true)
    const fd = new FormData()
    fd.append('file', file)
    const res = await fetch(`${API}/upload`, { method:'POST', body:fd })
    const j = await res.json()
    setResumeId(j.resumeId)
    setRawText(j.parse?.rawText || '')
    setLoading(false)
  }

  async function onScore(){
    if(!resumeId || !rawText) return
    setLoading(true)
    const fd = new FormData()
    fd.append('resumeId', resumeId)
    fd.append('rawText', rawText)
    fd.append('alias', 'User'+ Math.floor(Math.random()*999))
    fd.append('jdText', jd)
    fd.append('cohort', cohort)
    const res = await fetch(`${API}/score`, { method:'POST', body:fd })
    const j = await res.json()
    setScore(j)

    // ATS sandbox
    const f2 = new FormData()
    f2.append('resumeId', resumeId)
    f2.append('rawText', rawText)
    const atsRes = await fetch(`${API}/ats-sim`, { method:'POST', body: f2 })
    const atsJ = await atsRes.json()
    setAts(atsJ)

    setLoading(false)
    fetchBoard(cohort === 'global' ? 'global' : 'cohort')
  }

  // helpers for dynamic bars
  const s = score?.scores;
  const clamp = (n:number)=> Math.max(5, Math.min(100, n||0));
  const w = (n:number)=> `${clamp(n)}%`;

  return (
    <div className="container">
      {/* Sidebar */}
      <div className="card sidenav">
        {[
          {label:'Analyze', id:'analyze', Icon: Search},
          {label:'History', id:'history', Icon: History},
          {label:'Leaderboard', id:'leaderboard', Icon: Trophy},
          {label:'Settings', id:'settings', Icon: Cog},
        ].map(({label,id,Icon})=>(
          <div
            key={id}
            className={'item ' + (active===id?'active':'')}
            title={label}
            onClick={()=>setActive(id as any)}
          >
            <Icon size={18} />
          </div>
        ))}
      </div>

      {/* Center panel */}
      <div className="card">
        <h2>Analyze</h2>

        <div className="section">
          <h3>Experience</h3>
          <div className="bar"><div style={{width: w(s?.impact)}} /></div>
        </div>
        <div className="section">
          <h3>Skills</h3>
          <div className="bar"><div style={{width: w(s?.match)}} /></div>
        </div>
        <div className="section">
          <h3>Education</h3>
          <div className="bar"><div style={{width: w(s?.structure)}} /></div>
        </div>
        <div className="section">
          <h3>Summary</h3>
          <div className="bar"><div style={{width: w(s?.language)}} /></div>
        </div>

        {/* JD paste (optional) */}
        <div className="section">
          <h3>Target Job Description (optional)</h3>
          <textarea
            placeholder="Paste JD here to boost Match scoring..."
            value={jd}
            onChange={e=>setJd(e.target.value)}
          />
        </div>

        {/* Parsed text */}
        <textarea
          placeholder="Parsed text will appear here..."
          value={rawText}
          onChange={e=>setRawText(e.target.value)}
        />

        {/* Controls */}
        <div className="section" style={{display:'flex', gap:12, alignItems:'center'}}>
          <label>Cohort</label>
          <select
            value={cohort}
            onChange={e=>setCohort(e.target.value)}
            style={{background:'rgba(255,255,255,0.03)', color:'#e6e6e6', border:'1px solid rgba(255,255,255,0.1)', borderRadius:8, padding:'6px 10px'}}
          >
            <option value="global">Global</option>
            <option value="cohort-a">Cohort A</option>
            <option value="cohort-b">Cohort B</option>
          </select>
        </div>

        <div className="upload">
          <input type="file" onChange={e=>setFile(e.target.files?.[0]||null)} />
          <button className="primary" disabled={loading} onClick={onUpload}>{loading? 'Uploading...' : 'Upload Resume'}</button>
          <button className="primary" style={{opacity: resumeId?1:.6}} disabled={!resumeId||loading} onClick={onScore}>{loading? 'Scoring...' : 'Score'}</button>
          <button
            className="primary"
            style={{opacity: resumeId?1:.6}}
            disabled={!resumeId||loading||exporting}
            onClick={async()=>{
              if(!resumeId) return; setExporting(true);
              const url = `${API}/export/pdf?resumeId=${encodeURIComponent(resumeId)}`
              const res = await fetch(url);
              const blob = await res.blob();
              const a = document.createElement('a');
              a.href = URL.createObjectURL(blob);
              a.download = `scorecard_${resumeId}.pdf`;
              document.body.appendChild(a); a.click(); a.remove();
              setExporting(false);
            }}
          >
            {exporting? 'Exporting...' : 'Export PDF'}
          </button>
        </div>
      </div>

      {/* Right rail */}
      <div className="card right">
        <div style={{textAlign:'center'}}>
          <div className="gauge">
            <svg width="180" height="180">
              <circle className="ring" cx="90" cy="90" r="78"></circle>
              <circle
                className="val"
                cx="90" cy="90" r="78"
                style={{ ['--dash' as any]: `${440 - 440*((score?.scores?.total||0)/100)}` as any, animation: 'fill 1.2s ease forwards' }}
              />
            </svg>
            <div style={{position:'absolute', top:'50%', left:'50%', transform:'translate(-50%,-50%)', textAlign:'center'}}>
              <div style={{fontSize:26, fontWeight:800}}>{score?.scores?.total ?? 0}%</div>
              <div style={{fontSize:12, opacity:.8}}>{score?.scores ? 'Overall' : 'Waiting…'}</div>
            </div>
          </div>
        </div>

        <div className="section" style={{marginTop:16}}>
          <h3>Readability</h3>
          <div className="bar"><div style={{width: (score?.metrics?.readability?.avgSentenceLen ? Math.min(100, 200/(score.metrics.readability.avgSentenceLen)) : 70) + '%'}} /></div>
          <div className="bar" style={{marginTop:6}}><div style={{width: (score?.metrics?.readability?.grade ? Math.max(5, 100-(score.metrics.readability.grade*6)) : 60) + '%'}} /></div>
        </div>

        <div className="section">
          <h3>Keyword Density</h3>
          <div className="bar"><div style={{width: (score?.metrics?.keywordDensity || 15) + '%'}} /></div>
        </div>

        <div className="section" style={{marginTop:16}}>
          <h3>Badges</h3>
          <div style={{display:'flex', gap:8, flexWrap:'wrap'}}>
            {(score?.badges||[]).map((b: string)=>(
              <span key={b} style={{padding:'6px 10px', background:'rgba(255,255,255,0.06)', borderRadius:999}}>{b}</span>
            ))}
          </div>
        </div>

        <div className="section">
          <h3>ATS Sandbox</h3>
          <div className="bar"><div style={{width: (score?.metrics?.ats?.tables?30:80)+'%'}} /></div>
          <div style={{fontSize:12, opacity:.85, marginTop:6}}>
            {(ats?.flags||[]).map((f:string)=> <div key={f}>• {f}</div>)}
          </div>
        </div>

        <div className="section">
          <h3>Leaderboard (Top)</h3>
          {board.map(b => (
            <div className="leader-row" key={b.rank}>
              <div>#{b.rank} <strong style={{marginLeft:6}}>{b.alias}</strong></div>
              <div>{b.total}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
