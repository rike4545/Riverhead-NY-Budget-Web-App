// Loads one of the site's TypeScript modules, with the data and other modules it imports, so a check runs the real code.
import { existsSync, readFileSync, statSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, resolve } from 'node:path'
import ts from 'typescript'

const require = createRequire(import.meta.url), loaded = new Map()
export function load(path) {
  const file = resolve(path)
  if (loaded.has(file)) return loaded.get(file)
  const text = readFileSync(file, 'utf8')
  if (file.endsWith('.json')) { loaded.set(file, JSON.parse(text)); return loaded.get(file) }
  const exports = {}
  loaded.set(file, exports)
  const { outputText } = ts.transpileModule(text, { fileName: file, compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, target: ts.ScriptTarget.ES2022, esModuleInterop: true } })
  const near = (name) => ['', '.ts', '.tsx'].map((end) => resolve(dirname(file), name + end)).find((f) => existsSync(f) && statSync(f).isFile())
  new Function('require', 'exports', outputText)((name) => (name.startsWith('.') ? load(near(name)) : require(name)), exports)
  return exports
}
