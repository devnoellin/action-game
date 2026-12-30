# 《武林大亂鬥 MARTIAL RUMBLE》產品規格書

## 1. 專案定位與核心特色
- **遊戲類型**：純前端 2.5D 橫向捲軸多人混戰動作格鬥遊戲，採原創武俠奇幻角色、原創世界觀與現代 32-bit 街機像素美術。
- **執行環境**：純前端於瀏覽器運行，無後端與資料庫依賴；通關進度、生存紀錄、語系與鍵位設定皆保存於 `localStorage`。
- **核心玩法**：
  1. **2.5D 縱深混戰**：支援 X 軸左右與 Z 軸上下走位、跳躍浮空、雙擊衝刺、防禦減傷與多人同場混戰。
  2. **搓招必殺系統**：以「`防禦 + 方向 + 攻擊 / 跳躍`」觸發角色專屬必殺技，搭配 MP 消耗與自然回充節奏。
  3. **場景道具互動**：可破壞木箱取得補給，並可拾取或投擲木棒、鐵劍、巨石、飛刀、鮮奶瓶與秘藥瓶。
  4. **單機雙打與 AI 混戰**：支援 1P 鍵盤、1P / 2P 同機雙打、遊戲手把操作，以及含電腦隊友／對手的團隊混戰。

---

## 2. 遊戲模式

| 模式 | 說明 | 人數配置 |
| :--- | :--- | :--- |
| **闖關模式（Stage）** | 依序攻略 4 大關卡，採 `GO ->` 鎖屏清怪推進制，每關含波次雜兵、菁英敵人與關底首領。 | 1P / 2P 合作（可加入 AI 隊友） |
| **對戰模式（Versus）** | 任選 4 大場景作為戰場，自由編排藍／紅陣營，支援 1v1、2v2、4v4 大亂鬥與 1P vs 2P 對決。 | 1P / 2P + 最多 6 名 AI |
| **無盡生存（Survival）** | 於單一戰場持續迎擊強化波次，每波結束掉落補給道具，並自動保存本地最高波次紀錄。 | 1P / 2P |

---

## 3. 關卡與場景設計

所有關卡皆採 **4 層視差結構（4-Layer Parallax）** 與統一的 2.5D 地面走位區（畫面高度 `56%–88%`），確保角色腳底陰影、擊飛拋物線與前後景深排序（Y-Sorting）清晰易讀。

### Stage 1｜赤獅古城・長街廣場（Lionheart Town — Grand Plaza）
- **視覺基調**：暖金午後斜陽、灰暖石板街道、木造市集攤位、紅金布旗與石燈籠。
- **推進區域**：古城門 → 市集廣場 → 石獅大階（橫向寬度約 `3200px`）。
- **互動與敵人**：開闊 Z 軸走位空間，散落可破壞木箱、木棒與石塊；敵人以街頭流寇與遠程伏兵為主。

### Stage 2｜幽篁竹林・古道吊橋（Misty Bamboo — Ancient Bridge）
- **視覺基調**：低飽和青霧翠竹、穿林光柱、青苔石階、朱紅神祠與山谷吊橋。
- **推進區域**：竹林神祠 → 瀑布吊橋 → 懸崖練武亭（橫向寬度約 `3400px`）。
- **互動與敵人**：中後段切入狹窄吊橋通道，考驗控場與防禦反擊；前景附低干擾竹葉粒子與柔霧層。

### Stage 3｜玄鐵要塞・城牆長廊（Ironwall Fortress — Ramparts）
- **視覺基調**：暮色岩灰石砌城牆、夕陽峽谷、燃燒火盆、戰旗與厚重石柱。
- **推進區域**：外城箭樓 → 火盆城垛 → 雙火鼎中庭（橫向寬度約 `3600px`）。
- **互動與敵人**：敵方組合升級，出現具高血量與衝鋒威脅的玄鐵重甲兵搭配遠程掩護。

### Stage 4｜赤曜祭壇・魔王殿堂（Crimson Eclipse — Overlord Hall）
- **視覺基調**：黑曜石裂紋古殿、符文石柱、漫天微光餘燼與暗紅日蝕滿月。
- **推進區域**：鎖鏈長橋 → 符文迴廊 → 日蝕祭壇（橫向寬度約 `2400px`）。
- **互動與敵人**：祭壇地面設有符文預警區（Telegraphed Hazard），並支援最終首領「赤蝕魔王・淵燼」二階段變身演出。

---

## 4. 角色與道具系統

### 4.1 四位可操控原創主角

