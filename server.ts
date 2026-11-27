import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import healthHandler from './api/health.ts';
import psiHandler from './api/psi.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

async function startServer() {
  const app = express();
  app.disable('x-powered-by');

  app.get('/api/health', (req, res) => {
    void healthHandler(
      {
        method: req.method,
        query: req.query as Record<string, string | string[] | undefined>,
      },
      res
    );
  });

  app.get('/api/psi', (req, res) => {
    void psiHandler(
      {
        method: req.method,
        query: req.query as Record<string, string | string[] | undefined>,
      },
      res
    );
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SG HazeWatch server listening on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
