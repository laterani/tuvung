/**
 * TEST SUITE: Hihi Vocabulary (tuvung)
 * Kiểm thử toàn diện chức năng & bảo mật
 */

const fs = require('fs');
const path = require('path');

const results = [];
function recordResult(name, passed, details) {
  results.push({ name, passed, details });
  const mark = passed ? '✅ PASS' : '❌ FAIL';
  console.log(`${mark} | ${name}`);
  if (details) console.log(`   └─ ${details}`);
}

async function runTests() {
  console.log('====================================================');
  console.log('🧪 BẮT ĐẦU KIỂM THỬ DỰ ÁN: tuvung (Hihi Vocabulary)');
  console.log('====================================================\n');

  const dir = __dirname;
  const indexPath = path.join(dir, 'index.html');
  const manifestEn = path.join(dir, 'vocab_manifest.json');
  const manifestId = path.join(dir, 'vocab_manifest_indo.json');
  const swPath = path.join(dir, 'sw.js');

  // TEST 1: Cấu trúc file cơ bản
  try {
    const hasIndex = fs.existsSync(indexPath);
    const hasManifestEn = fs.existsSync(manifestEn);
    const hasManifestId = fs.existsSync(manifestId);
    const hasSw = fs.existsSync(swPath);
    const passed = hasIndex && hasManifestEn && hasManifestId && hasSw;
    recordResult('1. Cấu trúc file cơ bản', passed, `index: ${hasIndex}, manifest_en: ${hasManifestEn}, manifest_id: ${hasManifestId}, sw: ${hasSw}`);
  } catch (e) {
    recordResult('1. Cấu trúc file cơ bản', false, e.message);
  }

  // TEST 2: Kiểm tra dữ liệu từ vựng JSON Manifests
  try {
    const enData = JSON.parse(fs.readFileSync(manifestEn, 'utf8'));
    const idData = JSON.parse(fs.readFileSync(manifestId, 'utf8'));
    const enCount = (enData.topics || enData).length;
    const idCount = (idData.topics || idData).length;
    const passed = enCount > 0 && idCount > 0;
    recordResult('2. Dữ liệu từ vựng JSON Manifests', passed, `Tiếng Anh: ${enCount} chủ đề, Tiếng Indo: ${idCount} chủ đề`);
  } catch (e) {
    recordResult('2. Dữ liệu từ vựng JSON Manifests', false, e.message);
  }

  const html = fs.readFileSync(indexPath, 'utf8');

  // TEST 3: Kiểm tra lỗi escape literal \n trong HTML
  try {
    const hasLiteralSlashN = html.includes('</a>\\n');
    const passed = !hasLiteralSlashN;
    recordResult('3. Kiểm tra lỗi escape literal \\n trong HTML', passed, passed ? 'HTML sạch sẽ, không có lỗi chuỗi escape' : 'Phát hiện literal "\\n" trong mã HTML');
  } catch (e) {
    recordResult('3. Kiểm tra lỗi escape literal \\n trong HTML', false, e.message);
  }

  // TEST 4: Service Worker Cache Scope Isolation
  try {
    const sw = fs.readFileSync(swPath, 'utf8');
    const hasScopedCacheName = sw.includes('tuvung-') || sw.includes('hihi-tuvung');
    const deletesOnlyOwnCache = sw.includes("CACHE_PREFIX") || sw.includes("startsWith('tuvung-')") || sw.includes("startsWith('hihi-tuvung')") || sw.includes("key !== CACHE_NAME && key.startsWith('tuvung')");
    const passed = hasScopedCacheName && deletesOnlyOwnCache;
    recordResult('4. Kiểm tra cô lập Service Worker cache', passed, passed ? 'Cache name và logic xóa cache đã được cô lập theo app' : 'SW xóa cache toàn domain hoặc dùng tên chung');
  } catch (e) {
    recordResult('4. Kiểm tra cô lập Service Worker cache', false, e.message);
  }

  // TEST 5: Kiểm tra cú pháp sạch của hàm askAI (không bị comment tutorial / duplicate function)
  try {
    const hasDuplicateTrim = (html.match(/function trimAICache/g) || []).length > 0;
    const hasTutorialComment = html.includes('// Thêm hàm giới hạn cache') || html.includes('// Trong window.askAI() sau khi lưu cache');
    const passed = !hasDuplicateTrim && !hasTutorialComment;
    recordResult('5. Kiểm tra mã nguồn sạch của hàm askAI', passed, passed ? 'Hàm askAI sạch và tối ưu' : `Phát hiện code rác/comment tutorial thừa trong askAI`);
  } catch (e) {
    recordResult('5. Kiểm tra mã nguồn sạch của hàm askAI', false, e.message);
  }

  // TEST 6: Loại bỏ dead code trong TTS (không throw Azure giả)
  try {
    const hasDeadAzureThrow = html.includes('throw new Error("Azure TTS đã loại bỏ")');
    const passed = !hasDeadAzureThrow;
    recordResult('6. Tối ưu luồng TTS (loại bỏ throw/catch Azure giả)', passed, passed ? 'Luồng TTS chuyển mượt sang Google/WebSpeech' : 'Còn đoạn code throw Azure giả làm chậm TTS');
  } catch (e) {
    recordResult('6. Tối ưu luồng TTS', false, e.message);
  }

  // TEST 7: Kiểm tra kết nối AI Gateway thực tế cho askAI (sử dụng ai-free trực tiếp)
  try {
    const t0 = Date.now();
    const res = await fetch('https://ai-free.laterani.workers.dev/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Client': 'hihi-tuvung'
      },
      body: JSON.stringify({
        messages: [
          { role: 'system', content: 'Bạn là gia sư AI giải thích từ vựng tiếng Anh.' },
          { role: 'user', content: 'Giải thích ngắn gọn từ "persistent" trong 1 câu.' }
        ],
        max_tokens: 50
      })
    });
    const lat = Date.now() - t0;
    const data = await res.json().catch(() => ({}));
    const text = data.choices?.[0]?.message?.content || data.error?.message || '';
    const passed = res.status === 200 && Boolean(data.choices?.[0]?.message?.content);
    recordResult('7. Gọi thử AI Gateway thực tế giải thích từ vựng', passed, `Status: ${res.status}, Latency: ${lat}ms, Trả lời: "${text.trim().replace(/\n/g, ' ')}"`);
  } catch (e) {
    recordResult('7. Gọi thử AI Gateway thực tế giải thích từ vựng', false, e.message);
  }

  // TEST 8: Kiểm tra đồng bộ Bảng Xếp Hạng chung & SSO Auth
  try {
    const hasHihiLbQuery = html.includes('hihi_leaderboard');
    const hasHihiAuth = html.includes('window.hihiAuth') && html.includes('tuvung-88e8d');
    const lbPath = path.join(dir, 'hihi-leaderboard.js');
    const lbJs = fs.existsSync(lbPath) ? fs.readFileSync(lbPath, 'utf8') : '';
    const hasUnifiedModal = (html.includes('hihiLeaderboardModal') || (html.includes('hihi-leaderboard.js') && lbJs.includes('hihiLeaderboardModal'))) && html.includes('hihiOpenLeaderboard');
    const passed = hasHihiLbQuery && hasHihiAuth && hasUnifiedModal;
    recordResult('8. Đồng bộ Bảng Xếp Hạng toàn hệ sinh thái & Single Sign-On (SSO)', passed, passed ? 'Đã liên kết hihi_leaderboard & SSO tuvung-88e8d' : 'Chưa đồng bộ BXH chung');
  } catch (e) {
    recordResult('8. Đồng bộ Bảng Xếp Hạng toàn hệ sinh thái & Single Sign-On (SSO)', false, e.message);
  }

  // TEST 9: Kiểm tra Spelling chờ đọc hết âm thanh mới chuyển từ tiếp theo
  try {
    const hasSkipNextProcessResult = /function checkSpellingChar[\s\S]*?window\.processResult\(true,\s*true\)[\s\S]*?completeStepAfterAudio\(target\)/.test(html);
    const noFixed600CutOnSpelling = !/function checkSpellingChar[\s\S]*?window\.speakWord\(\);\s*showToast\("Chính xác!",\s*"success"\);\s*window\.processResult\(true\);/.test(html);
    const hasCleanStopGlobalAudio = !/window\.speechSynthesis\.pause\(\);\s*\/\/ Delay 50ms/.test(html) && html.includes('activePlaybackToken++');
    const hasLangAwareFallback = html.includes("const langCode = TTS_LANG_MAP[currentLang] || 'en-US';") && html.includes('utterance.lang = langCode;');

    // Runtime simulation of completeStepAfterAudio & checkSpellingChar
    const vm = require('vm');
    const spellingStart = html.indexOf('function completeStepAfterAudio(');
    const spellingEnd = html.indexOf('function highlightChar(');
    const spellingSnippet = html.slice(spellingStart, spellingEnd);

    let nextStepCalls = 0;
    let processResultArgs = null;
    let capturedOnEnd = null;
    const mockSlots = { 'char-0': { innerText: '', classList: { add() {}, remove() {} }, style: {} }, 'char-1': { innerText: '', classList: { add() {}, remove() {} }, style: {} } };
    const ctx = {
      isProcessing: false,
      lastProcessTime: 999,
      sessionIndex: 0,
      SFX: { POP: 'pop' },
      config: { muted: false },
      window: {
        spellingTarget: 'go',
        spellingIdx: 0,
        gameStepToken: 1,
        spellingAdvanceTimer: null,
        processResult(isCorrect, skipNext) {
          processResultArgs = { isCorrect, skipNext };
          ctx.isProcessing = true;
        },
        speakText(text, onEnd) {
          capturedOnEnd = onEnd;
        }
      },
      document: {
        getElementById(id) {
          if (id === 'gameOverlay') return { style: { display: 'flex' } };
          if (id === 'spellingInput') return { blur() {}, focus() {} };
          return mockSlots[id] || null;
        },
        querySelector() { return { disabled: false }; },
        querySelectorAll() { return []; }
      },
      playSound() {},
      showToast() {},
      highlightChar() {},
      nextStep() { nextStepCalls++; },
      setTimeout,
      clearTimeout
    };
    ctx.globalThis = ctx;
    vm.runInNewContext(spellingSnippet, ctx);
    ctx.checkSpellingChar('g');
    ctx.checkSpellingChar('o');

    const didDeferUntilSpeech = processResultArgs && processResultArgs.skipNext === true && nextStepCalls === 0 && typeof capturedOnEnd === 'function';
    // Even after 700ms (more than old 600ms timeout), if audio hasn't ended yet, must NOT advance
    await new Promise(r => setTimeout(r, 700));
    const stillWaitingBeforeAudioEnds = nextStepCalls === 0;
    // Once audio finishes, waits post-audio pause (250ms) and advances exactly once
    capturedOnEnd();
    await new Promise(r => setTimeout(r, 320));
    const advancedAfterAudioEnded = nextStepCalls === 1 && ctx.isProcessing === false;

    const passed = hasSkipNextProcessResult && noFixed600CutOnSpelling && hasCleanStopGlobalAudio && hasLangAwareFallback && didDeferUntilSpeech && stillWaitingBeforeAudioEnds && advancedAfterAudioEnded;
    recordResult('9. Chính tả chờ đọc hết âm thanh mới chuyển từ', passed, `defer=${didDeferUntilSpeech}, waited700ms=${stillWaitingBeforeAudioEnds}, advancedAfterEnd=${advancedAfterAudioEnded}`);
  } catch (e) {
    recordResult('9. Chính tả chờ đọc hết âm thanh mới chuyển từ', false, e.message);
  }

  // TEST 10: Kiểm tra chế độ Nghe Thụ Động câu thông dụng hàng ngày & nguồn từ đang học
  try {
    const hasPassiveDialog = html.includes('id="listeningOverlay"') && html.includes('role="dialog"') && html.includes('aria-modal="true"');
    const hasModeControls = html.includes('data-listen-mode="sentence"') && html.includes('data-listen-mode="both"') && html.includes('data-listen-mode="word"');
    const hasSourceControls = html.includes('data-listen-source="learning"') && html.includes('data-listen-source="topic"');
    const hasExtraControls = html.includes('regenerateDailySentences') && html.includes('toggleListenRepeat') && html.includes('cycleListenSpeed');

    const vm = require('vm');
    const escStart = html.indexOf('function escapeRegex(');
    const escEnd = html.indexOf('function sanitizePhotoUrl(');
    const helperStart = html.indexOf('function isListenRunActive(');
    const helperEnd = html.indexOf('function updateListenControlsUI(');
    const renderStart = html.indexOf('function findFocusWordRange(');
    const renderEnd = html.indexOf('window.setListenMode =');

    const snippet = [
      html.slice(escStart, escEnd),
      'let currentTopicKey = "meals.json";',
      'let currentLang = "en";',
      'let masteredWords = { "apple_quả": true };',
      'let srsData = { "breakfast_bữa": { level: 1, nextReview: 100 }, "lunch_bữa": { level: 2, nextReview: 50 } };',
      'let dailyTracking = { learnedWords: ["dinner_bữa"] };',
      'let allTopics = { "meals.json": { name: "Meals", words: [{ english: "Breakfast", vietnamese: "Bữa sáng" }, { english: "Lunch", vietnamese: "Bữa trưa" }, { english: "Dinner", vietnamese: "Bữa tối" }, { english: "Apple", vietnamese: "Quả táo" }] } };',
      'function getWordKey(w) { return (w.english + "_" + (w.vietnamese || "").substring(0,3)).toLowerCase().replace(/\\s/g,""); }',
      'function safeParseJSON(r, fb) { try { return r ? JSON.parse(r) : fb; } catch { return fb; } }',
      'let listenState = { isPlaying: true, runId: 7, timer: null, waitResolve: null };',
      'function clearListenTimer() { if (listenState.timer) { clearTimeout(listenState.timer); listenState.timer = null; } if (typeof listenState.waitResolve === "function") { const fn = listenState.waitResolve; listenState.waitResolve = null; fn(); } }',
      html.slice(helperStart, helperEnd),
      html.slice(renderStart, renderEnd)
    ].join('\n');

    const ctx = {
      console,
      localStorage: { _m: {}, getItem(k) { return this._m[k] || null; }, setItem(k, v) { this._m[k] = String(v); } },
      document: {
        createTextNode(t) { return { nodeType: 3, textContent: t }; },
        createElement(tag) {
          return {
            tagName: tag,
            className: '',
            dataset: {},
            textContent: '',
            children: [],
            appendChild(c) { this.children.push(c); }
          };
        }
      },
      setTimeout,
      clearTimeout
    };
    ctx.globalThis = ctx;
    vm.runInNewContext(snippet, ctx);

    const longSentence = 'Every morning before going to the office, I quickly prepare a warm breakfast and drink some coffee with my family.';
    const chunks = ctx.splitTtsChunks(longSentence + ' ' + longSentence, 120);
    const chunksValid = chunks.length >= 2 && chunks.every(c => c.length <= 120) && chunks.join(' ').includes('breakfast');

    const aiParsed = ctx.extractAiSentenceBatch(
      '```json\n{"items":[{"word":"Breakfast","sentence":"What did you have for breakfast today?","vi":"Hôm nay bạn ăn gì vào bữa sáng vậy?"}]}\n```',
      [{ english: 'Breakfast', vietnamese: 'Bữa sáng' }]
    );
    const aiParsedValid = aiParsed.get('breakfast')?.target === 'What did you have for breakfast today?' && aiParsed.get('breakfast')?.vi.includes('bữa sáng');

    const pools = ctx.collectPassiveWordPools();
    const poolsValid = pools.learningWords.length === 3
      && pools.learningWords[0].english === 'Lunch'
      && !pools.learningWords.some(w => w.english === 'Apple')
      && pools.topicWords.length === 4;

    const fakeContainer = { innerHTML: '', children: [], appendChild(c) { this.children.push(c); } };
    ctx.renderHighlightedSentence(fakeContainer, 'Have a great morning ahead!', 'a');
    const highlightedWord = fakeContainer.children.find(c => String(c.className || '').includes('listen-focus-highlight'))?.textContent;
    const highlightValid = highlightedWord === 'a' && fakeContainer.children[0].textContent === 'Have' && fakeContainer.children[1].textContent === ' ';

    const promptId = ctx.buildDailySentencePrompt([{ english: 'sarapan', vietnamese: 'ăn sáng' }], 'id', 1);
    const promptValid = promptId.system.includes('Tiếng Indonesia') && promptId.user.includes('sarapan');

    const runValid = ctx.isListenRunActive(7) === true && ctx.isListenRunActive(8) === false;

    const passed = hasPassiveDialog && hasModeControls && hasSourceControls && hasExtraControls && chunksValid && aiParsedValid && poolsValid && highlightValid && promptValid && runValid;
    recordResult(
      '10. Nghe Thụ Động câu thông dụng hàng ngày & nguồn từ đang học',
      passed,
      `ui=${hasPassiveDialog && hasModeControls && hasSourceControls}, chunks=${chunksValid}, aiParse=${aiParsedValid}, pools=${poolsValid}, highlight=${highlightValid}, prompt=${promptValid}`
    );
  } catch (e) {
    recordResult('10. Nghe Thụ Động câu thông dụng hàng ngày & nguồn từ đang học', false, e.message);
  }

  // TEST 11: Lấy ảnh bằng từ tiếng Anh cho từ Tiếng Indo & Bố cục Flashcard 2 cột trên PC
  try {
    const hasTwoColCss = html.includes('.scene.scene--flashcard')
      && html.includes('@container fc-scene (min-width: 600px)')
      && html.includes('grid-template-columns: minmax(0, 1.15fr) minmax(240px, 0.85fr)')
      && html.includes('fc-back-meaning')
      && html.includes('fc-back-example')
      && html.includes('overflow-y: visible');
    const usesWordForImage = html.includes('fetchPexelsImage(w)') && html.includes('getImageSearchInfo');

    const vm = require('vm');
    const fnStart = html.indexOf('function getImageSearchInfo(');
    const fnEnd = html.indexOf('// --- PEXELS CLOUDFLARE WORKER');
    const fnSnippet = [
      'let currentLang = "id";',
      html.slice(fnStart, fnEnd)
    ].join('\n');
    const imgCtx = { console, encodeURIComponent };
    imgCtx.globalThis = imgCtx;
    vm.runInNewContext(fnSnippet, imgCtx);

    const indoSimple = imgCtx.getImageSearchInfo({ english: 'Buta', ipa: '/bu.ta/ - Eng: Blind', vietnamese: 'Mù' });
    const indoCompound = imgCtx.getImageSearchInfo({ english: 'Cerah', ipa: '/tʃə.rah/ - Eng: Clear / Bright (weather)', vietnamese: 'Quang đãng' });
    const indoVerb = imgCtx.getImageSearchInfo({ english: 'Pergi/Berjalan', ipa: '/pər.gi/ - Eng: To Go/To Walk', vietnamese: 'Đi' });
    const bingUrl = imgCtx.getImageUrl({ english: 'Buta', ipa: '/bu.ta/ - Eng: Blind', vietnamese: 'Mù' });

    const imgQueryOk = indoSimple.query === 'Blind' && indoSimple.isEnglish === true
      && indoCompound.query === 'Clear' && indoCompound.isEnglish === true
      && indoVerb.query === 'Go' && indoVerb.isEnglish === true
      && bingUrl.includes('q=Blind+illustration');

    const passed = hasTwoColCss && usesWordForImage && imgQueryOk;
    recordResult(
      '11. Lấy ảnh tiếng Anh cho từ Indo & Flashcard 2 cột cho PC',
      passed,
      `twoColCss=${hasTwoColCss}, usesWordObj=${usesWordForImage}, indoQueryOk=${imgQueryOk}`
    );
  } catch (e) {
    recordResult('11. Lấy ảnh tiếng Anh cho từ Indo & Flashcard 2 cột cho PC', false, e.message);
  }

  // TEST 12: Karaoke chạy từng chữ & Cache câu đặt bởi AI trên Cloudflare
  try {
    const vm = require('vm');

    // 12a. Kiểm tra cú pháp toàn bộ khối <script> inline trong index.html (cả module & classic)
    const inlineScripts = [...html.matchAll(/<script(?![^>]*\bsrc=)([^>]*)>([\s\S]*?)<\/script>/gi)];
    let checkedScriptCount = 0;
    for (let i = 0; i < inlineScripts.length; i++) {
      const attrs = (inlineScripts[i][1] || '').toLowerCase();
      if (attrs.includes('application/ld+json') || attrs.includes('importmap')) continue;
      let bodyCode = inlineScripts[i][2];
      if (attrs.includes('type="module"') || attrs.includes("type='module'")) {
        bodyCode = bodyCode.replace(/^\s*import\s+(?:[\s\S]*?\s+from\s+)?['"][^'"]+['"];?/gm, '');
      }
      new vm.Script(bodyCode, { filename: `tuvung-inline-script-${i}.js` });
      checkedScriptCount++;
    }
    const syntaxOk = checkedScriptCount >= 5;

    // 12b. Kiểm thử driver Karaoke chạy từng chữ (setProgress, onBoundaryChar, finish, stop)
    const makeEl = (tag) => {
      const classes = new Set();
      const el = {
        tagName: tag,
        dataset: {},
        textContent: '',
        children: [],
        appendChild(c) { this.children.push(c); },
        classList: {
          add(...cls) { cls.forEach(c => classes.add(c)); },
          remove(...cls) { cls.forEach(c => classes.delete(c)); },
          toggle(c, force) {
            if (force === undefined) {
              if (classes.has(c)) classes.delete(c); else classes.add(c);
            } else if (force) {
              classes.add(c);
            } else {
              classes.delete(c);
            }
          },
          contains(c) { return classes.has(c); }
        }
      };
      Object.defineProperty(el, 'className', {
        enumerable: true,
        get() { return Array.from(classes).join(' '); },
        set(val) {
          classes.clear();
          String(val || '').split(/\s+/).filter(Boolean).forEach(c => classes.add(c));
        }
      });
      return el;
    };

    const escFnStart = html.indexOf('function escapeRegex(');
    const escFnEnd = html.indexOf('function sanitizePhotoUrl(');
    const kStart = html.indexOf('function findFocusWordRange(');
    const kEnd = html.indexOf('window.setListenMode =');
    const kCtx = {
      console,
      Math,
      Number,
      String,
      Array,
      RegExp,
      document: {
        createTextNode(t) { return { nodeType: 3, textContent: t }; },
        createElement(tag) { return makeEl(tag); }
      }
    };
    kCtx.window = kCtx;
    kCtx.globalThis = kCtx;
    vm.runInNewContext([html.slice(escFnStart, escFnEnd), html.slice(kStart, kEnd)].join('\n'), kCtx);

    const kContainer = makeEl('p');
    const meta = kCtx.renderHighlightedSentence(kContainer, 'Today I grab hot coffee fast!', 'coffee');
    const driver = kCtx.createKaraokeDriver(kContainer);
    const initialActive = meta.tokens.findIndex(t => t.el.classList.contains('k-active'));

    driver.setProgress(0.55);
    const midActive = meta.tokens.findIndex(t => t.el.classList.contains('k-active'));
    const midPastCount = meta.tokens.filter(t => t.el.classList.contains('k-past')).length;

    const lastTok = meta.tokens[meta.tokens.length - 1];
    driver.onBoundaryChar(lastTok.charStart);
    const boundaryAtEnd = lastTok.el.classList.contains('k-active') && meta.tokens[0].el.classList.contains('k-past');

    driver.finish();
    const finishedAllPast = meta.tokens.every(t => t.el.classList.contains('k-past') && !t.el.classList.contains('k-active'));

    const driver2 = kCtx.createKaraokeDriver(kContainer);
    const restartedFirst = meta.tokens[0].el.classList.contains('k-active');
    driver2.stop();
    const stoppedClean = meta.tokens.every(t => !t.el.classList.contains('k-past') && !t.el.classList.contains('k-active'));

    const karaokeOk = meta && meta.tokens.length === 6
      && meta.tokens[4].el.className.includes('listen-focus-highlight')
      && initialActive === 0
      && midActive > 0 && midActive < 5 && midPastCount === midActive
      && boundaryAtEnd && finishedAllPast && restartedFirst && stoppedClean;

    // 12c. Kiểm tra wiring trong tuvung/index.html
    const wiringOk = html.includes("const AI_DAILY_SENTENCE_CACHE_URL = 'https://ai-free.laterani.workers.dev/daily-sentences';")
      && html.includes('fetch(AI_DAILY_SENTENCE_CACHE_URL')
      && html.includes('fromCloudCache')
      && html.includes('ttsPlayer.currentTime / ttsPlayer.duration')
      && html.includes('utterance.onboundary')
      && html.includes('karaokeDriver.onBoundaryChar');

    // 12d. Kiểm thử endpoint POST /daily-sentences của Worker ai-free (SmartCache KV hit khi đảo thứ tự từ)
    let workerCacheOk = false;
    let workerDetails = 'skipped (worker not local)';
    const workerPath = path.resolve(dir, '../../cloudflare/ai-free/index.js');
    if (fs.existsSync(workerPath)) {
      const workerSrc = fs.readFileSync(workerPath, 'utf8')
        .replace(/^\s*export\s+(?=(?:async\s+)?function\b|const\b|let\b|class\b)/gm, '')
        .replace(/\bexport default\s*\{/, 'globalThis.__workerDefault = {');
      const kvMemrise = new Map();
      const kvQuota = new Map();
      const edgeCacheMap = new Map();
      let upstreamAiCalls = 0;

      const waitUntilPromises = [];
      const createWorkerIsolate = () => {
        const ctx = {
          console: { log() {}, warn() {}, error() {} },
          URL,
          Request,
          Response,
          Headers,
          TextEncoder,
          AbortController,
          AbortSignal,
          setTimeout,
          clearTimeout,
          crypto,
          atob,
          btoa,
          caches: {
            default: {
              async match(req) {
                const hit = edgeCacheMap.get(typeof req === 'string' ? req : req.url);
                return hit ? hit.clone() : undefined;
              },
              async put(req, res) {
                edgeCacheMap.set(typeof req === 'string' ? req : req.url, res.clone());
              }
            }
          },
          fetch: async () => {
            upstreamAiCalls++;
            return new Response(JSON.stringify({
              choices: [{
                message: {
                  content: JSON.stringify({
                    items: [
                      { word: 'Breakfast', sentence: 'I eat breakfast at seven every day.', vi: 'Tôi ăn sáng lúc bảy giờ mỗi ngày.' },
                      { word: 'Coffee', sentence: 'She drinks warm coffee in the morning.', vi: 'Cô ấy uống cà phê ấm vào buổi sáng.' }
                    ]
                  })
                }
              }]
            }), { status: 200, headers: { 'Content-Type': 'application/json' } });
          }
        };
        ctx.globalThis = ctx;
        vm.runInNewContext(workerSrc, ctx);
        return ctx;
      };

      const wCtx1 = createWorkerIsolate();
      const mockEnv = {
        GROQ_API_KEY: 'test-groq-key',
        MEMRISE_CACHE: {
          async get(k, opts) {
            const entry = kvMemrise.get(k);
            if (!entry) return null;
            return opts && opts.type === 'json' ? JSON.parse(entry.value) : entry.value;
          },
          async put(k, val, opts) {
            kvMemrise.set(k, { value: String(val), ttl: opts && opts.expirationTtl });
          }
        },
        QUOTA_DB: {
          async get(k, opts) {
            const raw = kvQuota.get(k);
            if (raw == null) return null;
            return opts && opts.type === 'json' ? JSON.parse(raw) : raw;
          },
          async put(k, v) { kvQuota.set(k, String(v)); }
        }
      };
      const execCtx = { waitUntil(p) { waitUntilPromises.push(Promise.resolve(p).catch(() => {})); } };

      const req1 = new Request('https://ai-free.laterani.workers.dev/daily-sentences', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Origin': 'https://laterani.github.io', 'X-Client': 'hihi-tuvung' },
        body: JSON.stringify({ lang: 'en', words: [{ word: 'Breakfast', meaning: 'Bữa sáng' }, { word: 'Coffee', meaning: 'Cà phê' }] })
      });
      const res1 = await wCtx1.__workerDefault.fetch(req1, mockEnv, execCtx);
      const data1 = await res1.json();
      await Promise.all(waitUntilPromises.splice(0));

      // Tạo isolate mới hoàn toàn & xóa Edge cache (chỉ còn KV bền vững), rồi đảo thứ tự từ
      edgeCacheMap.clear();
      const wCtx2 = createWorkerIsolate();
      const req2 = new Request('https://ai-free.laterani.workers.dev/daily-sentences', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Origin': 'https://laterani.github.io', 'X-Client': 'hihi-tuvung' },
        body: JSON.stringify({ lang: 'en', words: [{ word: 'Coffee', meaning: 'Cà phê' }, { word: 'Breakfast', meaning: 'Bữa sáng' }] })
      });
      const res2 = await wCtx2.__workerDefault.fetch(req2, mockEnv, execCtx);
      const data2 = await res2.json();
      await Promise.all(waitUntilPromises.splice(0));

      const kvEntries = Array.from(kvMemrise.values());
      const ttlOk = kvEntries.length >= 2 && kvEntries.every(e => e.ttl === 31536000);
      workerCacheOk = res1.status === 200 && res1.headers.get('X-Cache') === 'MISS'
        && data1.stats.ai_generated === 2 && data1.stats.cache_hits === 0
        && res2.status === 200 && res2.headers.get('X-Cache') === 'ALL-HIT'
        && data2.stats.cache_hits === 2 && data2.stats.ai_generated === 0
        && data2.items.every(i => i.cached === true && i.cache_tier === 'HIT-KV')
        && upstreamAiCalls === 1 && ttlOk;
      workerDetails = `res1=${res1.headers.get('X-Cache')}, res2=${res2.headers.get('X-Cache')}, aiCalls=${upstreamAiCalls}, kvKeys=${kvMemrise.size}`;
    } else {
      workerCacheOk = true;
    }

    const passed = syntaxOk && karaokeOk && wiringOk && workerCacheOk;
    recordResult(
      '12. Karaoke chạy từng chữ & Cache câu đặt bởi AI trên Cloudflare',
      passed,
      `syntax=${syntaxOk}, karaoke=${karaokeOk}, wiring=${wiringOk}, ${workerDetails}`
    );
  } catch (e) {
    recordResult('12. Karaoke chạy từng chữ & Cache câu đặt bởi AI trên Cloudflare', false, e.message);
  }

  const passedCount = results.filter(r => r.passed).length;
  console.log('\n====================================================');
  console.log(`📊 KẾT QUẢ KIỂM THỬ: ${passedCount}/${results.length} bài test vượt qua`);
  console.log('====================================================\n');
}

runTests();