| 角色 | 稱號與定位 | 外觀特徵 | 專屬必殺技（搓招指令） |
| :--- | :--- | :--- | :--- |
| **赤霄（Chixiao）** | 緋焰拳俠・近戰猛攻 × 遠程炎浪 | 緋紅武道服、額頭飄帶、燃焰護腕 | `防+前+攻` 赤霄炎浪 / `防+上+攻` 緋龍昇天拳 / `防+前+跳` 焚風烈衝 / `防+上+跳` 紅蓮爆界 |
| **冰羽（Bingyu）** | 寒冰術師・遠程法術 × 冰霜控場 | 霧藍長衣、銀白短髮、冰晶護肩 | `防+前+攻` 追蹤寒冰彈 / `防+上+攻` 冰晶突刺 / `防+前+跳` 霜凍突進 / `防+上+跳` 霜旋召喚劍 |
| **蒼嵐（Canglan）** | 碧嵐劍客・高速近斬 × 中距劍氣 | 墨綠與靛青劍士服、圍巾飄帶、雙刃 | `防+前+攻` 疾風月牙斬 / `防+上+攻` 飛燕連斬 / `防+前+跳` 瞬步穿刺 / `防+上+跳` 翠嵐龍捲 |
| **鐵嶽（Tieyue）** | 迅雷鐵衛・重甲近戰 × 震地雷波 | 岩灰與香檳金重甲護肩、雷電巨拳護手 | `防+前+攻` 雷霆震地波 / `防+上+攻` 撼地雷拳 / `防+前+跳` 奔雷肩撞 / `防+上+跳` 落雷爆裂 |

### 4.2 敵人與首領陣容
1. **街頭流寇（Street Rogue）**：基礎拳腳與木棒近戰圍攻。
2. **幽影弓手（Shadow Archer）**：中遠距離射擊牽制，貼身時會後撤拉開距離。
3. **玄鐵重甲兵（Ironclad Halberdier）**：高生命值菁英衛兵，具備重戟突擊。
4. **赤蝕魔王・淵燼（Eclipse Overlord Yuanjin）**：最終首領，具備赤蝕魔彈、蝕月震爆與二階段狂暴形態。

### 4.3 場景道具
- **近戰與投擲武器**：木棒、鐵劍、冰劍、巨石、飛刀。
- **回復道具**：鮮奶瓶（回復 HP）、秘藥瓶（回復 MP），擊破木箱或完成波次時掉落。

---

## 5. 操作與戰鬥數值機制
- **1P 預設鍵位**：`W / A / S / D` 移動、`J` 近戰/撿取、`U` 遠程/投擲、`K` 跳躍、`L` 防禦/必殺起手；雙擊左／右鍵衝刺。
- **2P 預設鍵位**：方向鍵移動、小鍵盤 `1`（或 `N`）近戰、`4`（或 `B` / `.`）遠程、`2`（或 `M`）跳躍、`3`（或 `,`）防禦；支援於設定視窗自訂鍵位與遊戲手把輸入。
- **戰鬥狀態機（FSM）**：
  `IDLE` → `WALK` → `RUN` → `JUMP` → `ATTACK_1/2/3` → `DASH_ATTACK` → `DEFEND` → `SKILL` → `HURT` → `KNOCKDOWN` → `GETUP` → `KO`
- **打擊感回饋**：
  - **Hitstop（頓幀）**：重擊與必殺命中時停頓 `45–80ms`，強化打擊節奏。
  - **受擊反白與鏡頭微震**：受擊瞬間角色白閃搭配輕微畫面震動。
  - **倒地起身無敵**：起身期間具短暫無敵閃爍，避免被牆角無限壓制。
  - **MP 回充節奏**：隨時間穩定回充，攻防互動亦會補充少量 MP。

---

## 6. 技術架構設計
- **前端框架**：Vue 3 + TypeScript + Pinia + Tailwind CSS。
- **渲染引擎**：PixiJS 8 單一 WebGL Canvas，負責 4 層視差場景、Y-Sorting 精靈圖、動態陰影、粒子 VFX 與浮動傷害數字。
- **引擎分層（`src/engine/`）**：
  - `core/`：輸入緩衝器（Input Buffer，搓招容錯 `220ms`）與 Web Audio API 復古音效／BGM 合成器。
  - `combat/`：2.5D 碰撞判定、擊飛與彈地物理、必殺技施放、道具互動與 AI 決策控制器。
  - `stage/`：固定 60Hz 時間步長世界模擬、關卡波次生成、投射物與地面陷阱、PixiJS 舞台與特效渲染器。
  - `data/` & `assets/`：角色、敵人、關卡設定資料與靜態美術素材清單。
  - `storage/` & `webgl/`：本機戰績與鍵位持久化，以及標題／展示卡 WebGL 著色器工具。

