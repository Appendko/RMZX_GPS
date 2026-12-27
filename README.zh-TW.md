# ZX GPS

[English](README.md) | [日本語](README.ja.md) | **繁體中文**

給 **洛克人 ZX（Rockman ZX）** 用的導航，就像開車用的 GPS。它會讀取你在遊戲中的位置，用畫面和語音告訴你怎麼走到任務的區域。

很多人玩這款遊戲時，會在區域之間迷路。ZX GPS 會告訴你接下來該走哪一扇門，箭頭也會隨著你的移動改變方向。

**目前是 alpha 測試版。** 大部分路線還沒有經過完整遊玩的確認，請參考[已知限制](#已知限制)。

## 需要準備

- Windows 上的 Chrome 或 Edge
- 遊戲請自備（這裡不提供遊戲），以下兩種都可以：
  - **DS 版：** 日版 Rockman ZX 或美版 Mega Man ZX，使用 BizHawk **2.11**
  - **Steam 版（僅限日文版）：** Mega Man Zero/ZX Legacy Collection，加上 [Cheat Engine](https://www.cheatengine.org/)（以 7.7 測試）

請到 Releases 頁面下載 zip 並解壓縮，所有檔案都要放在同一個資料夾。

## 使用方法：BizHawk

1. 用 BizHawk 開啟遊戲。
2. 在 BizHawk 開啟 **Tools > Lua Console**，載入 `gps.lua`。
3. 用 Chrome 或 Edge 開啟 `index.html`，按 **點一下開啟語音**。
4. 在遊戲中接下任務，就會開始導航。

DS 下螢幕的右下角也會出現箭頭。圓圈表示你已經在門的位置。需要使用傳送裝置、回報任務，或是已經在任務區域時，不會顯示箭頭。如果只需要箭頭，可以跳過步驟 3；網頁另外提供語音、文字說明和語言選擇。

想要移動、縮放或關閉箭頭，或是讓它在區域內也繼續指路，請修改 `gps.lua` 最上面的設定。下螢幕被隱藏或旋轉時，不會顯示箭頭。

## 使用方法：Steam

1. 用 Cheat Engine 開啟 `GPS.CT`。如果詢問是否執行 Lua 腳本，請選「是」，這個腳本就是 GPS 本體。
2. 勾選 **ZX GPS** 旁邊的方框。旁邊的英文會顯示它正在等待什麼，或是已經在執行。
3. 用 Chrome 或 Edge 開啟 `index.html`，按 **點一下開啟語音**。
4. 想讓箭頭顯示在遊戲上面，請按 **箭頭小視窗**，再拖到你喜歡的位置。
5. 開始洛克人 ZX 的**日文版**，接下任務。

這個 CT 只會讀取遊戲的記憶體，不會更動遊戲或存檔。在 Cheat Engine 選 **Table > Show Cheat Table Lua Script** 就能看到腳本內容。有些線上遊戲不允許使用 Cheat Engine，玩線上遊戲前請先把它關掉。

## 網頁上的選項

這些選項不會影響 DS 畫面上的箭頭。

- **箭頭小視窗：** 開啟一個永遠在最上層的箭頭小視窗，可以拖到任何螢幕並調整大小。請不要關閉原本的網頁，否則箭頭小視窗也會一起關閉。
- **只指引路線：** 帶你到任務的區域，之後保持安靜，直到完成目標，再帶你回去回報。
- **詳細指示：** 進入區域後也會繼續指路，並說明要做什麼。
- **語言：** English、日本語、繁體中文。你也可以[加入其他語言或自己的聲音](docs/add-a-language.md)（說明為英文）。

## 已知限制

- 不支援 DS 歐版和 Steam 英文版。
- **DS 美版剛開始支援，測試還很少。** 目前只實際玩過任務 1。
- 請使用 BizHawk 2.11。其他版本（包括 2.11.1）還沒有測試過 GPS。
- **Steam 版的測試比 BizHawk 版少。** 完成任務、大部分頭目戰和委託都還沒有在 Steam 版測試過。
- 委託 2～6、8～14、18、20 還沒有實際完成來確認。
- 委託 1、16、21～24 只能帶你到物品所在的區域，不知道確切位置。

如果指示有錯，歡迎到 Issues 回報，並寫下當時的任務和區域。可以用中文。

## 感謝

**X GOD（艾克軋德）與 [RMMH 洛克人回憶之館](https://rmmh.blogspot.com/)**

我們用 RMMH 的關卡地圖來確認這個專案的路線和方向。謝謝您多年來為洛克人玩家所做的一切。

這裡沒有收錄 RMMH 的地圖，想看地圖請直接到 [RMMH](https://rmmh.blogspot.com/)。

**[MMHP / The Mega Man Home Page](https://www.mmhp.net/)**

感謝 MMHP 詳細的洛克人 ZX 地圖。地圖清楚畫出各區域如何相連，以及每扇門需要哪一張鑰匙卡，幫助我們確認路線和鑰匙顏色。這裡沒有收錄這張地圖，請到 [MMHP](https://www.mmhp.net/) 觀看。

## 關於

這是非官方的玩家自製專案，與 CAPCOM、RMMH、MMHP 沒有關係。程式碼採用 [zlib License](LICENSE)。

遊戲資料的筆記（英文）：[DS 版](docs/ram-map.md)、[Steam 版](docs/steam-collection.md)
