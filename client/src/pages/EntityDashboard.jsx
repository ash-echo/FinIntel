import React, { useEffect, useState, useRef } from 'react';
import { io } from 'socket.io-client';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, AreaChart, Area } from 'recharts';
import { AlertTriangle, ShieldCheck, ShieldAlert, Activity, DollarSign, MapPin, Smartphone } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import clsx from 'clsx';

const socket = io('http://localhost:3001');

// Mini Sparkline Component
const Sparkline = ({ data, color }) => (
    <div className="h-10 w-24">
        <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data}>
                <Area type="monotone" dataKey="score" stroke={color} fill={color} fillOpacity={0.2} isAnimationActive={false} />
            </AreaChart>
        </ResponsiveContainer>
    </div>
);

export default function EntityDashboard({ entityName, entityId, color }) {
    const [transactions, setTransactions] = useState([]);
    const [stats, setStats] = useState({ highRisk: 0, total: 0, avgRisk: 0 });
    const [chartData, setChartData] = useState([]);
    const [latestAlert, setLatestAlert] = useState(null);
    const scrollRef = useRef(null);

    const themeColor = color === 'cyan' ? '#00f3ff' : '#ffb000'; // Neon Cyan or Amber

    useEffect(() => {
        // Determine which data key to listen for based on entityId
        const dataKey = entityId === 'BANK_A' ? 'bankA' : 'bankB';

        const handleNewTransaction = (data) => {
            const tx = data[dataKey];

            setTransactions(prev => {
                const updated = [tx, ...prev].slice(0, 50); // Keep last 50
                return updated;
            });

            // Update Chart Data (Risk Score over time)
            setChartData(prev => {
                const point = { time: new Date(tx.timestamp).toLocaleTimeString(), score: tx.score };
                return [...prev, point].slice(-20); // Keep last 20 points
            });

            // Update basic stats
            setStats(prev => {
                const isHighRisk = tx.decision === 'BLOCK' || tx.decision === 'FLAG';
                const newTotal = prev.total + 1;
                const newHighRisk = isHighRisk ? prev.highRisk + 1 : prev.highRisk;
                // Simple running average approximation for demo smoothness
                const newAvg = ((prev.avgRisk * prev.total) + tx.score) / newTotal;

                return {
                    total: newTotal,
                    highRisk: newHighRisk,
                    avgRisk: newAvg
                };
            });

            // Trigger Alert if Blocked
            if (tx.decision === 'BLOCK') {
                setLatestAlert({
                    id: tx.id,
                    message: `Blocked high-value transaction from ${tx.location}`,
                    score: tx.score
                });
                // Clear alert after 3 seconds
                setTimeout(() => setLatestAlert(null), 3000);
            }
        };

        socket.on('new-transactions', handleNewTransaction);

        return () => {
            socket.off('new-transactions', handleNewTransaction);
        };
    }, [entityId]);

    return (
        <div className="grid grid-cols-12 gap-6 h-[calc(100vh-100px)]">

            {/* LEFT COLUMN: LIVE FEED */}
            <div className="col-span-3 glass-panel rounded-xl flex flex-col overflow-hidden">
                <div className="p-4 border-b border-white/10 flex items-center justify-between">
                    <h2 className="font-mono text-sm text-gray-400">LIVE SEGMENT STREAM</h2>
                    <div className="flex items-center gap-2">
                        <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
                        <span className="text-xs text-green-500">RECEIVING</span>
                    </div>
                </div>

                <div className="flex-1 overflow-y-auto p-4 space-y-3" ref={scrollRef}>
                    <AnimatePresence initial={false}>
                        {transactions.map((tx) => (
                            <motion.div
                                key={tx.id}
                                initial={{ opacity: 0, x: -20 }}
                                animate={{ opacity: 1, x: 0 }}
                                exit={{ opacity: 0 }}
                                className={clsx(
                                    "p-3 rounded border border-white/5 text-xs font-mono relative overflow-hidden group hover:border-white/20 transition-colors cursor-pointer",
                                    tx.decision === 'BLOCK' && "bg-neon-red/10 border-neon-red/30",
                                    tx.decision === 'FLAG' && "bg-neon-amber/10 border-neon-amber/30",
                                    tx.decision === 'ALLOW' && "bg-white/5"
                                )}
                            >
                                {/* Status Indicator Line */}
                                <div className={clsx(
                                    "absolute left-0 top-0 bottom-0 w-1",
                                    tx.decision === 'BLOCK' ? "bg-neon-red" :
                                        tx.decision === 'FLAG' ? "bg-neon-amber" : "bg-emerald-500"
                                )} />

                                <div className="flex justify-between items-start mb-1 pl-2">
                                    <span className="text-gray-400">{tx.timestamp.split('T')[1].split('.')[0]}</span>
                                    <span className={clsx(
                                        "font-bold",
                                        tx.decision === 'BLOCK' ? "text-neon-red" :
                                            tx.decision === 'FLAG' ? "text-neon-amber" : "text-emerald-400"
                                    )}>{tx.decision}</span>
                                </div>

                                <div className="pl-2 space-y-1">
                                    <div className="flex items-center gap-2 text-white/90">
                                        <DollarSign size={10} className="text-gray-500" />
                                        <span>${tx.amount.toFixed(2)}</span>
                                    </div>
                                    <div className="flex justify-between">
                                        <div className="flex items-center gap-2 text-gray-400">
                                            <MapPin size={10} />
                                            <span>{tx.location}</span>
                                        </div>
                                    </div>
                                    <div className="flex mt-2 pt-2 border-t border-white/10 justify-between items-center">
                                        <div className="flex items-center gap-2 text-gray-500">
                                            <Smartphone size={10} />
                                            <span className="truncate max-w-[80px]">{tx.deviceId}</span>
                                        </div>
                                        <span className={clsx(
                                            "px-1.5 py-0.5 rounded text-[10px]",
                                            tx.score > 80 ? "bg-neon-red text-black font-bold" : "bg-white/10 text-gray-300"
                                        )}>Risk: {tx.score}</span>
                                    </div>
                                </div>

                            </motion.div>
                        ))}
                    </AnimatePresence>
                </div>
            </div>

            {/* MIDDLE COLUMN: VISUALIZATIONS */}
            <div className="col-span-6 flex flex-col gap-6">

                {/* KPI ROW */}
                <div className="grid grid-cols-3 gap-4">
                    <div className="glass-panel p-4 rounded-xl relative overflow-hidden">
                        <div className="absolute top-0 right-0 p-4 opacity-10">
                            <Activity size={40} color={themeColor} />
                        </div>
                        <p className="text-sm text-gray-400">Avg Risk Level</p>
                        <h3 className="text-3xl font-bold mt-1" style={{ color: themeColor }}>
                            {Math.round(stats.avgRisk)}<span className="text-sm opacity-50 ml-1">/100</span>
                        </h3>
                        <div className="mt-2 h-1 w-full bg-white/10 rounded-full overflow-hidden">
                            <div className="h-full transition-all duration-500" style={{ width: `${stats.avgRisk}%`, backgroundColor: themeColor }} />
                        </div>
                    </div>

                    <div className="glass-panel p-4 rounded-xl relative overflow-hidden">
                        <div className="absolute top-0 right-0 p-4 opacity-10">
                            <ShieldAlert size={40} className="text-neon-red" />
                        </div>
                        <p className="text-sm text-gray-400">Threats Stopped</p>
                        <h3 className="text-3xl font-bold mt-1 text-white">
                            {stats.highRisk}
                        </h3>
                        <p className="text-xs text-neon-red mt-1">Immediate Action Taken</p>
                    </div>

                    <div className="glass-panel p-4 rounded-xl relative overflow-hidden flex flex-col justify-center items-center text-center">
                        <p className="text-xs text-gray-500 mb-1">NODE STATUS</p>
                        <div className="px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-sm font-bold flex items-center gap-2">
                            <span className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse" />
                            ACTIVE
                        </div>
                        <p className="text-[10px] text-gray-600 mt-2 font-mono">{entityId}</p>
                    </div>
                </div>

                {/* MAIN CHART */}
                <div className="flex-1 glass-panel rounded-xl p-6 flex flex-col">
                    <h3 className="text-lg font-medium mb-4 flex items-center gap-2">
                        <Activity size={18} className="text-gray-400" />
                        Live Risk Velocity
                    </h3>
                    <div className="flex-1 w-full min-h-[300px]">
                        <ResponsiveContainer width="100%" height="100%">
                            <LineChart data={chartData}>
                                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                                <XAxis dataKey="time" stroke="#444" tick={{ fontSize: 10 }} tickMargin={10} />
                                <YAxis stroke="#444" tick={{ fontSize: 10 }} domain={[0, 100]} />
                                <Tooltip
                                    contentStyle={{ backgroundColor: '#000', border: '1px solid #333' }}
                                    itemStyle={{ color: '#fff' }}
                                />
                                <Line
                                    type="monotone"
                                    dataKey="score"
                                    stroke={themeColor}
                                    strokeWidth={2}
                                    dot={false}
                                    activeDot={{ r: 4, fill: '#fff' }}
                                    isAnimationActive={true}
                                />
                            </LineChart>
                        </ResponsiveContainer>
                    </div>
                </div>
            </div>

            {/* RIGHT COLUMN: ALERTS & INSIGHTS */}
            <div className="col-span-3 flex flex-col gap-6">

                {/* ALERT BOX - Animate in when active */}
                <AnimatePresence>
                    {latestAlert && (
                        <motion.div
                            initial={{ opacity: 0, y: -20, scale: 0.95 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.95 }}
                            className="glass-panel p-4 rounded-xl border border-neon-red/50 bg-neon-red/5 shadow-[0_0_20px_rgba(255,0,60,0.2)]"
                        >
                            <div className="flex items-start gap-3">
                                <div className="p-2 bg-neon-red/20 rounded-lg">
                                    <ShieldAlert size={20} className="text-neon-red" />
                                </div>
                                <div>
                                    <h4 className="font-bold text-neon-red text-sm">THREAT DETECTED</h4>
                                    <p className="text-xs text-white/80 mt-1 leading-relaxed">
                                        {latestAlert.message}
                                    </p>
                                    <p className="text-xs font-mono text-neon-red mt-2">RISK SCORE: {latestAlert.score}</p>
                                </div>
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>

                <div className="glass-panel rounded-xl p-4 flex-1">
                    <h3 className="text-sm font-medium text-gray-400 mb-4">RISK DISTRIBUTION</h3>

                    <div className="space-y-4">
                        {/* Mock Distribution Bars */}
                        <div>
                            <div className="flex justify-between text-xs mb-1">
                                <span className="text-emerald-400">Allow (Low Risk)</span>
                                <span className="text-gray-500">72%</span>
                            </div>
                            <div className="h-1.5 w-full bg-white/5 rounded-full overflow-hidden">
                                <div className="h-full bg-emerald-500 w-[72%]" />
                            </div>
                        </div>

                        <div>
                            <div className="flex justify-between text-xs mb-1">
                                <span className="text-neon-amber">Flag (Suspicious)</span>
                                <span className="text-gray-500">18%</span>
                            </div>
                            <div className="h-1.5 w-full bg-white/5 rounded-full overflow-hidden">
                                <div className="h-full bg-neon-amber w-[18%]" />
                            </div>
                        </div>

                        <div>
                            <div className="flex justify-between text-xs mb-1">
                                <span className="text-neon-red">Block (Critical)</span>
                                <span className="text-gray-500">10%</span>
                            </div>
                            <div className="h-1.5 w-full bg-white/5 rounded-full overflow-hidden">
                                <div className="h-full bg-neon-red w-[10%]" />
                            </div>
                        </div>
                    </div>

                    <div className="mt-8 p-4 bg-white/5 rounded-lg border border-white/5">
                        <h4 className="text-xs font-bold text-gray-300 mb-2">ACTIVE RULES</h4>
                        <ul className="text-[10px] text-gray-500 space-y-2 font-mono">
                            <li className="flex items-center gap-2">
                                <div className="w-1.5 h-1.5 rounded-full bg-emerald-500"></div>
                                &gt; $2000 AMOUNT THRESHOLD
                            </li>
                            <li className="flex items-center gap-2">
                                <div className="w-1.5 h-1.5 rounded-full bg-emerald-500"></div>
                                GEO-VELOCITY CHECK
                            </li>
                            <li className="flex items-center gap-2">
                                <div className="w-1.5 h-1.5 rounded-full bg-emerald-500"></div>
                                DEVICE FINGERPRINTING
                            </li>
                        </ul>
                    </div>
                </div>

            </div>
        </div>
    );
}
