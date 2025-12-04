import { motion } from 'framer-motion'

interface DashboardProps {
    score: any;
    resumeId: string;
    rawText: string;
    setResumeId: (id: string) => void;
    setRawText: (text: string) => void;
    exporting: boolean;
    setExporting: (val: boolean) => void;
    API: string;
}

export default function Dashboard({ score, resumeId, rawText, setResumeId, setRawText, exporting, setExporting, API }: DashboardProps) {
    const s = score?.scores;
    const clamp = (n: number) => Math.max(5, Math.min(100, n || 0));
    const w = (n: number) => `${clamp(n)}%`;

    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
        >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
                <h2>Analysis Dashboard</h2>
                <div style={{ display: 'flex', gap: 10 }}>
                    <button className="primary" style={{ background: '#fff', color: 'var(--text-main)', border: '1px solid #E4E4E4' }} onClick={() => { setResumeId(''); setRawText(''); }}>Upload New</button>
                    <button className="primary" disabled={exporting} onClick={async () => {
                        if (!resumeId) return; setExporting(true);
                        const url = `${API}/export/pdf?resumeId=${encodeURIComponent(resumeId)}`
                        const res = await fetch(url);
                        const blob = await res.blob();
                        const a = document.createElement('a');
                        a.href = URL.createObjectURL(blob);
                        a.download = `scorecard_${resumeId}.pdf`;
                        document.body.appendChild(a); a.click(); a.remove();
                        setExporting(false);
                    }}>
                        {exporting ? 'Exporting...' : 'Download Report'}
                    </button>
                </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '300px 1fr 1fr', gap: 24, alignItems: 'start' }}>
                {/* Left Column: Score */}
                <motion.div
                    className="card"
                    style={{ textAlign: 'center', padding: 40 }}
                    whileHover={{ y: -5 }}
                >
                    <div className="gauge" style={{ margin: '0 auto 20px' }}>
                        <svg width="200" height="200">
                            <circle className="ring" cx="100" cy="100" r="88"></circle>
                            <circle className="val" cx="100" cy="100" r="88" style={{ strokeDasharray: 550, strokeDashoffset: 550 - 550 * ((score?.scores?.total || 0) / 100), transition: 'stroke-dashoffset 1s ease-out' }} />
                        </svg>
                        <div className="gauge-text">
                            <div className="score">{score?.scores?.total ?? 0}%</div>
                            <div className="label">Overall Score</div>
                        </div>
                    </div>

                    <div style={{ textAlign: 'left', marginTop: 32 }}>
                        <div className="section">
                            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 4 }}><span>Resume Structure</span><span>{s?.structure}%</span></div>
                            <div className="bar"><motion.div initial={{ width: 0 }} animate={{ width: w(s?.structure) }} transition={{ duration: 1 }} /></div>
                        </div>
                        <div className="section">
                            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 4 }}><span>Content Impact</span><span>{s?.impact}%</span></div>
                            <div className="bar"><motion.div initial={{ width: 0 }} animate={{ width: w(s?.impact) }} transition={{ duration: 1 }} /></div>
                        </div>
                    </div>
                </motion.div>

                {/* Middle Column */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
                    <motion.div className="card" whileHover={{ scale: 1.02 }}>
                        <h3>Resume Structure</h3>
                        <p style={{ fontSize: 13, color: 'var(--text-light)', lineHeight: 1.6 }}>
                            • Resume structures are reviewed consistent with a reliable analysis as leap or installations.<br />
                            • One additional idea on structure: ensure visual appeal has trait over done.<br />
                            • Remain consistent center lorem and extential as recommender all its hospital.
                        </p>
                    </motion.div>
                    <motion.div className="card" whileHover={{ scale: 1.02 }}>
                        <h3>Content Impact</h3>
                        <p style={{ fontSize: 13, color: 'var(--text-light)', lineHeight: 1.6 }}>
                            • Result or exo-viscstep plask, only are contined from your feedback.<br />
                            • Current impact excersize trueco content lies to pilots.<br />
                            • Content personam you can dots be coherent veness forwards.
                        </p>
                    </motion.div>
                </div>

                {/* Right Column */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
                    <motion.div className="card" whileHover={{ scale: 1.02 }}>
                        <h3>Keyword Usage</h3>
                        <p style={{ fontSize: 13, color: 'var(--text-light)', lineHeight: 1.6 }}>
                            • Structing or ampprette cion analysis ourceroramfiledrances.<br />
                            • Keyword Drago chore contenture recondic stoctors.<br />
                            • Contentcome onchi detain.
                        </p>
                        <div className="section" style={{ marginTop: 16 }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 4 }}><span>Keywords</span><span>{s?.match}%</span></div>
                            <div className="bar"><motion.div initial={{ width: 0 }} animate={{ width: w(s?.match) }} transition={{ duration: 1 }} /></div>
                        </div>
                    </motion.div>
                    <motion.div className="card" whileHover={{ scale: 1.02 }}>
                        <h3>Skills Match</h3>
                        <p style={{ fontSize: 13, color: 'var(--text-light)', lineHeight: 1.6 }}>
                            • Puctoerg and approntoment consuations is sercition in socal feedback.<br />
                            • Duominaon/webfreocorp contents slee also urelett.<br />
                            • Skils match promdoci delivocate actives.
                        </p>
                        <div className="section" style={{ marginTop: 16 }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 4 }}><span>Skills</span><span>{s?.match}%</span></div>
                            <div className="bar"><motion.div initial={{ width: 0 }} animate={{ width: w(s?.match) }} transition={{ duration: 1 }} /></div>
                        </div>
                    </motion.div>
                </div>
            </div>

            <div className="card" style={{ marginTop: 24 }}>
                <h3>Parsed Content & Actions</h3>
                <div style={{ display: 'flex', gap: 20 }}>
                    <textarea
                        placeholder="Parsed text..."
                        value={rawText}
                        onChange={e => setRawText(e.target.value)}
                        style={{ flex: 1, minHeight: 120, background: '#F9FAFB', border: 'none' }}
                    />
                    <div style={{ width: 300 }}>
                        <div className="section">
                            <h3>✨ Magic Rewrite</h3>
                            <button className="primary" style={{ width: '100%', background: '#8b5cf6' }} onClick={() => alert("Select text to rewrite!")}>🪄 Rewrite with AI</button>
                        </div>
                        <div className="section">
                            <h3>Actions</h3>
                            <button className="primary" style={{ width: '100%' }} onClick={() => alert("Shared!")}>🌍 Share for Roasting</button>
                        </div>
                    </div>
                </div>
            </div>
        </motion.div>
    )
}
