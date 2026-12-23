# unilux-log

一六工程日誌的手機入口（GitHub Pages：`https://morrislala.github.io/unilux-log/`）。程式本體在 Apps Script（原始碼：MorrisLaLa/unilux-v6）。

| 檔案 | 用途 |
|---|---|
| `index.html` | 手機主畫面圖示的入口：從圖示打開（或網址帶 `?go`）直接進系統；用瀏覽器打開時顯示「加到主畫面」說明。系統「更多 → 加到手機主畫面」帶 `?add`，一律停在這頁（在主畫面 App 裡打開的會請他複製網址到 Safari／Chrome）。改了跑 `node tools/entry-add.test.js` |
| `app/`（index.html、sw.js、manifest.webmanifest） | **入口網站版（實測，v6.108 起）**：系統畫面存在手機，點開不用等 Google 啟動，叫後台直接送到系統網址（doPost `action:'app'`），資料一樣寫進原本的試算表。由 unilux-v6 的 `node tools/portal.js app` 產生，**不要手改**。v6.110 起手機會自己向後台拿同版畫面，平常改版不用重推；只有入口網站版自己的程式（KIT）改了才要重新產生推上來 |
| `labels.html` | 物料／批次 QR 標籤列印頁（A4 24 格 70×37mm），由系統「📦 物料進出 → 📊 庫存統計 → 🏷️ 列印標籤」打開 |
| `pig.html` | 清管作業列印頁：流程圖、每個角色一張任務卡、準備清單（A4，可列印或存 PDF），由系統「更多 → 清管範本 → 🖨️ 列印」打開；資料放網址 `#`，不送到伺服器 |
| `pig/index.html`、`pig/cmd/index.html` | PIG 追蹤（追豬）系統的手機入口：`pig/` 是一般入口（組員）、`pig/cmd/` 是指揮官入口。打開照步驟加到主畫面，之後點圖示直接進系統（會記住這支手機的登入）。網址 `https://morrislala.github.io/unilux-log/pig/?app=1`、`https://morrislala.github.io/unilux-log/pig/cmd/?app=1`；原本放在 MorrisLaLa/visual-inspection，那個 repo 的 GitHub Pages 已關掉（私人 repo）才搬來這裡。追蹤程式重新部署、網址變了只要改這兩頁的 `APP` |
| `pig/go/index.html`、`pig/cmd/go/index.html` | 主畫面圖示打開的那一頁：直接進系統（組員帶記住的登入；指揮官先換 5 分鐘通行碼）。設定頁（上一層）永遠不會自動跳，按「準備加到主畫面」才把網址換成 `go/` |
| `tools/entry-pages.test.js` | 這四頁的瀏覽器測試（Playwright）：設定頁不管帶 `?app=1`、`?stay=1` 或重新整理都不跳、按鈕按了才換網址、圖示頁會進系統。改這幾頁前後都要跑：`node tools/entry-pages.test.js` |
| `dispatch/`（index.html、manifest.webmanifest） | **一六收發文系統的入口頁**（收發文 v1.18 起）：把收發文（另一個 Apps Script，原始碼 MorrisLaLa/unilux-dispatch）嵌在框裡，登入憑證存在這頁自己的空間。iPhone 直接開 Apps Script 網址時，登入存在 Google 內框裡、關掉就清，從這頁開才記得住。原始檔在 unilux-dispatch 的 `pages/dispatch/`，**改那邊再複製過來**；收發文部署網址換了要改 `APP` |
| `qrcode.js` | QR Code Generator for JavaScript v1.4.4（Kazuhiko Arase，MIT），原檔未修改，`labels.html` 用 |
| `manifest.webmanifest`、`icon-*.png` | 加到主畫面用的名稱與圖示 |

## 物料 QR 標籤

- 物料標籤：`https://morrislala.github.io/unilux-log/?m=物料代號`
- 批次標籤：`https://morrislala.github.io/unilux-log/?m=物料代號&b=批次碼`

手機相機掃描後，`index.html` 把格式正確的 `m`、`b` 轉給系統網址（`APP`），系統直接打開「物料進出」並選好物料（批次）。
QR 裡放的是這個入口頁的網址、不是 Apps Script 網址：以後 Apps Script 網址換了只要改 `index.html` 的 `APP`，已經貼出去的標籤不用重印。

`labels.html` 的標籤資料放在網址 `#` 後面（base64url 的 JSON），不會送到任何伺服器。
列印時縮放選「實際大小／100%」、邊界選「無」；頁面上可設「從第幾格開始」（接著用印過一半的標籤紙）和「位置微調」（記在該台電腦）。
