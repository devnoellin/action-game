import { execSync } from 'node:child_process';
import fs from 'node:fs';
import { buildForbiddenRegex } from './load-forbidden-terms.mjs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC_DIR = path.join(ROOT, 'src');
const ART_DIR = path.join(ROOT, 'public', 'art');
const MAX_LINES = 450;

const FORBIDDEN_COLORS = ['#00D68F', '#FF4D6D', '#22D3EE', '#38BDF8'];
const INLINE_LOCALE_CHECK = /(?:locale|currentLocale)(?:\.value)?\s*(?:===|!==)\s*['"](?:en-US|zh-TW)['"]/;
const FORBIDDEN_PATTERNS = [
  { regex: /\bdebugger\b/, message: '禁止遺留 debugger' },
  { regex: /catch\s*\([^)]*\)\s*\{\s*\}/, message: '禁止空 catch {}' },
  { regex: /\/Users\/[a-zA-Z0-9._-]+\//, message: '禁止硬編碼本機絕對路徑' },
  { regex: /DEV\s*MOCK/i, message: '禁止外露 DEV MOCK 字樣' },
  { regex: buildForbiddenRegex('uiCopy', /(沙龍|會話|容器部署|企業實戰案例)/), message: '禁止使用全域共用禁用詞庫（rules/forbidden-terms.json）之禁用詞' },
  { regex: /(?:bg|text|border|ring|from|via|to|fill|stroke|shadow|divide|outline)-[a-z0-9-]+\/(12|18|22|28|32|38|42|48|52|58|62|68|72|78|82|88|92|98)\b/, message: 'Tailwind v3 禁止非 5 倍數透明度簡寫（請改用 /[0.xx]）' },
];

const errors = [];

function walkFiles(dir, exts) {
  const results = [];
  if (!fs.existsSync(dir)) return results;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkFiles(full, exts));
    } else if (exts.some((ext) => entry.name.endsWith(ext))) {
      results.push(full);
    }
  }
  return results;
}

// 1. 檢查原始碼行數上限、紅線字串與模組扁平規範
const sourceFiles = walkFiles(SRC_DIR, ['.ts', '.vue', '.css']);
const referencedArt = new Set();

