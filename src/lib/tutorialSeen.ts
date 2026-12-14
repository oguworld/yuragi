// 初回チュートリアルを見たかどうかは健康データではないので、Dexieではなく
// localStorageの軽量値として持つ(CLAUDE.mdの方針どおり)。
const KEY = 'yuragi:tutorialSeenAt';

export function hasSeenTutorial(): boolean {
  try {
    return localStorage.getItem(KEY) !== null;
  } catch {
    return true; // localStorageが使えない環境ではチュートリアルを強制表示しない
  }
}

export function markTutorialSeen(): void {
  try {
    localStorage.setItem(KEY, String(Date.now()));
  } catch {
    // 保存できなくても致命的ではない
  }
}
