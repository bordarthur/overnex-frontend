import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [react()],
  server: {
    // A API não tem CORS: em dev, /api passa pelo Vite; em produção, front e API dividem o domínio.
    // Porta 8001, e não a 8000 padrão do `fastapi dev`: nesta máquina, o Docker ocupa a 8000.
    proxy: { '/api': 'http://127.0.0.1:8001' },
  },
  build: {
    // Nada de data: URI: a CSP só libera img-src/font-src 'self', e a marca é servida como arquivo.
    assetsInlineLimit: 0,
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    css: false,
    // os testes de tela renderizam o app inteiro com as fixtures; com a suíte toda em paralelo, os mais
    // longos (a DRE) passavam dos 5 s padrão nesta máquina, embora passem sozinhos
    testTimeout: 15_000,
  },
});
