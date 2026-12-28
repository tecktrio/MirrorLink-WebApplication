const paths = {
  Tokens: 'M4 5h16v14H4zM9 9h2v6m-2 0h4m2-6h2v6h-2z',
  Menu: 'M3 6h18M3 12h18M3 18h18',
  Close: 'm6 6 12 12M18 6 6 18',
  Home: 'M3 10 12 3l9 7v11h-6v-7H9v7H3Z',
  Sites: 'M3 21h18M6 21V3h12v18M9 7h1m4 0h1M9 11h1m4 0h1M9 15h1m4 0h1M11 21v-3h2v3',
  Switch: 'M16 3l4 4-4 4M4 7h16M8 21l-4-4 4-4M20 17H4',
  Contents: 'M5 4h16v14H5zM2 8v13h15M6 16l5-5 3 3 3-3 4 4M10 8h.5',
  QR: 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h3v3h4m-7 4h3m4-7v-1m0 8h-.1',
  Plan: 'M2 5h20v14H2zM2 10h20M6 15h3',
  Screen: 'M3 4h18v13H3zM12 17v3m-4 0h8',
  Refresh: 'M20 11a8 8 0 1 0-2 7M20 4v7h-7',
  Search: 'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0M15 15l6 6',
  Copy: 'M8 7h12v14H8zM5 17H3V3h12v1',
  Edit: 'M3 21l1-5L17 3l4 4L8 20zM14 6l4 4',
  Alert: 'M12 3 2 21h20ZM12 10v4m0 3v.2',
}
export default function ConsoleIcon({ name }) {
  return <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[name]} /></svg>
}
