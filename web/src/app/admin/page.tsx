'use client'
import { useEffect, useState } from 'react'
const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'

type Row = { alias:string; cohort?:string; total:number; match:number; rank:number }

export default function AdminPage(){
  const [scope, setScope] = useState<'global'|'cohort'>('global')
  const [cohort, setCohort] = useState('cohort-a')
  const [rows, setRows] = useState<Row[]>([])

  async function fetchRows(){
    const url = scope==='global' ? `${API}/leaderboard?scope=global` : `${API}/leaderboard?scope=cohort&cohort=${encodeURIComponent(cohort)}`
    const res = await fetch(url)
    const j = await res.json()
    setRows(j.rows || [])
  }
  useEffect(()=>{ fetchRows() }, [scope, cohort])

  return (
    <div style={{padding:24}}>
      <h2 style={{marginTop:0}}>Admin — Cohort Leaderboards</h2>
      <div style={{display:'flex', gap:12, alignItems:'center', marginBottom:16}}>
        <select value={scope} onChange={e=>setScope(e.target.value as any)}>
          <option value="global">Global</option>
          <option value="cohort">Cohort</option>
        </select>
        {scope==='cohort' && (
          <select value={cohort} onChange={e=>setCohort(e.target.value)}>
            <option value="cohort-a">Cohort A</option>
            <option value="cohort-b">Cohort B</option>
          </select>
        )}
        <button onClick={fetchRows}>Refresh</button>
      </div>
      <div className="card">
        <div style={{display:'grid', gridTemplateColumns:'60px 1fr 120px 120px 140px', gap:12, padding:'8px 12px', borderBottom:'1px solid rgba(255,255,255,0.08)'}}>
          <div>#</div><div>Alias</div><div>Total</div><div>Match</div><div>Cohort</div>
        </div>
        {rows.map(r=>(
          <div key={r.rank} style={{display:'grid', gridTemplateColumns:'60px 1fr 120px 120px 140px', gap:12, padding:'10px 12px', borderBottom:'1px solid rgba(255,255,255,0.05)'}}>
            <div>{r.rank}</div><div>{r.alias}</div><div>{r.total}</div><div>{r.match}</div><div>{r.cohort||'-'}</div>
          </div>
        ))}
      </div>
    </div>
  )
}
