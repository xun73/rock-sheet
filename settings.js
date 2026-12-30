// ===== 題目設定：要改題目或選項，只需要改這個檔案 =====
// 題目依順序對應試算表的「問題」欄。演講開始後請不要更動順序或選項文字。最多 10 題。
const GAME_TOPIC = '';      // 空白＝每局隨機；要全場統一就填 火成岩、沉積岩 或 變質岩
const QUESTIONS = [
  { title: '你的任教階段？', multi: true,
    options: ['國小', '國中', '高中職', '大專', '其他', '沒有教學經驗'], none: '沒有教學經驗' },
  { title: '你的任教科目？', multi: true,
    options: ['地球科學', '物理', '化學', '生物', '數學與科技', '語文與社會', '其他科目', '沒有任教'], none: '沒有任教' },
  { title: '你用過哪些 AI？', multi: true,
    options: ['ChatGPT', 'Gemini', 'Claude', '其他 AI', '都沒用過'], none: '都沒用過' },
  { title: '你用 AI 做過互動教材嗎？',
    options: ['做過', '沒做過，但想試試', '沒做過'] },
  { title: '你用過 AI agent 嗎？', hint: '會自己讀檔、改檔、執行的 AI，例如 Codex、Claude Code',
    options: ['用過', '聽過，沒用過', '第一次聽到'] },
  { title: '最想用 AI 幫忙做什麼？', multi: true,
    options: ['製作教材', '出題與批改', '行政文書', '翻譯與字幕', '分析資料', '還沒想到'], none: '還沒想到' },
];
