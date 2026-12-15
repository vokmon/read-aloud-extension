import { watch } from 'node:fs'
import { cp, rm } from 'node:fs/promises'

async function build() {
  await rm('dist', { recursive: true, force: true })
  await cp('public', 'dist', { recursive: true })
  await Bun.build({
    entrypoints: ['src/background.ts', 'src/content.tsx'],
    outdir: 'dist',
    target: 'browser',
    format: 'iife', // Chrome injects content scripts as classic scripts, not modules
    minify: true,
    define: { 'process.env.NODE_ENV': '"production"' },
  })
  console.log('Built dist/')
}

await build()

if (process.argv.includes('--watch')) {
  let timer: Timer | undefined
  const rebuild = () => {
    clearTimeout(timer)
    timer = setTimeout(() => build().catch(console.error), 100)
  }
  for (const folder of ['src', 'public']) watch(folder, { recursive: true }, rebuild)
}
