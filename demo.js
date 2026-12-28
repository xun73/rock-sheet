// ===== 試用模式的模擬資料；接上試算表後不會用到 =====
function demoData() {
  const names = ['玄武岩粉絲', '小石頭', '花崗岩', '板塊漂移', '地科魂', '安山岩', '火山灰', '化石獵人'];
  return { joined: 46, done: 41, players: 44, plays: 97, score: 58.4, accuracy: 0.81, fast: { name: '火山灰', v: 512 }, combo: { name: '小石頭', v: 14 },
    rank: names.map((name, i) => ({ name, score: 118 - i * 6, accuracy: 1 - i * 0.02, reaction: 540 + i * 31 })),
    wrong: [['片麻岩', 23], ['砂岩', 17], ['大理岩', 12], ['礫岩', 9]],
    polls: QUESTIONS.map((q, i) => { const n = 45 - i * 2, counts = {}; q.options.forEach((o, k) => counts[o] = q.multi ? Math.round(n * ([0.92, 0.76, 0.42, 0.3, 0.05][k] ?? 0.08)) : [0.4, 0.35, 0.25].map((x, j) => j === 2 ? n - Math.round(n * 0.4) - Math.round(n * 0.35) : Math.round(n * x))[k] ?? 0); return { n, counts }; }) };
}
