export default {
  content: ['./src/client/**/*.{tsx,ts,html}'],
  theme: {
    extend: {
      fontFamily: {
        mono: ['"JetBrains Mono"', '"SF Mono"', '"Fira Code"', 'monospace'],
      },
      boxShadow: {
        'glow-cyan': '0 0 12px rgba(6, 182, 212, 0.35), 0 0 4px rgba(6, 182, 212, 0.15)',
        'glow-cyan-lg': '0 0 20px rgba(6, 182, 212, 0.25), 0 0 40px rgba(6, 182, 212, 0.08)',
      },
    },
  },
  plugins: [],
};