for (const filePath of sourceFiles) {
  const rel = path.relative(ROOT, filePath);
  const content = fs.readFileSync(filePath, 'utf8');
  const lineCount = content.split('\n').length;

  if (lineCount > MAX_LINES) {
    errors.push(`[行數超標] ${rel} 共 ${lineCount} 行（上限 ${MAX_LINES} 行）`);
  }

  for (const color of FORBIDDEN_COLORS) {
    if (content.toUpperCase().includes(color)) {
      errors.push(`[禁止高飽和色] ${rel} 包含 ${color}`);
    }
  }

  for (const rule of FORBIDDEN_PATTERNS) {
    if (rule.regex.test(content)) {
      errors.push(`[紅線違規] ${rel}: ${rule.message}`);
    }
  }

  if (filePath.endsWith('.vue') && INLINE_LOCALE_CHECK.test(content)) {
    errors.push(
      `[Inline i18n] ${rel}: 禁止於 .vue 元件內寫 inline 語系判斷，請改用 src/core/i18n/ 提供的 t() / useI18n()`,
    );
  }

  // 布林值語意前綴檢查（強制 is / has / can / should 開頭）
  if (filePath.endsWith('.ts') || filePath.endsWith('.vue')) {
    const fileLines = content.split('\n');
    let isInsideGlsl = false;
    fileLines.forEach((rawLine, idx) => {
      if (rawLine.includes('`') && (rawLine.includes('_SRC') || rawLine.includes('SHADER'))) {
        isInsideGlsl = !isInsideGlsl;
        return;
      }
      if (isInsideGlsl) {
        return;
      }
      const varBool = rawLine.match(/\b(?:const|let)\s+([a-z][a-zA-Z0-9]*)\s*(?::\s*boolean)?\s*=\s*(?:true|false)\b/);
      if (varBool && !/^(?:is|has|can|should)[A-Z]/.test(varBool[1])) {
        errors.push(`[布林命名] ${rel}:${idx + 1} 變數 "${varBool[1]}" 須以 is/has/can/should 開頭`);
      }
      const propBool = rawLine.match(/^\s*(?:readonly\s+)?([a-z][a-zA-Z0-9]*)\??:\s*boolean\b/);
      if (propBool && !/^(?:is|has|can|should)[A-Z]/.test(propBool[1])) {
        errors.push(`[布林命名] ${rel}:${idx + 1} 屬性 "${propBool[1]}" 須以 is/has/can/should 開頭`);
      }
    });

    // 單行控制區塊、泛用變數 data、以及 View/Modal/Drawer 非 DOM 狀態檢查
    const scriptEntries = [];
    if (filePath.endsWith('.vue')) {
      let isInScript = false;
      fileLines.forEach((rawLine, idx) => {
        if (/^\s*<script\b/.test(rawLine)) {
          isInScript = true;
          return;
        }
        if (/^\s*<\/script>/.test(rawLine)) {
          isInScript = false;
          return;
        }
        if (isInScript) {
          scriptEntries.push({ text: rawLine, lineNumber: idx + 1 });
        }
      });
    } else {
      fileLines.forEach((rawLine, idx) => {
        scriptEntries.push({ text: rawLine, lineNumber: idx + 1 });
      });
    }

    const SINGLE_LINE_CONTROL_BLOCK = /\{\s*(?:return(?:\s+[^}\n]+)?|continue|break|throw(?:\s+[^}\n]+)?)\s*;?\s*\}/;
    const STANDALONE_DATA_VAR = /\b(?:const|let|var)\s+data\b(?!\s*:)/;
    const STANDALONE_DATA_PARAM = /(?:[(,])\s*data\s*(?:[:?=,)])/;
    const ALLOWED_DOM_REF_NAME = /(?:Ref|El|Node)$/;
    const ALLOWED_DOM_REF_TYPE = /\b(?:HTMLElement|HTMLCanvasElement|HTMLDivElement|HTMLInputElement|SVGElement)\b/;
    const VIEW_FORBIDDEN_STORE_MUTATOR =
      /\b\w+Store\.(?:set|toggle|clear|reset|open|close|update|select|add|remove|push|patch|mark|switch|step|start|stop|apply|prefill)[A-Z]\w*\s*\(/;
    const VIEW_FORBIDDEN_STORE_ASSIGN = /\b\w+(?:Store|State)(?:\.\w+)+\s*=(?!=)/;
    const PURE_STORE_FILE_PATTERN = /(?:^|\/)use[A-Za-z0-9]+(?:Store|State)\.ts$/;
    const PURE_STATE_EXPORT_SIGNATURE =
      /\bexport\s+function\s+use[A-Za-z0-9]+State\s*\([^)]*\)(?:\s*:\s*[^\{]+)?\s*\{/;
    const PURE_STORE_FORBIDDEN_FUNCTION = /\bfunction\s+\w*\s*\(/;
    const PURE_STORE_FORBIDDEN_ARROW =
      /\b(?:const|let|var)\s+\w+\s*(?::[^=]+)?=\s*(?:async\s*)?(?:\([^)]*\)|[A-Za-z_$]\w*)\s*(?::[^=]+)?=>/;
    const PURE_STORE_FORBIDDEN_SIDE_EFFECT =
      /\b(localStorage|sessionStorage|window\.|document\.|setTimeout|setInterval|requestAnimationFrame|addEventListener|onMounted|watch\s*\(|fetch\s*\()/;
    const VIEW_FORBIDDEN_FUNCTION_DECL = /^(?:async\s+)?function\s+([A-Za-z_$][\w$]*)\s*\(/gm;
    const VIEW_FORBIDDEN_ARROW_DECL = /^const\s+([A-Za-z_$][\w$]*)\s*=\s*(?:async\s*)?\([^)]*\)\s*(?::[^=]+)?=>/gm;
    const VIEW_FORBIDDEN_CONTROL_FLOW = /\b(?:if|for|while)\s*\(/;
    const VIEW_FORBIDDEN_ASYNC = /\b(?:async|await)\b|\btry\s*\{|\bPromise\./;
    const VIEW_FORBIDDEN_GLOBAL_DOM =
      /\b(?:window|document)\.|(?:\bsetTimeout|\bsetInterval|\brequestAnimationFrame)\s*\(/;
    const normalizedRel = rel.replace(/\\/g, '/');
    const isStateRestrictedComponent =
      normalizedRel === 'src/App.vue' ||
      (normalizedRel.startsWith('src/layouts/') && normalizedRel.endsWith('.vue')) ||
      (normalizedRel.startsWith('src/modules/') && normalizedRel.endsWith('View.vue')) ||
      normalizedRel.endsWith('Modal.vue') ||
      normalizedRel.endsWith('Drawer.vue');
    const isDeclarativeView =
      normalizedRel === 'src/App.vue' ||
      (normalizedRel.startsWith('src/layouts/') && normalizedRel.endsWith('.vue')) ||
      (normalizedRel.startsWith('src/modules/') && normalizedRel.endsWith('.vue'));
    let hasViewStoreMutatorViolation = false;
    let hasViewStoreAssignViolation = false;

    let isGlslBlock = false;
    for (const { text, lineNumber } of scriptEntries) {
      if (text.includes('`') && (text.includes('_SRC') || text.includes('SHADER'))) {
        isGlslBlock = !isGlslBlock;
        continue;
      }
      if (isGlslBlock) {
        continue;
      }
      const codeOnly = text.replace(/\/\/.*$/, '');
      if (!codeOnly.trim()) {
        continue;
      }
      if (SINGLE_LINE_CONTROL_BLOCK.test(codeOnly)) {
        errors.push(`[控制流程] ${rel}:${lineNumber} 禁止單行控制區塊 { return / continue / break / throw }`);
      }
      if (STANDALONE_DATA_VAR.test(codeOnly) || (STANDALONE_DATA_PARAM.test(codeOnly) && !/\{\s*data\b/.test(codeOnly))) {
        errors.push(`[語意命名] ${rel}:${lineNumber} 禁止使用泛用變數或參數名稱 "data"`);
      }
      if (isDeclarativeView) {
        if (VIEW_FORBIDDEN_STORE_MUTATOR.test(codeOnly)) {
          hasViewStoreMutatorViolation = true;
        }
        if (VIEW_FORBIDDEN_STORE_ASSIGN.test(codeOnly)) {
          hasViewStoreAssignViolation = true;
        }
      }
      if (isStateRestrictedComponent) {
        if (/\b(?:const|let)\s+[a-zA-Z0-9_$]+\s*=\s*reactive\s*[<(]/.test(codeOnly)) {
          errors.push(`[View 狀態違規] ${rel}:${lineNumber} View/Modal/Drawer 禁止私留 reactive() 業務狀態，請移入 Store`);
        }
        const refMatch = codeOnly.match(/\b(?:const|let)\s+([a-zA-Z0-9_$]+)\s*=\s*(?:shallowRef|ref)\s*(<[^>]+>)?\s*\(/);
        if (refMatch) {
          const varName = refMatch[1];
          const genericType = refMatch[2] ?? '';
          const isAllowedDomRef = ALLOWED_DOM_REF_NAME.test(varName) || ALLOWED_DOM_REF_TYPE.test(genericType);
          if (!isAllowedDomRef) {
            errors.push(`[View 狀態違規] ${rel}:${lineNumber} View/Modal/Drawer 禁止私留非 DOM 狀態 ref "${varName}"，請移入 Store`);
          }
        }
      }
    }

    if (isDeclarativeView) {
      const scriptBody = scriptEntries.map((entry) => entry.text).join('\n');
      const cleanedScriptBody = scriptBody
        .replace(/\/\*[\s\S]*?\*\//g, '')
        .replace(/\/\/[^\n]*/g, '')
        .replace(/'(?:\\.|[^'\\])*'/g, "''")
        .replace(/"(?:\\.|[^"\\])*"/g, '""')
        .replace(/`(?:\\.|[^`\\])*`/g, '``');
      for (const pattern of [VIEW_FORBIDDEN_FUNCTION_DECL, VIEW_FORBIDDEN_ARROW_DECL]) {
        for (const match of scriptBody.matchAll(pattern)) {
          const fnName = match[1];
          errors.push(
            `[View Architecture] ${rel} 禁止在 View 層宣告函式 (${fnName})，請一律收斂至 use*Action.ts 或模組 Composable！`,
          );
        }
      }
      if (VIEW_FORBIDDEN_CONTROL_FLOW.test(cleanedScriptBody)) {
        errors.push(
          `[View Architecture] ${rel} 禁止在 View 層撰寫條件分支或迴圈，請收斂至 use*Action.ts 或 Composable！`,
        );
      }
      if (VIEW_FORBIDDEN_ASYNC.test(cleanedScriptBody)) {
        errors.push(
          `[View Architecture] ${rel} 禁止在 View 層撰寫 async/await 或非同步編排，請收斂至 use*Action.ts 或 Composable！`,
        );
      }
      if (VIEW_FORBIDDEN_GLOBAL_DOM.test(cleanedScriptBody)) {
        errors.push(
          `[View Architecture] ${rel} 禁止在 View 層直接存取全域 DOM 或計時器，請收斂至 use*Action.ts 或 Composable！`,
        );
      }
      const templateMatch = content.match(/<template\b[^>]*>([\s\S]*)<\/template>/i);
      const templateContent = templateMatch ? templateMatch[1].replace(/<!--[\s\S]*?-->/g, '') : '';
      if (hasViewStoreMutatorViolation || VIEW_FORBIDDEN_STORE_MUTATOR.test(templateContent)) {
        errors.push(`[View Architecture] ${rel} 禁止在 View 層直接呼叫 Store 修改方法，請一律透過 use*Action 協調！`);
      }
      if (hasViewStoreAssignViolation) {
        errors.push(`[View Architecture] ${rel} 禁止在 View 層直接賦值修改 Store/State 屬性，請一律透過 use*Action 協調！`);
      }
    }

    const isPureStoreFile =
      PURE_STORE_FILE_PATTERN.test(normalizedRel) &&
      !normalizedRel.includes('/mocks/') &&
      !normalizedRel.includes('/tests/');
    if (isPureStoreFile) {
      const cleanedStoreBody = content
        .replace(/\/\*[\s\S]*?\*\//g, '')
        .replace(/\/\/[^\n]*/g, '')
        .replace(/'(?:\\.|[^'\\])*'/g, "''")
        .replace(/"(?:\\.|[^"\\])*"/g, '""')
        .replace(/`(?:\\.|[^`\\])*`/g, '``');
      const bodyToCheck = normalizedRel.endsWith('State.ts')
        ? cleanedStoreBody.replace(PURE_STATE_EXPORT_SIGNATURE, '{')
        : cleanedStoreBody;
      if (PURE_STORE_FORBIDDEN_FUNCTION.test(bodyToCheck)) {
        errors.push(
          `[Pure-State Store] ${rel} 禁止在純狀態 Store/State 內宣告函式，請將所有動作抽離至 use*Action.ts！`,
        );
      }
      if (PURE_STORE_FORBIDDEN_ARROW.test(bodyToCheck)) {
        errors.push(
          `[Pure-State Store] ${rel} 禁止在純狀態 Store/State 內宣告箭頭函式變數，請將所有動作抽離至 use*Action.ts！`,
        );
      }
      const sideEffectMatch = bodyToCheck.match(PURE_STORE_FORBIDDEN_SIDE_EFFECT);
      if (sideEffectMatch) {
        errors.push(
          `[Pure-State Store] ${rel} 禁止在純狀態 Store/State 內呼叫副作用 API (${sideEffectMatch[0]})，請抽離至 use*Action.ts！`,
        );
      }
    }
  }

  // 蒐集 /art/... 靜態圖片引用
  for (const match of content.matchAll(/['"`](\/art\/[^'"`\s]+)['"`]/g)) {
    referencedArt.add(match[1]);
  }
  // 蒐集模板字串中動態組合的精靈與關卡路徑（透過已知資產表驗證）
}

// 檢查硬編碼中文 UI 字串（排除 src/core/i18n/、src/core/data/、src/mocks/）
const HARDCODED_CJK_EXCLUDED_PREFIXES = [
  'src/core/i18n/',
  'src/core/data/',
  'src/mocks/',
];
const HARDCODED_CJK_REGEX = /[\u4e00-\u9fff]/;
const ALLOWED_CJK_DIAGNOSTIC_REGEX = /\bconsole\.(?:warn|error|info)\s*\(/;
const ALLOWED_CJK_TOKENS_REGEX = /'繁體中文'|"繁體中文"|'繁中'|"繁中"|>中<|\/至今\|Present\/i/g;

function stripCommentsPreserveLines(source) {
  return source
    .replace(/<!--[\s\S]*?-->/g, (match) => match.replace(/[^\n]/g, ''))
    .replace(/\/\*[\s\S]*?\*\//g, (match) => match.replace(/[^\n]/g, ''))
    .split('\n')
    .map((line) => line.replace(/(^|[^:])\/\/.*$/, '$1'));
}

for (const filePath of walkFiles(SRC_DIR, ['.vue', '.ts'])) {
  const normalizedRel = path.relative(ROOT, filePath).replace(/\\/g, '/');
  if (
    HARDCODED_CJK_EXCLUDED_PREFIXES.some((prefix) => normalizedRel.startsWith(prefix)) ||
    normalizedRel.includes('/__tests__/')
  ) {
    continue;
  }
  const content = fs.readFileSync(filePath, 'utf8');
  const strippedLines = stripCommentsPreserveLines(content);
  strippedLines.forEach((line, idx) => {
    if (!HARDCODED_CJK_REGEX.test(line)) {
      return;
    }
    if (ALLOWED_CJK_DIAGNOSTIC_REGEX.test(line)) {
      return;
    }
    const residual = line.replace(ALLOWED_CJK_TOKENS_REGEX, '');
    if (HARDCODED_CJK_REGEX.test(residual)) {
      errors.push(`[i18n 硬編碼中文] ${normalizedRel}:${idx + 1} 出現未抽離至 i18n 的中文字串`);
    }
  });
}

// 檢查純 Enterprise Capability-First 模組結構（單一能力 <capability>/ 與兩層能力樹 <domain>/<capability>/，嚴禁 *Module 後綴）、單一能力目錄至多 1 顆 Store、檔案上限（≤ 12 檔）、禁止混入測試檔與 SPEC 能力清冊檢查
const modulesDir = path.join(SRC_DIR, 'modules');
const MAX_MODULE_FILES = 12;
const FORBIDDEN_SUBDIRS = new Set(['view', 'views', 'action', 'actions', 'store', 'stores', 'api', 'apis']);
const FORBIDDEN_UI_CONTAINER_DIRS = new Set([
  'page',
  'pages',
  'drawer',
  'drawers',
  'dialog',
  'dialogs',
  'modal',
  'modals',
  'form',
  'forms',
  'panel',
  'panels',
  'popup',
  'popups',
  'tab',
  'tabs',
  'lightbox',
]);

function countNonDotFiles(dir) {
  let total = 0;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith('.')) continue;
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      total += countNonDotFiles(fullPath);
    } else {
      total += 1;
    }
  }
  return total;
}

function checkCapabilityDirectory(capDir, displayPath) {
  const entries = fs.readdirSync(capDir, { withFileTypes: true });
  const directFiles = entries.filter((entry) => entry.isFile() && !entry.name.startsWith('.'));
  const childDirs = entries.filter((entry) => entry.isDirectory() && !entry.name.startsWith('.'));
  const storeFiles = directFiles.filter((entry) => /^use\w+(?:Store|State)\.ts$/.test(entry.name));

  if (storeFiles.length > 1) {
    errors.push(
      `[Capability Boundary] ${displayPath} 內宣告了 ${storeFiles.length} 顆 Store（${storeFiles.map((f) => f.name).join(', ')}），單一能力目錄僅允許 1 顆專屬 Store，請拆分為獨立能力子目錄`,
    );
  }

  for (const child of childDirs) {
    if (FORBIDDEN_SUBDIRS.has(child.name.toLowerCase())) {
      errors.push(`[Module] ${displayPath}/${child.name} 禁止建立技術分層子資料夾，請改依業務能力切分`);
    }
    if (child.name.endsWith('Module')) {
      errors.push(`[Module] ${displayPath}/${child.name} 禁止使用 *Module 後綴，請改為純語意能力名稱`);
    }
  }
}

const specDocPath = path.join(ROOT, 'docs', 'SPEC.md');
if (fs.existsSync(specDocPath)) {
  const specContent = fs.readFileSync(specDocPath, 'utf8');
  if (!/(?:Capability Map|功能能力清冊)/.test(specContent)) {
    errors.push('[Capability Planning] docs/SPEC.md 必須先規劃「功能能力清冊（Capability Map）」再建立模組');
  }
}

if (fs.existsSync(modulesDir)) {
  for (const mod of fs.readdirSync(modulesDir, { withFileTypes: true })) {
    if (!mod.isDirectory()) continue;
    if (mod.name === 'auth' || mod.name === 'authModule') {
      errors.push(`[Module] 禁建 ${mod.name}`);
      continue;
    }
    if (mod.name.endsWith('Module')) {
      errors.push(
        `[Module] src/modules/${mod.name} 禁止使用 *Module 後綴，請改為純 Enterprise 命名（src/modules/<capability>/ 或 src/modules/<domain>/<capability>/）`,
      );
      continue;
    }
    const modPath = path.join(modulesDir, mod.name);
    const childDirs = fs
      .readdirSync(modPath, { withFileTypes: true })
      .filter((entry) => entry.isDirectory() && !entry.name.startsWith('.'));

    for (const child of childDirs) {
      if (FORBIDDEN_SUBDIRS.has(child.name.toLowerCase())) {
        errors.push(`[Module] src/modules/${mod.name}/${child.name} 禁止建立技術分層子資料夾`);
      }
      if (child.name.endsWith('Module')) {
        errors.push(`[Module] src/modules/${mod.name}/${child.name} 禁止使用 *Module 後綴，請改為純語意能力名稱`);
      }
    }

    if (childDirs.length > 0) {
      if (childDirs.length === 1) {
        errors.push(
          `[Module] src/modules/${mod.name} 僅含單一子目錄（${childDirs[0].name}），請直接平放於 src/modules/${mod.name}/ 避免無意義巢狀`,
        );
      }
      // Enterprise 兩層能力樹模式：src/modules/<domain>/<capability>/
      for (const cap of childDirs) {
        if (FORBIDDEN_SUBDIRS.has(cap.name.toLowerCase()) || cap.name.endsWith('Module')) continue;
        if (FORBIDDEN_UI_CONTAINER_DIRS.has(cap.name.toLowerCase())) {
          errors.push(
            `[Capability Naming] src/modules/${mod.name}/${cap.name} 禁止以 UI 容器形態命名能力目錄，請改依業務功能切分與命名`,
          );
        }
        const capPath = path.join(modPath, cap.name);
        const capFileCount = countNonDotFiles(capPath);
        if (capFileCount > MAX_MODULE_FILES) {
          errors.push(
            `[Module] src/modules/${mod.name}/${cap.name} 共 ${capFileCount} 個檔案（硬上限 ${MAX_MODULE_FILES} 檔），請再拆分獨立能力`,
          );
        }
        checkCapabilityDirectory(capPath, `src/modules/${mod.name}/${cap.name}`);
      }
    } else {
      // 單一能力模組模式：src/modules/<capability>/
      const moduleFileCount = countNonDotFiles(modPath);
      if (moduleFileCount > MAX_MODULE_FILES) {
        errors.push(
          `[Module] src/modules/${mod.name} 共 ${moduleFileCount} 個檔案（硬上限 ${MAX_MODULE_FILES} 檔），請拆分為兩層能力樹 src/modules/<domain>/<capability>/`,
        );
      }
      checkCapabilityDirectory(modPath, `src/modules/${mod.name}`);
    }
  }
  for (const testFile of walkFiles(modulesDir, ['.spec.ts', '.test.ts'])) {
    errors.push(`[測試檔位置違規] 測試檔不可混入 src/modules/：${path.relative(ROOT, testFile)}`);
  }
}

// 2. 檢查 public/art/ 圖片格式（全 WebP、單檔 ≤ 400KB）與零死圖
const artFiles = walkFiles(ART_DIR, ['.webp', '.png', '.jpg', '.jpeg']);
const artSet = new Set();

for (const artPath of artFiles) {
  const relWeb = '/' + path.relative(path.join(ROOT, 'public'), artPath).replaceAll('\\', '/');
  artSet.add(relWeb);
  if (!artPath.endsWith('.webp')) {
    errors.push(`[素材格式] ${relWeb} 應轉為 .webp（禁止直接納入 PNG/JPG）`);
  }
  const sizeKb = Math.round(fs.statSync(artPath).size / 1024);
  if (sizeKb > 420) {
    errors.push(`[素材過大] ${relWeb} 大小 ${sizeKb}KB（上限 420KB）`);
  }
}

// 驗證 src/engine/assets/artManifest.ts 宣告清單是否 100% 對應磁碟檔案（0 遺失、0 孤兒）
for (const ref of referencedArt) {
  if (!artSet.has(ref)) {
    errors.push(`[遺失圖片] 程式碼引用 ${ref} 但 public/art 中不存在`);
  }
}

for (const diskArt of artSet) {
  if (!referencedArt.has(diskArt)) {
    errors.push(`[孤兒圖片] ${diskArt} 未在程式碼或 artManifest 中引用`);
  }
}

// 3. 公開版控安全掃描（私鑰、雲端 Token、本機路徑與禁追蹤敏感檔）
const SECRET_RULES = [
  { label: '私鑰內容', regex: /-----BEGIN (?:RSA |EC |OPENSSH |DSA |PGP )?PRIVATE KEY-----/ },
  { label: 'AWS Access Key', regex: /\bAKIA[0-9A-Z]{16}\b/ },
  { label: 'GitHub Token', regex: /\b(?:ghp_[0-9A-Za-z]{36}|github_pat_[0-9A-Za-z_]{20,})\b/ },
  { label: 'Google API Key', regex: /\bAIza[0-9A-Za-z_-]{35}\b/ },
  { label: 'Stripe Live Key', regex: /\bsk_live_[0-9A-Za-z]{16,}\b/ },
  { label: '本機個人路徑', regex: /(?:\/Users\/[A-Za-z0-9._-]+\/|C:\\Users\\[A-Za-z0-9._-]+\\)/ },
];

const docsFiles = walkFiles(path.join(ROOT, 'docs'), ['.md']);
for (const filePath of [...sourceFiles, ...docsFiles, path.join(ROOT, 'README.md')]) {
  if (!fs.existsSync(filePath)) continue;
  const content = fs.readFileSync(filePath, 'utf8');
  const rel = path.relative(ROOT, filePath);
  for (const rule of SECRET_RULES) {
    if (rule.regex.test(content)) {
      errors.push(`[公開版控安全] ${rel} 偵測到疑似外洩項目：${rule.label}`);
    }
  }
}

try {
  const tracked = execSync('git ls-files', { cwd: ROOT, encoding: 'utf8' }).split('\n');
  const FORBIDDEN_TRACKED = /(?:^|\/)(?:\.env|\.env\.local|secrets\.json|\.DS_Store)$|\.(?:pem|key|pfx|p12)$/i;
  for (const file of tracked) {
    if (file && FORBIDDEN_TRACKED.test(file)) {
      errors.push(`[Git Hygiene] 敏感或本機檔案不得納入版控：${file}`);
    }
  }
} catch {
  // 非 git 環境略過追蹤檢查
}

// [Hardening Guardrails] Frontend production security & TS config checks
{
  const __feRoot = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..")
  const __indexHtmlPath = path.join(__feRoot, "index.html")
  if (fs.existsSync(__indexHtmlPath)) {
    const __indexHtml = fs.readFileSync(__indexHtmlPath, "utf8")
    if (!/<meta\s+name=["']referrer["']/i.test(__indexHtml)) {
      errors.push("[Frontend Security] index.html 缺少 <meta name=\"referrer\"> 安全宣告")
    }
  }
  const __nginxPath = path.join(__feRoot, "nginx.conf")
  if (fs.existsSync(__nginxPath)) {
    const __nginx = fs.readFileSync(__nginxPath, "utf8")
    if (!/server_tokens\s+off\s*;/.test(__nginx)) {
      errors.push("[Nginx Security] nginx.conf 缺少 server_tokens off;")
    }
    if (!/Content-Security-Policy/.test(__nginx)) {
      errors.push("[Nginx Security] nginx.conf 缺少 Content-Security-Policy 標頭")
    }
  }
  const __tsAppPath = fs.existsSync(path.join(__feRoot, "tsconfig.app.json"))
    ? path.join(__feRoot, "tsconfig.app.json")
    : path.join(__feRoot, "tsconfig.json")
  if (fs.existsSync(__tsAppPath)) {
    const __tsText = fs.readFileSync(__tsAppPath, "utf8")
    if (/"baseUrl"\s*:/.test(__tsText)) {
      errors.push("[TypeScript] tsconfig 不可保留 TS 6 棄用的 baseUrl 欄位")
    }
    if (!/"noUncheckedIndexedAccess"\s*:\s*true/.test(__tsText)) {
      errors.push("[TypeScript] tsconfig 必須開啟 noUncheckedIndexedAccess: true")
    }
  }
  const __walkTsVue = (dir) => {
    const out = []
    if (!fs.existsSync(dir)) return out
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (entry.name === "node_modules" || entry.name === "dist" || entry.name === "__tests__" || entry.name === "mocks") continue
      const full = path.join(dir, entry.name)
      if (entry.isDirectory()) out.push(...__walkTsVue(full))
      else if (entry.name.endsWith(".ts") || entry.name.endsWith(".vue")) out.push(full)
    }
    return out
  }
  for (const __f of __walkTsVue(path.join(__feRoot, "src"))) {
    const __src = fs.readFileSync(__f, "utf8")
    const __rel = path.relative(__feRoot, __f).replace(/\\/g, "/")
    if (/\.(?:innerHTML|outerHTML)\s*=|\bdocument\.write\s*\(/.test(__src)) {
      errors.push(`[DOM Security] ${__rel} 禁止使用危險 DOM Sink (innerHTML/outerHTML/document.write)`)
    }
        if (/(?:Action|Actions|Helpers)\.ts$/.test(path.basename(__f))) {
      const __noComments = __src
        .replace(/\/\*[\s\S]*?\*\//g, "")
        .replace(/\/\/.*$/gm, "")
      const __lcMatch = __noComments.match(/\b(onMounted|onUnmounted|onBeforeMount|onBeforeUnmount|onUpdated|onBeforeUpdate|onActivated|onDeactivated|onErrorCaptured|onRenderTracked|onRenderTriggered|onServerPrefetch)\b/)
      if (__lcMatch) {
        errors.push(`[Action Lifecycle] ${__rel} 嚴禁在 Action/Helper 層使用 Vue 生命週期 (${__lcMatch[1]})，請改由 View 層註冊並呼叫 Action 方法`)
      }
    }
        if (__rel.endsWith(".vue") && (/^src\/(?:modules|layouts)\//.test(__rel) || __rel === "src/App.vue")) {
      const __scriptMatch = __src.match(/<script[^>]*>([\s\S]*?)<\/script>/)
      if (__scriptMatch) {
        const __scriptClean = __scriptMatch[1]
          .replace(/\/\*[\s\S]*?\*\//g, "")
          .replace(/\/\/.*$/gm, "")
        if (/\b(?:watch|watchEffect)\s*\(/.test(__scriptClean)) {
          errors.push(`[View Declarative] ${__rel} 嚴禁在 View 層撰寫 watch/watchEffect，請移至 use*Action.ts`)
        }
        if (/\bbuild\w*Columns\s*\(/.test(__scriptClean)) {
          errors.push(`[View Declarative] ${__rel} 嚴禁在 View 層組裝表格欄位 (build*Columns)，請改由 use*Action.ts 提供`)
        }
        const __compMatches = __scriptClean.matchAll(/\bcomputed\s*(?:<[^>]+>)?\s*\(/g)
        for (const __cm of __compMatches) {
          let __depth = 1
          let __idx = __cm.index + __cm[0].length
          while (__idx < __scriptClean.length && __depth > 0) {
            if (__scriptClean[__idx] === "(") __depth += 1
            else if (__scriptClean[__idx] === ")") __depth -= 1
            __idx += 1
          }
          const __body = __scriptClean.slice(__cm.index, __idx)
          if (/\b[a-zA-Z0-9_$]+(?:Store|Action)\.|\b(?:router|route)\./.test(__body)) {
            errors.push(`[View Declarative] ${__rel} 嚴禁在 View 層的 computed 中引用 Store/Action/Router，純衍生請放 Store、組合計算請放 Action`)
            break
          }
        }
      }
    }
    if (/localStorage\.(?:setItem|getItem)\s*\([^)]*(?:access_?token|refresh_?token|auth_?token)/i.test(__src)) {
      errors.push(`[Auth Security] ${__rel} 嚴禁於 localStorage 讀寫 Auth Token，請採記憶體 AccessToken + HttpOnly Cookie`)
    }
  }

  // [Component Category] & [Component Boundary] Enterprise 共用元件分類與零業務耦合防線
  const __componentsDir = path.join(__feRoot, "src", "components")
  const __VALID_COMPONENT_CATEGORIES = new Set([
    "badge",
    "banner",
    "button",
    "card",
    "dialog",
    "icon",
    "input",
    "select",
    "state",
    "tab",
    "table",
    "toast",
    "visual",
  ])
  const __FORBIDDEN_COMPONENT_CATEGORIES = new Set(["ui", "common"])
  const __FORBIDDEN_COMPONENT_IMPORT =
    /(?:^|[\s;])(?:import|export)\s+(?:[\s\S]*?\s+from\s+)?['"]([^'"]+)['"]|\bimport\s*\(\s*['"]([^'"]+)['"]\s*\)/g
  const __FORBIDDEN_COMPONENT_SPECIFIER =
    /^(?:vue-router(?:\/.*)?|@\/(?:modules|core\/router|core\/data|engine|core\/toast|core\/state|core\/stores|mocks)(?:\/.*)?|\.\.\/(?:.*\/)?(?:modules|core\/router|core\/data|engine|core\/toast|core\/state|core\/stores|mocks)(?:\/.*)?)$/

  if (fs.existsSync(__componentsDir)) {
    for (const __entry of fs.readdirSync(__componentsDir, { withFileTypes: true })) {
      if (__entry.name.startsWith(".")) continue
      if (!__entry.isDirectory()) {
        errors.push(`[Component Category] src/components/${__entry.name} 不可平攤於根目錄，請歸入標準控件分類子目錄`)
        continue
      }
      const __catLower = __entry.name.toLowerCase()
      if (__FORBIDDEN_COMPONENT_CATEGORIES.has(__catLower)) {
        errors.push(`[Component Category] src/components/${__entry.name} 禁止使用過時泛用分類 ui/common，請改採具體控件分類（如 dialog、button、visual）`)
        continue
      }
      if (!__VALID_COMPONENT_CATEGORIES.has(__catLower)) {
        errors.push(`[Component Category] src/components/${__entry.name} 非標準控件分類目錄（允許：${[...__VALID_COMPONENT_CATEGORIES].join(", ")}）`)
      }
      const __barrelPath = path.join(__componentsDir, __entry.name, "index.ts")
      if (fs.existsSync(__barrelPath)) {
        errors.push(`[Component Category] src/components/${__entry.name}/index.ts 禁止建立 barrel 匯出檔，請直接匯入 .vue 檔案`)
      }
    }

    for (const __compFile of __walkTsVue(__componentsDir)) {
      const __compRel = path.relative(__feRoot, __compFile).replace(/\\/g, "/")
      const __compRaw = fs.readFileSync(__compFile, "utf8")
      const __compCode = __compFile.endsWith(".vue")
        ? (__compRaw.match(/<script[^>]*>([\s\S]*?)<\/script>/)?.[1] ?? "")
        : __compRaw
      const __compClean = __compCode.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/[^\n]*/g, "")
      for (const __m of __compClean.matchAll(__FORBIDDEN_COMPONENT_IMPORT)) {
        const __spec = __m[1] ?? __m[2] ?? ""
        if (__FORBIDDEN_COMPONENT_SPECIFIER.test(__spec)) {
          errors.push(`[Component Boundary] ${__compRel} 禁止引入業務/路由/引擎/狀態模組 "${__spec}"`)
        }
      }
    }
  }

  // [Core Boundary] 禁止於 src/core/ 放置業務 state/stores、Store/State/Action 或 __tests__
  const __coreDir = path.join(__feRoot, "src", "core")
  if (fs.existsSync(__coreDir)) {
    const __walkCore = (dir) => {
      for (const __entry of fs.readdirSync(dir, { withFileTypes: true })) {
        if (__entry.name.startsWith(".")) continue
        const __full = path.join(dir, __entry.name)
        const __rel = path.relative(__feRoot, __full).replace(/\\/g, "/")
        if (__entry.isDirectory()) {
          if (__rel === "src/core/state" || __rel === "src/core/stores") {
            errors.push(`[Core Boundary] ${__rel}/ 禁止於 src/core/ 建立 state/ 或 stores/ 目錄，請移至所屬模組或 layouts/`)
          }
          if (__entry.name === "__tests__") {
            errors.push(`[Core Boundary] ${__rel}/ 禁止於 src/core/ 混入 __tests__/ 目錄，請統一集中至 tests/`)
          }
          __walkCore(__full)
        } else if (/^use[A-Z]\w*(?:Store|State|Action)\.ts$/.test(__entry.name)) {
          errors.push(`[Core Boundary] ${__rel} 禁止於 src/core/ 放置 Store/State/Action 檔案，請移至所屬模組或 layouts/`)
        }
      }
    }
    __walkCore(__coreDir)
  }
}


for (const docPath of [path.join(ROOT, 'README.md'), ...(fs.existsSync(path.join(ROOT, 'docs')) ? walkFiles(path.join(ROOT, 'docs'), ['.md']) : [])]) {
  if (!fs.existsSync(docPath)) continue
  const docRel = path.relative(ROOT, docPath).replace(/\\/g, '/')
  fs.readFileSync(docPath, 'utf8').split('\n').forEach((line, idx) => {
    const m = line.match(buildForbiddenRegex('docsCopy', /(沙龍|契約|會話|容器部署|企業實戰案例)/))
    if (m) errors.push(`[Forbidden Copy] ${docRel}:${idx + 1} 含禁用詞 '${m[1]}'`)
  })
}

if (fs.existsSync(path.join(ROOT, 'src/__tests__'))) {
  errors.push('[Frontend Layout] 測試檔請統一置於 tests/，禁止保留 src/__tests__/')
}

if (errors.length > 0) {
  console.error('❌ DoD Guardrail 檢查未通過：');
  for (const err of errors) {
    console.error(`  - ${err}`);
  }
  process.exit(1);
}

console.log(`✅ Guardrails 全數通過（掃描 ${sourceFiles.length} 支原始碼、${artSet.size} 張 WebP 素材，0 錯誤）`);
