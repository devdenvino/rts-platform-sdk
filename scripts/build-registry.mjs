// Builds registry.json from a folder of shadcn components (default: ../rts-common/src/components/ui).
// Each component becomes a registry item; imports decide `dependencies` (npm) and `registryDependencies`
// (other items of this registry, written as `@<namespace>/<name>`).
//   node scripts/build-registry.mjs [sourceDir] [libUtilsFile]
import { copyFileSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { basename, dirname, join, resolve } from 'node:path'

const NAMESPACE = '@rts'
const src = resolve(process.argv[2] ?? '../rts-common/src/components/ui')
const utils = resolve(process.argv[3] ?? '../rts-common/src/lib/utils.ts')
const hooksDir = resolve(process.argv[4] ?? '../rts-common/src/hooks')
const out = resolve('registry')

rmSync(join(out, 'ui'), { recursive: true, force: true })
for (const d of ['status-routes', 'global-dialog'])  rmSync(join(out, 'blocks', d), { recursive: true, force: true })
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
    files: names.map((n) => ({ path: `registry/${b.dir}/${n}`, type: 'registry:component', target: `src/components/${b.name}/${n}` })),
  })
}

// Extras: pieces taken from the common source folders (rewritten to the app's `@/` aliases) and hand-written ones.
const common = resolve(process.argv[5] ?? '../rts-common/src')
const rewrite = (t) =>
  t
    .replaceAll('"../../ui/', '"@/components/ui/')
    .replaceAll('"../../../lib/', '"@/lib/')
const EXTRAS = [
  {
    name: 'animations',
    type: 'registry:lib',
    title: 'Motion presets',
    dependencies: ['motion'],
    files: [{ from: `${common}/lib/animations.ts`, to: 'lib/animations.ts', type: 'registry:lib' }],
  },
  {
    name: 'status-routes',
    type: 'registry:block',
    title: 'Loading, error and not-found screens',
    dependencies: ['@tanstack/react-router', 'lucide-react', 'motion'],
    uses: ['button', 'card', 'animations'],
    files: ['loading', 'error-boundary', 'not-found'].map((n) => ({
      from: `${common}/components/shared/status-routes/${n}.tsx`, to: `blocks/status-routes/${n}.tsx`, type: 'registry:component',
    })),
  },
  {
    name: 'global-dialog',
    type: 'registry:block',
    title: 'confirm() / alert() dialogs',
    description: 'Mount GlobalDialogProvider once, then await confirm({...}) from anywhere.',
    uses: ['alert-dialog', 'button', 'dialog'],
    files: ['store.ts', 'provider.tsx', 'alert.tsx', 'dialog.tsx', 'index.ts'].map((n) => ({
      from: `${common}/components/shared/dialog/${n}`, to: `blocks/global-dialog/${n}`, type: 'registry:component',
    })),
  },
  {
    name: 'router-breadcrumb',
    type: 'registry:ui',
    title: 'Breadcrumb that follows the router',
    dependencies: ['@radix-ui/react-slot', '@tanstack/react-router', 'lucide-react'],
    uses: ['utils'],
    files: [{ from: `${common}/components/ui/custom/breadcrumb.tsx`, to: 'ui/router-breadcrumb.tsx', type: 'registry:ui' }],
  },
  {
    name: 'icons',
    type: 'registry:ui',
    title: 'Icons',
    dependencies: ['lucide-react', 'motion'],
    files: [{ from: `${common}/components/ui/custom/icons.tsx`, to: 'ui/custom/icons.tsx', type: 'registry:ui', target: 'src/components/ui/custom/icons.tsx' }],
  },
  {
    name: 'data-table',
    type: 'registry:ui',
    title: 'Data table (TanStack Table)',
    dependencies: ['@radix-ui/react-dropdown-menu', '@radix-ui/react-icons', '@tanstack/react-router', '@tanstack/react-table', '@tanstack/react-virtual', 'lucide-react'],
    uses: ['badge', 'button', 'checkbox', 'command', 'dropdown-menu', 'icons', 'input-group', 'popover', 'select', 'separator', 'table', 'utils'],
    files: ['data-table', 'data-table-column-header', 'data-table-faceted-filter', 'data-table-pagination', 'data-table-row-actions', 'data-table-toolbar', 'data-table-view-options'].map((n) => ({
      from: `${common}/components/ui/custom/data-table/${n}.tsx`, to: `ui/custom/data-table/${n}.tsx`, type: 'registry:ui', target: `src/components/ui/custom/data-table/${n}.tsx`,
    })).concat([{ from: `${common}/components/ui/custom/data-table/index.ts`, to: 'ui/custom/data-table/index.ts', type: 'registry:ui', target: 'src/components/ui/custom/data-table/index.ts' }]),
  },
  {
    name: 'theme',
    type: 'registry:block',
    title: 'Light/dark theme',
    dependencies: ['lucide-react'],
    uses: ['button', 'popover'],
    description: 'ThemeProvider and useTheme, plus the CSS variables for the colour schemes.',
    files: [
      { from: 'registry/blocks/theme/theme-provider.tsx', to: 'blocks/theme/theme-provider.tsx', type: 'registry:component', keep: true },
      { from: 'registry/blocks/theme/color-scheme-picker.tsx', to: 'blocks/theme/color-scheme-picker.tsx', type: 'registry:component', keep: true },
      { from: 'registry/blocks/theme/theme-toggle.tsx', to: 'blocks/theme/theme-toggle.tsx', type: 'registry:component', keep: true },
      ...['themes', 'config', 'variables', 'base'].map((n) => ({
        from: `${common}/styles/${n}.css`, to: `styles/${n}.css`, type: 'registry:file', target: `src/styles/${n}.css`,
      })),
    ],
  },
]
for (const x of EXTRAS) {
  const files = x.files.map((f) => {
    const dest = join(out, f.to)
    mkdirSync(dirname(dest), { recursive: true })
    // data-table.tsx imports `type Row` and never uses it (fails noUnusedLocals in apps).
    const fix = f.to.endsWith('data-table/data-table.tsx') ? (t) => t.replace(/  type Row,\r?\n/, '') : (t) => t
    if (!f.keep) writeFileSync(dest, fix(rewrite(readFileSync(f.from, 'utf8'))))
    const target = f.target ?? (f.type === 'registry:component' ? `src/components/${f.to.replace(/^blocks\//, '')}` : undefined)
    return { path: `registry/${f.to}`, type: f.type, ...(target ? { target } : {}) }
  })
  items.push({
    name: x.name,
    type: x.type,
    title: x.title,
    ...(x.description ? { description: x.description } : {}),
    ...(x.dependencies ? { dependencies: x.dependencies } : {}),
    ...(x.uses ? { registryDependencies: x.uses.map((u) => `${NAMESPACE}/${u}`) } : {}),
    files,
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