---

## 7. 功能能力清冊（Capability Map）

專案採能力導向的模組分層設計：
- **`src/modules/`**：每個獨立業務能力各自維護專屬狀態（`use*Store.ts`）與流程協調（`use*Action.ts`），元件專注宣告式呈現，模組間不直接互相操作內部 Store。多子能力領域（如 `roster`、`battle`）採兩層目錄組織，共用型別置於領域根目錄。
- **`src/components/<controlType>/`**：僅存放跨模組共用、無業務與引擎耦合的純 UI 控制項（目前為 `dialog/GameModal.vue`），直接匯入目標 `.vue` 檔。
- **`src/core/`**：僅存放基礎設施（`i18n/`、`logger.ts`、`utils/`），不放置業務狀態與測試檔；單元測試統一集中於 `tests/`。

### 7.1 業務能力模組（`src/modules/`）

| 領域（Domain） | 獨立能力（Capability） | 模組路徑 | 專屬 Store / Action（或 Composable） | 核心檔案 |
| :--- | :--- | :--- | :--- | :--- |
| 全站導覽（Navigation） | 頂層畫面切換、對戰設定交接與應用生命週期協調 | `src/modules/navigation/` | `useGameNavigationStore` / `useGameNavigationAction` / `useAppLifecycle` | `useGameNavigationStore.ts`、`useGameNavigationAction.ts`、`useAppLifecycle.ts` |
| 標題大廳 | 主標題、模式選單、四象英雄焦點切換與元素主視覺特效 | `src/modules/title/` | `useTitleStore` / `useTitleAction` | `TitleView.vue`、`title.types.ts`、`useTitleStore.ts`、`useTitleAction.ts`、`TitleElementalFx.vue`、`titleKeyArtShader.ts`、`useTitleElementalFx.ts` |
| 備戰選角（Roster） | 隊伍編排、陣營預設、關卡挑選與開戰啟動 | `src/modules/roster/selection/` | `useRosterStore` / `useRosterAction` | `RosterView.vue`、`StageSelectorPanel.vue`、`TeamSlotsPanel.vue`、`useRosterStore.ts`、`useRosterAction.ts`（共用 `roster.types.ts`、`rosterDisplayHelpers.ts`） |
| 備戰選角（Roster） | 英雄立繪四象氣場展示卡 | `src/modules/roster/showcase/` | `useHeroAuraCanvas` | `HeroShowcaseCard.vue`、`heroAuraShader.ts`、`heroAuraShaderSource.ts`、`useHeroAuraCanvas.ts` |
| 戰鬥舞台（Battle） | 主戰鬥舞台與 60Hz PixiJS 引擎場次協調 | `src/modules/battle/arena/` | `useBattleStore` / `useBattleAction` | `BattleView.vue`、`useBattleSession.ts`、`useBattleStore.ts`、`useBattleAction.ts`（共用 `battle.types.ts`） |
| 戰鬥舞台（Battle） | 戰鬥血魔狀態列、首領血條、連擊徽章與延遲血條 | `src/modules/battle/hud/` | `useBattleHudLag` | `BattleHud.vue`、`battleHudHelpers.ts`、`useBattleHudLag.ts` |
| 戰鬥舞台（Battle） | 行動裝置虛擬方向鍵與動作鍵覆蓋層 | `src/modules/battle/controls/` | `useTouchControls` | `TouchControlsOverlay.vue`、`useTouchControls.ts` |
| 戰鬥舞台（Battle） | 戰鬥暫停選單與勝負戰報結算 | `src/modules/battle/outcome/` | 透傳 `arena` 狀態事件 | `BattlePauseModal.vue`、`BattleResultModal.vue` |
| 戰績殿堂 | 本機通關、擊倒與生存波次紀錄彈窗 | `src/modules/records/` | `useRecordsStore` / `useRecordsAction` | `RecordsModal.vue`、`records.types.ts`、`useRecordsStore.ts`、`useRecordsAction.ts` |
| 鍵位設定 | 1P / 2P 自訂鍵位、靜音與語系設定彈窗 | `src/modules/settings/` | `useSettingsStore` / `useSettingsAction` | `ControlsModal.vue`、`settings.types.ts`、`useSettingsStore.ts`、`useSettingsAction.ts` |

### 7.2 共用 UI 元件（`src/components/`）

| 分類目錄 | 職責說明 | 核心檔案 |
| :--- | :--- | :--- |
| `src/components/dialog/` | 共用無障礙彈窗外殼（零業務與引擎依賴，直接匯入使用） | `GameModal.vue` |
