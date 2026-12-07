import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { handleTodoApiRequest } from './server/todoHandler.js';

function localTodosApiPlugin() {
  const attachMiddleware = (middlewares) => {
    middlewares.use((req, res, next) => {
      handleTodoApiRequest(req, res)
        .then((handled) => {
          if (!handled) next();
        })
        .catch(next);
    });
  };

  return {
    name: 'local-todos-api',
    configureServer(server) {
      attachMiddleware(server.middlewares);
    },
    configurePreviewServer(server) {
      attachMiddleware(server.middlewares);
    },
  };
}

export default defineConfig({
  plugins: [react(), localTodosApiPlugin()],
  server: {
    port: 5173,
    open: false,
  },
});
