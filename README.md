# Action Game — 武林大亂鬥 MARTIAL RUMBLE

以 **Vue 3 + TypeScript + Pinia + PixiJS 8 WebGL** 打造的 2.5D 橫向多人動作格鬥遊戲，純前端於瀏覽器運行。

---

## 畫面預覽

![遊戲主畫面](./docs/screenshots/desktop-title.jpg)

---

## 核心功能

- **60FPS 2.5D 格鬥引擎**：完整實作 `(x, y, z)` 縱深移動、跳躍浮空、擊飛彈地、頓幀（Hitstop）、鏡頭震動、輸入緩衝與元素粒子特效。
- **4 位原創角色與 16 招必殺技**：赤霄（火焰拳擊）、冰羽（冰系法術）、蒼嵐（疾風劍術）、鐵嶽（雷電重擊），各具獨立連段與 4 招搓招必殺技。
- **3 種遊玩模式 × 4 大關卡**：支援 4 關劇情闖關（含二階段魔王戰）、同機雙打或多人 AI 混戰的對戰模式，以及自動保存最高紀錄的無盡生存模式。
- **場景互動物件與行動觸控**：支援可擊破木箱、投擲武器與回復道具；行動裝置自動啟用多點觸控虛擬搖桿與技能鍵。

### 預設鍵位

| 動作 | 1P（左側） | 2P 同機雙打（右側） |
| :--- | :--- | :--- |
| 八方向移動 | `W / A / S / D` | 方向鍵 `↑ / ↓ / ← / →` |
| 衝刺奔跑 | 連按兩次 `A` 或 `D` | 連按兩次 `←` 或 `→` |
| 攻擊 / 撿取 | `J` | 小鍵盤 `1`（或 `N`） |
| 遠程 / 投擲 | `U` | 小鍵盤 `4`（或 `B` / `.`） |
| 跳躍 | `K` | 小鍵盤 `2`（或 `M`） |
| 防禦 / 必殺起手 | `L` | 小鍵盤 `3`（或 `,`） |
| 必殺技 | `L + 前/上 + J/K` | `3(或,) + 前/上 + 1/2(或 N/M)` |

---

## 專案架構

```text
action-game/
├── src/
│   ├── components/
│   │   └── dialog/                     # 共用彈窗元件（GameModal）
│   ├── core/                           # 基礎設施（i18n / utils / logger）
│   ├── engine/                         # 2.5D 戰鬥物理、AI、輸入緩衝、音效合成與 PixiJS 渲染引擎
│   └── modules/                        # 業務能力模組
│       ├── navigation/                 # 遊戲場景導覽與應用程式生命週期
│       ├── title/                      # 主選單與元素主視覺特效
│       ├── roster/                     # 角色選單、陣營編排與英雄光環展示（selection / showcase）
│       ├── battle/                     # 戰鬥舞台、HUD、觸控操作與暫停結算（arena/hud/controls/outcome）
│       ├── records/                    # 本機戰績與生存排行紀錄
│       └── settings/                   # 鍵位綁定、音量與語系設定
├── tests/                              # 戰鬥引擎與多語系 Vitest 單元測試
└── docs/                               # 遊戲規格書、美術指導、架構決策與概念圖庫
```

---

## 快速啟動

### 環境需求

- Node.js `>= 22`

```bash
npm install
npm run dev       # 啟動本機開發伺服器
npm run preview   # 預覽 dist/ 正式建置成品
```

---

## 測試與驗證

```bash
npm run verify    # 執行 i18n 對齊、靜態檢查、型別檢查、ESLint、Vitest 與正式建置
npm run test      # 執行 Vitest 單元測試
npm run lint      # 執行 ESLint 檢查
npm run typecheck # 執行 TypeScript 型別檢查
```

---

## 相關文件

- [遊戲規格書](./docs/SPEC.md)
- [美術指導規範](./docs/ART_DIRECTION.md)
- [架構決策紀錄](./docs/DECISIONS.md)
- [視覺樣式規範](./docs/contracts/design-tokens.md)
