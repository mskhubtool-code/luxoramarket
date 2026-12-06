export const PRODUCTS = [
  {
    id: 'boosts-30',
    category: 'subscriptions',
    name: '30 Server Boosts',
    price: 0,
    format: 'Server boost package',
    detail: '30 Server Boosts package for maximum server perks and level upgrades.'
  },
  {
    id: 'boosts-20',
    category: 'subscriptions',
    name: '20 Server Boosts',
    price: 0,
    format: 'Server boost package',
    detail: '20 Server Boosts package for high-tier server perks and audio quality.'
  },
  {
    id: 'boosts-14',
    category: 'subscriptions',
    name: '14 Server Boosts',
    price: 0,
    format: 'Server boost package',
    detail: '14 Server Boosts package for full Level 3 server perks.'
  },
  {
    id: 'boosts-8',
    category: 'subscriptions',
    name: '8 Server Boosts',
    price: 0,
    format: 'Server boost package',
    detail: '8 Server Boosts package for Level 2 server perks and custom banner support.'
  },
  {
    id: 'boosts-6',
    category: 'subscriptions',
    name: '6 Server Boosts',
    price: 0,
    format: 'Server boost package',
    detail: '6 Server Boosts package to elevate your community server.'
  },
  {
    id: 'boosts-2',
    category: 'subscriptions',
    name: '2 Server Boosts',
    price: 0,
    format: 'Server boost package',
    detail: '2 Server Boosts starter package for Level 1 server perks.'
  }
];

export const PRODUCT_MAP = new Map(PRODUCTS.map(item => [item.id, item]));

export const CRYPTO_METHODS = new Map([
  ['btc', { id: 'btc', name: 'Bitcoin', ticker: 'BTC', payCurrency: 'btc', mode: 'direct' }],
  ['ltc', { id: 'ltc', name: 'Litecoin', ticker: 'LTC', payCurrency: 'ltc', mode: 'direct' }],
  ['eth', { id: 'eth', name: 'Ethereum', ticker: 'ETH', payCurrency: 'eth', mode: 'direct' }],
  ['sol', { id: 'sol', name: 'Solana', ticker: 'SOL', payCurrency: 'sol', mode: 'direct' }],
  ['usdttrc20', { id: 'usdttrc20', name: 'USDT', ticker: 'TRC-20', payCurrency: 'usdttrc20', mode: 'direct' }],
  ['usdterc20', { id: 'usdterc20', name: 'USDT', ticker: 'ERC-20', payCurrency: 'usdterc20', mode: 'direct' }],
  ['usdtsol', { id: 'usdtsol', name: 'USDT', ticker: 'Solana', payCurrency: 'usdtsol', mode: 'direct' }],
  ['usdc', { id: 'usdc', name: 'USDC', ticker: 'ERC-20', payCurrency: 'usdc', mode: 'direct' }],
  ['usdcsol', { id: 'usdcsol', name: 'USDC', ticker: 'Solana', payCurrency: 'usdcsol', mode: 'direct' }],
  ['other', { id: 'other', name: 'Other Crypto', ticker: '200+ coins', payCurrency: null, mode: 'invoice' }]
]);
