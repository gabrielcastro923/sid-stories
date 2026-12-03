import { defineConfig } from 'vite'

export default defineConfig({
  server: {
    host: '::',
    port: 5173,
    strictPort: true,
  },
  plugins: [
    {
      name: 'quiet-favicon',
      configureServer(server) {
        server.middlewares.use((req, res, next) => {
          if (req.url === '/favicon.ico') {
            res.statusCode = 204
            res.end()
            return
          }
          next()
        })
      },
    },
  ],
})
