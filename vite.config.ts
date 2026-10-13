import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    hmr: false,
  },
  build: {
    chunkSizeWarningLimit: 2500,
    rollupOptions: {
      output: {
        manualChunks: {
          vendor_react: ['react', 'react-dom'],
          vendor_three: ['three', '@react-three/fiber', '@react-three/drei'],
          vendor_pdf: ['jspdf', 'html2canvas', 'xlsx'],
          vendor_katex: ['katex', 'react-katex'],
          vendor_icons: ['lucide-react'],
        },
      },
    },
  },
});
