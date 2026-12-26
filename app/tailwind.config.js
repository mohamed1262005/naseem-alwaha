/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  corePlugins: { preflight: false },
  theme: {
    extend: {
      colors: {
        primary: { 50:'#F4F7F9',100:'#E4EBF0',200:'#C8D5DF',300:'#9FB3C4',400:'#6E879C',500:'#476177',600:'#2E4557',700:'#1D3143',800:'#162635',900:'#101C28',950:'#0A1218' },
        accent: { 50:'#FBF7EF',100:'#F5ECD9',200:'#EBD9B4',300:'#DFC28B',400:'#D3B77C',500:'#C6A664',600:'#AE8D4E',700:'#8C7040',800:'#6B5533',900:'#4A3A23',950:'#2A2114' },
        surface: { 50:'#FFFFFF',100:'#FBFAF7',200:'#F7F5F0',300:'#EFEBE3',400:'#E6E3DB',500:'#D5D1C7' },
        success: { 50:'#E9F4EF',100:'#CFE8DE',500:'#17795B',600:'#12664C',700:'#0E5240' },
        warning: { 50:'#FBF2E2',100:'#F4E3C3',500:'#A9761C',600:'#8C6116',700:'#6F4D11' },
        error: { 50:'#FBEAE6',100:'#F5D2CA',500:'#B23A2A',600:'#943023',700:'#77271C' },
      },
      fontFamily: { sans: ['Cairo','IBM Plex Sans Arabic','system-ui','sans-serif'] },
      borderRadius: { xl:'14px','2xl':'18px','3xl':'24px' },
      boxShadow: { card: '0 1px 2px rgba(16,28,40,.05), 0 10px 30px -18px rgba(16,28,40,.25)', 'card-hover': '0 2px 4px rgba(16,28,40,.06), 0 18px 40px -20px rgba(16,28,40,.35)' },
    },
  },
  plugins: [],
};
