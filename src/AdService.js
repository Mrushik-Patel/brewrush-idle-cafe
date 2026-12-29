// Modular Advertising & Purchase Service with explicit development mock mode.
// Swap _runMockAd with native AdMob / AppLovin MAX / Poki SDK callbacks for release.

export class AdService {
  constructor(onOpenModal, onCloseModal) {
    this.isMockMode = true;
    this.onOpenModal = onOpenModal;
    this.onCloseModal = onCloseModal;
    this.busy = false;
    this.lastRewardedAt = 0;
    this.lastInterstitialAt = 0;
    this.dailyInterstitialCount = 0;
    this.dailyInterstitialCap = 12;
  }

  canShowInterstitial({ noAds = false, tutorialDone = false, firstLaunchTs = 0 } = {}) {
    if (noAds || !tutorialDone || this.busy) return false;
    const now = Date.now();
    if (now - firstLaunchTs < 10 * 60 * 1000) return false; // 10 min grace period
    if (now - this.lastRewardedAt < 2 * 60 * 1000) return false; // never right after rewarded ad
    if (now - this.lastInterstitialAt < 5 * 60 * 1000) return false; // 5 min cooldown
    if (this.dailyInterstitialCount >= this.dailyInterstitialCap) return false;
    return true;
  }

  showRewarded(label, { onReward, onCancel, onError } = {}) {
    if (this.busy) {
      if (onError) onError('Ad already playing');
      return;
    }
    this.busy = true;
    this.onOpenModal(label, {
      durationSec: 2.5,
      isMock: this.isMockMode,
      onComplete: () => {
        this.busy = false;
        this.lastRewardedAt = Date.now();
        this.onCloseModal();
        if (onReward) onReward();
      },
      onCancel: () => {
        this.busy = false;
        this.onCloseModal();
        if (onCancel) onCancel();
      },
    });
  }

  showInterstitial(policy, onDone) {
    if (!this.canShowInterstitial(policy)) {
      if (onDone) onDone();
      return;
    }
    this.lastInterstitialAt = Date.now();
    this.dailyInterstitialCount++;
    this.showRewarded('Short Break', {
      onReward: onDone,
      onCancel: onDone,
      onError: onDone,
    });
  }
}

export class PurchaseService {
  constructor() {
    this.isMockMode = true;
  }

  purchase(productId, onSuccess) {
    // Clearly marked development mock purchase
    if (onSuccess) onSuccess({ productId, mock: this.isMockMode });
  }
}
