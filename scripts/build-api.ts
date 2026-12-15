/**
 * Bundles api/src into dist-api/ — a self-contained Azure Functions app
 * (no node_modules needed) that Static Web Apps deploys as its managed API.
 *
 *   node scripts/build-api.ts
 */
import { mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { build } from 'rolldown'

const out = join(process.cwd(), 'dist-api')
rmSync(out, { recursive: true, force: true })
mkdirSync(out, { recursive: true })

await build({
  input: join(process.cwd(), 'api/src/index.ts'),
  platform: 'node',
  // Provided by the Azure Functions Node.js worker at runtime.
  external: ['@azure/functions-core'],
  output: { file: join(out, 'index.js'), format: 'cjs', minify: true },
  logLevel: 'warn',
})

writeFileSync(join(out, 'package.json'), `${JSON.stringify({ name: 'secret-santa-api', private: true, main: 'index.js' }, null, 2)}\n`)
writeFileSync(
  join(out, 'host.json'),
  `${JSON.stringify(
    {
      version: '2.0',
      extensionBundle: { id: 'Microsoft.Azure.Functions.ExtensionBundle', version: '[4.*, 5.0.0)' },
      logging: { applicationInsights: { samplingSettings: { isEnabled: true } } },
    },
    null,
    2,
  )}\n`,
)
console.log('✓ API bundled into dist-api/')
