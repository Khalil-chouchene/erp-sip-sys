import { serve } from '@hono/node-server'
import { Hono } from 'hono'

const app = new Hono()
app.get('/', (c) => c.text('Hello Node.js!'))

app.get('/hello', (c) => {
  return c.json({
    message: 'API running'
  })
})

serve({
  fetch: app.fetch,
  port: 3001,
})