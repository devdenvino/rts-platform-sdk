// Builds registry.json from a folder of shadcn components (default: ../rts-common/src/components/ui).
// Each component becomes a registry item; imports decide `dependencies` (npm) and `registryDependencies`
// (other items of this registry, written as `@<namespace>/<name>`).
//   node scripts/build-registry.mjs [sourceDir] [libUtilsFile]
import { copyFileSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { basename, join, resolve } from 'node:path'

const NAMESPACE = '@rts'
const src = resolve(process.argv[2] ?? '../rts-common/src/components/ui')
const utils = resolve(process.argv[3] ?? '../rts-common/src/lib/utils.ts')
const hooksDir = resolve(process.argv[4] ?? '../rts-common/src/hooks')
const out = resolve('registry')

rmSync(join(out, 'ui'), { recursive: true, force: true })
mkdirSync(join(out, 'ui'), { recursive: true })
mkdirSync(join(out, 'lib'), { recursive: true })
mkdirSync(join(out, 'hooks'), { recursive: true })
copyFileSync(join(hooksDir, 'use-mobile.ts'), join(out, 'hooks', 'use-mobile.ts'))
copyFileSync(utils, join(out, 'lib', 'utils.ts'))

const ignoredPackages = new Set(['react', 'react-dom'])
const pkgOf = (spec) => (spec.startsWith('@') ? spec.split('/').slice(0, 2).join('/') : spec.split('/')[0])

const items = [
  {
    name: 'utils',
    type: 'registry:lib',
    title: 'cn helper',
    description: 'Merges class names (clsx + tailwind-merge).',
    dependencies: ['clsx', 'tailwind-merge'],
    files: [{ path: 'registry/lib/utils.ts', type: 'registry:lib' }],
  },
  {
    name: 'use-mobile',
    type: 'registry:hook',
    title: 'useIsMobile',
    description: 'True below the mobile breakpoint.',
    files: [{ path: 'registry/hooks/use-mobile.ts', type: 'registry:hook' }],
  },
]

// Blocks: hand-written compositions of the ui items, listed here with what they need.
const BLOCKS = [
  {
    name: 'app-shell',
    title: 'App shell',
    description: 'Sidebar, optional app switcher, navigation and user menu. Reads the menu from useNav and the user from useAuth.',
    dir: 'blocks/app-shell',
    dependencies: ['@devdenvino/rts-platform-sdk', '@tanstack/react-router', 'lucide-react'],
    uses: ['avatar', 'collapsible', 'dropdown-menu', 'separator', 'sidebar'],
  },
]
for (const b of BLOCKS) {
  const names = readdirSync(join(out, b.dir)).sort()
  items.push({
    name: b.name,
    type: 'registry:block',
    title: b.title,
    description: b.description,
    dependencies: b.dependencies,
    registryDependencies: b.uses.map((u) => `${NAMESPACE}/${u}`),
    files: names.map((n) => ({ path: `registry/${b.dir}/${n}`, type: 'registry:component' })),
  })
}

const files = readdirSync(src, { withFileTypes: true })
  .filter((f) => f.isFile() && /\.tsx$/.test(f.name) && !/\.stories\.tsx$/.test(f.name))
  .map((f) => f.name)
  .sort()

for (const file of files) {
  const text = readFileSync(join(src, file), 'utf8')
  const name = basename(file, '.tsx')
  const deps = new Set()
  const regDeps = new Set()
  for (const [, spec] of text.matchAll(/from\s+['"]([^'"]+)['"]/g)) {
    if (spec.startsWith('.')) continue
    if (spec === '@/lib/utils') regDeps.add(`${NAMESPACE}/utils`)
    else if (spec === '@/hooks/use-mobile') regDeps.add(`${NAMESPACE}/use-mobile`)
    else if (spec.startsWith('@/components/ui/')) {
      const dep = spec.slice('@/components/ui/'.length)
      if (dep !== name) regDeps.add(`${NAMESPACE}/${dep}`)
    } else if (!spec.startsWith('@/') && !ignoredPackages.has(pkgOf(spec))) deps.add(pkgOf(spec))
  }
  copyFileSync(join(src, file), join(out, 'ui', file))
  items.push({
    name,
    type: 'registry:ui',
    title: name,
    ...(deps.size ? { dependencies: [...deps].sort() } : {}),
    ...(regDeps.size ? { registryDependencies: [...regDeps].sort() } : {}),
    files: [{ path: `registry/ui/${file}`, type: 'registry:ui' }],
  })
}

writeFileSync(
  'registry.json',
  JSON.stringify({ $schema: 'https://ui.shadcn.com/schema/registry.json', name: 'rts', homepage: 'https://github.com/devdenvino/rts-platform-sdk', items }, null, 2) + '\n',
)
console.log(`${items.length} items`)
