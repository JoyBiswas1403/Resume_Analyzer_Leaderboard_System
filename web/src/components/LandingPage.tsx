import { motion } from 'framer-motion'
import { SignedIn, SignedOut, SignInButton, UserButton } from "@clerk/nextjs";

interface LandingPageProps {
    setActive: (page: any) => void;
}

export default function LandingPage({ setActive }: LandingPageProps) {
    return (
        <div style={{ maxWidth: 1200, margin: '0 auto', padding: 20 }}>
            {/* Header */}
            <motion.div
                initial={{ y: -20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ duration: 0.5 }}
                style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '20px 0' }}
            >
                <div style={{ fontSize: 24, fontWeight: 800 }}>Resume<span style={{ color: 'var(--primary)' }}>Checker</span></div>
                <div style={{ display: 'flex', gap: 20 }}>
                    <button onClick={() => setActive('landing')} style={{ background: 'none', border: 'none', fontWeight: 600, cursor: 'pointer', color: 'var(--text-main)' }}>Home</button>
                    <button onClick={() => setActive('leaderboard')} style={{ background: 'none', border: 'none', color: 'var(--text-light)', cursor: 'pointer', transition: 'color 0.2s' }} className="hover:text-primary">Leaderboard</button>
                    <button onClick={() => setActive('battle')} style={{ background: 'none', border: 'none', color: 'var(--text-light)', cursor: 'pointer', transition: 'color 0.2s' }} className="hover:text-primary">Battle</button>
                </div>
                <div>
                    <SignedOut>
                        <SignInButton mode="modal"><button className="primary">Sign In</button></SignInButton>
                    </SignedOut>
                    <SignedIn>
                        <UserButton afterSignOutUrl="/" />
                    </SignedIn>
                </div>
            </motion.div>

            {/* Hero Section */}
            <motion.div
                className="hero-section"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.8, ease: "easeOut" }}
            >
                <div className="hero-title">Resume<br />Checker</div>
                <div className="hero-subtitle">AI that transforms your resume into a job-winning<br />document with instant insights.</div>
                <div style={{ display: 'flex', gap: 16, justifyContent: 'center' }}>
                    <motion.button
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        className="primary"
                        style={{ fontSize: 16, padding: '16px 32px' }}
                        onClick={() => setActive('analyze')}
                    >
                        Get Started
                    </motion.button>
                    <motion.button
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        className="primary"
                        style={{ background: '#E2E6F2', color: 'var(--primary)' }}
                        onClick={() => setActive('analyze')}
                    >
                        Try Demo
                    </motion.button>
                </div>

                <div className="hero-stats">
                    <motion.div
                        className="hero-card"
                        initial={{ x: -50, opacity: 0 }}
                        animate={{ x: 0, opacity: 1 }}
                        transition={{ delay: 0.2 }}
                    >
                        <div className="gauge" style={{ width: 120, height: 120, margin: '0 auto' }}>
                            <svg width="120" height="120">
                                <circle className="ring" cx="60" cy="60" r="52" strokeWidth="8"></circle>
                                <circle className="val" cx="60" cy="60" r="52" strokeWidth="8" style={{ strokeDasharray: 326, strokeDashoffset: 326, animation: 'fill 1.2s ease forwards' }} />
                            </svg>
                            <div style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%,-50%)', textAlign: 'center' }}>
                                <div style={{ fontSize: 24, fontWeight: 800 }}>89%</div>
                                <div style={{ fontSize: 10, color: 'var(--text-light)' }}>Overall Score</div>
                            </div>
                        </div>
                    </motion.div>

                    <motion.div
                        className="hero-card"
                        style={{ background: '#6C5DD3', color: '#fff' }}
                        initial={{ x: 50, opacity: 0 }}
                        animate={{ x: 0, opacity: 1 }}
                        transition={{ delay: 0.4 }}
                    >
                        <div style={{ fontSize: 14, opacity: 0.8, marginBottom: 8 }}>User Success</div>
                        <div style={{ fontSize: 32, fontWeight: 700 }}>12k+</div>
                        <div style={{ display: 'flex', marginTop: 12 }}>
                            {[1, 2, 3].map(i => <div key={i} style={{ width: 30, height: 30, borderRadius: '50%', background: 'rgba(255,255,255,0.2)', marginLeft: -10, border: '2px solid #6C5DD3' }}></div>)}
                        </div>
                    </motion.div>
                </div>

                <motion.div
                    style={{ marginTop: 80, opacity: 0.5, display: 'flex', justifyContent: 'center', gap: 40, filter: 'grayscale(1)' }}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 0.5 }}
                    transition={{ delay: 0.8 }}
                >
                    {['ASUS', 'AECOM', 'stripe', 'nike', 'ebay', 'intel'].map(b => (
                        <div key={b} style={{ fontSize: 20, fontWeight: 700, textTransform: 'uppercase' }}>{b}</div>
                    ))}
                </motion.div>
            </motion.div>
        </div>
    )
}
