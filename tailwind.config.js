/** @type {import('tailwindcss').Config} */
import { defineConfig } from 'vite';

export default defineConfig({
  content: [
    './index.html',
    './src/**/*.{js,ts,jsx,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        primary: 'var(--primary-color)', // example if you're using CSS variables
      },
    },
  },
  plugins: [],
});
