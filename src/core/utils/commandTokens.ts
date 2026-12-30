/**
 * 將必殺技操作提示字串（例如「防 + 前 + 攻」）切分為可渲染鍵帽的指令標記陣列。
 */
export function splitCommandTokens(hint: string): string[] {
  return hint
    .split('+')
    .map((part) => part.trim())
    .filter((part) => part.length > 0);
}
