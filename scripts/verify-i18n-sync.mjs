#!/usr/bin/env node
/**
 * 驗證雙語 JSON 語系檔（zh-TW.json 與 en-US.json）100% Key 對齊、插值佔位符一致與禁用文案檢查。
 */

import fs from 'node:fs';
import { buildForbiddenRegex } from './load-forbidden-terms.mjs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const zhPath = path.join(rootDir, 'src/core/i18n/zh-TW.json');
const enPath = path.join(rootDir, 'src/core/i18n/en-US.json');

const FORBIDDEN_COPY = buildForbiddenRegex(['simulationCopy', 'uiCopy'], /(模擬|測試幣|水龍頭|沙龍|會話|測試帳號|Demo\s*帳號|Simulated|\bFaucet\b|\bDemo\b|DEV\s*MOCK)/i, 'i');

function loadJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

function flattenEntries(tree, prefix = '', result = new Map()) {
  for (const [key, value] of Object.entries(tree)) {
    const fullKey = prefix ? `${prefix}.${key}` : key;
    if (value !== null && typeof value === 'object' && !Array.isArray(value)) {
      flattenEntries(value, fullKey, result);
    } else {
      result.set(fullKey, value);
    }
  }
  return result;
}

function extractPlaceholders(text) {
  const tokens = new Set();
  for (const match of text.matchAll(/\{(\w+)\}/g)) {
    tokens.add(match[1]);
  }
  return [...tokens].sort();
}

function validateEntries(localeName, entries) {
  const violations = [];
  for (const [key, value] of entries.entries()) {
    if (typeof value !== 'string') {
      violations.push(`[${localeName}] ${key}: 值必須為字串`);
      continue;
    }
    if (value.trim().length === 0) {
      violations.push(`[${localeName}] ${key}: 文案不可為空字串`);
      continue;
    }
    if (value.includes('@')) {
      violations.push(`[${localeName}] ${key}: 偵測到裸 '@' 字元`);
    }
    const copyMatch = value.match(FORBIDDEN_COPY);
    if (copyMatch) {
      violations.push(`[${localeName}] ${key}: 包含禁用字樣 '${copyMatch[0]}'`);
    }
  }
  return violations;
}

const zhEntries = flattenEntries(loadJson(zhPath));
const enEntries = flattenEntries(loadJson(enPath));

const missingInEn = [...zhEntries.keys()].filter((key) => !enEntries.has(key));
const missingInZh = [...enEntries.keys()].filter((key) => !zhEntries.has(key));
const violations = [
  ...validateEntries('zh-TW', zhEntries),
  ...validateEntries('en-US', enEntries),
];

for (const [key, zhValue] of zhEntries.entries()) {
  const enValue = enEntries.get(key);
  if (typeof zhValue !== 'string' || typeof enValue !== 'string') {
    continue;
  }
  const zhTokens = extractPlaceholders(zhValue).join(',');
  const enTokens = extractPlaceholders(enValue).join(',');
  if (zhTokens !== enTokens) {
    violations.push(`[佔位符不一致] ${key}: zh-TW={${zhTokens}} vs en-US={${enTokens}}`);
  }
}

if (missingInEn.length > 0 || missingInZh.length > 0 || violations.length > 0) {
  console.error('\n❌ i18n 雙語對齊與語法驗證失敗！');
  if (missingInEn.length > 0) {
    console.error(`   en-US.json 缺少：${missingInEn.join(', ')}`);
  }
  if (missingInZh.length > 0) {
    console.error(`   zh-TW.json 缺少：${missingInZh.join(', ')}`);
  }
  for (const violation of violations) {
    console.error(`   ${violation}`);
  }
  process.exit(1);
}

console.log(`✅ i18n 驗證通過：zh-TW 與 en-US 共 ${zhEntries.size} 個 key 100% 對齊。`);
