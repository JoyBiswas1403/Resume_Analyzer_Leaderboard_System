import { motion } from 'framer-motion'

interface LeaderboardProps {
    board: any[];
    league: string;
    setLeague: (l: string) => void;
    setRoastId: (id: string) => void;
}

export default function Leaderboard({ board, league, setLeague, setRoastId }: LeaderboardProps) {
    return (
        <motion.div
            className="card"
            style={{ width: '100%', maxWidth: 800 }}
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5 }}
        >
            <h2>Leaderboard</h2>
            <div className="section" style={{ display: 'flex', gap: 12, alignItems: 'center', marginBottom: 20 }}>
                <label>League</label>
                <select
                    value={league}
                    onChange={e => setLeague(e.target.value)}
                    style={{ background: '#fff', color: 'var(--text-main)', border: '1px solid #E4E4E4', borderRadius: 8, padding: '8px 12px' }}
                >
                    <option value="all">All Leagues</option>
                    <option value="Gold">Gold (86-100)</option>
                    <option value="Silver">Silver (61-85)</option>
                    <option value="Bronze">Bronze (0-60)</option>
                </select>
            </div>

            {/* Podium for Top 3 */}
            {board.length >= 3 && (
                <div className="podium-container">
                    {/* 2nd Place */}
                    <motion.div
                        className="podium-card podium-2"
                        initial={{ y: 50, opacity: 0 }}
                        animate={{ y: 0, opacity: 1 }}
                        transition={{ delay: 0.2 }}
                    >
                        <div className="podium-rank">2</div>
                        <div className="podium-avatar"></div>
                        <div style={{ fontWeight: 700, marginBottom: 4 }}>{board[1].alias}</div>
                        <div style={{ color: 'var(--primary)', fontWeight: 800 }}>{board[1].total}</div>
                        <div style={{ fontSize: 10, color: 'var(--text-light)', marginTop: 4 }}>Silver</div>
                    </motion.div>
                    {/* 1st Place */}
                    <motion.div
                        className="podium-card podium-1"
                        initial={{ y: 50, opacity: 0 }}
                        animate={{ y: 0, opacity: 1 }}
                        transition={{ delay: 0.4 }}
                    >
                        <div className="podium-rank" style={{ background: '#FFD700', color: '#000' }}>1</div>
                        <div className="podium-avatar" style={{ width: 80, height: 80 }}></div>
                        <div style={{ fontWeight: 700, marginBottom: 4, fontSize: 18 }}>{board[0].alias}</div>
                        <div style={{ color: 'var(--primary)', fontWeight: 800, fontSize: 20 }}>{board[0].total}</div>
                        <div style={{ fontSize: 10, color: 'var(--text-light)', marginTop: 4 }}>Gold</div>
                    </motion.div>
                    {/* 3rd Place */}
                    <motion.div
                        className="podium-card podium-3"
                        initial={{ y: 50, opacity: 0 }}
                        animate={{ y: 0, opacity: 1 }}
                        transition={{ delay: 0.6 }}
                    >
                        <div className="podium-rank">3</div>
                        <div className="podium-avatar"></div>
                        <div style={{ fontWeight: 700, marginBottom: 4 }}>{board[2].alias}</div>
                        <div style={{ color: 'var(--primary)', fontWeight: 800 }}>{board[2].total}</div>
                        <div style={{ fontSize: 10, color: 'var(--text-light)', marginTop: 4 }}>Bronze</div>
                    </motion.div>
                </div>
            )}

            <div className="section">
                <div className="leader-row" style={{ fontWeight: 'bold', background: 'transparent', border: 'none', padding: '0 20px', color: 'var(--text-light)' }}>
                    <div>Rank / User</div>
                    <div>Score</div>
                </div>
                {board.slice(3).map((b, i) => (
                    <motion.div
                        className="leader-row"
                        key={b.rank}
                        initial={{ x: -20, opacity: 0 }}
                        animate={{ x: 0, opacity: 1 }}
                        transition={{ delay: 0.1 * i }}
                    >
                        <div className="info">
                            <div className="rank">#{b.rank}</div>
                            <div className="avatar"></div>
                            <div>
                                <div className="name">{b.alias}</div>
                                {b.cohort !== 'global' && <div style={{ fontSize: 11, color: 'var(--text-light)' }}>{b.cohort}</div>}
                            </div>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                            <div className="score">{b.total}</div>
                            <button
                                style={{ padding: '6px 12px', fontSize: 12, background: '#FFE5E5', border: 'none', borderRadius: 8, color: '#FF4B4B', cursor: 'pointer', fontWeight: 600 }}
                                onClick={() => setRoastId(b.resume_id)}
                            >
                                🔥 Roast
                            </button>
                        </div>
                    </motion.div>
                ))}
                {board.length === 0 && <div style={{ padding: 20, textAlign: 'center', color: 'var(--text-light)' }}>No scores yet in this league.</div>}
            </div>
        </motion.div>
    )
}
