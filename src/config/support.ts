/**
 * Central configuration for Kora's gentle creator-support ("Buy Me a Coffee")
 * and review/feedback links. Update these values anytime with your own links
 * or VietQR / MoMo details.
 */
export const KORA_SUPPORT_CONFIG = {
  /** Temporarily hidden; flip to true when ready to enable Buy Me a Coffee */
  showBuyMeACoffee: false,
  /** Public link to your Buy Me a Coffee, Ko-fi, or MoMo tipping page */
  buyMeACoffeeUrl: 'https://buymeacoffee.com/koraapp',
  /**
   * Optional direct transfer info (leave accountNumber empty to keep hidden).
   * When accountNumber is filled, a quiet copyable row appears in the Coffee sheet.
   */
  directTransfer: {
    bankName: 'Vietcombank / MoMo',
    accountName: 'Kora Creator',
    accountNumber: '',
    transferNote: 'Ung ho Kora 1 ly ca phe',
  },
} as const;
