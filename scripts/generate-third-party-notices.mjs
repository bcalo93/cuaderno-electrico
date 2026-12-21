import { execFileSync } from "node:child_process"
import { copyFileSync, readFileSync, readdirSync, writeFileSync } from "node:fs"
import { dirname, join, resolve } from "node:path"
import { fileURLToPath } from "node:url"

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..")
const publicDirectory = join(root, "public")
const pnpmCommand = process.platform === "win32" ? "pnpm.cmd" : "pnpm"

const report = JSON.parse(
  execFileSync(pnpmCommand, ["licenses", "list", "--prod", "--json"], {
    cwd: root,
    encoding: "utf8",
    shell: process.platform === "win32",
  })
)

const packages = Object.entries(report)
  .flatMap(([reportedLicense, entries]) =>
    entries.flatMap((entry) =>
      entry.paths.map((path, index) => ({
        name: entry.name,
        version: entry.versions[index] ?? entry.versions[0] ?? "desconocida",
        license: entry.license ?? reportedLicense,
        path,
      }))
    )
  )
  .sort((a, b) => a.name.localeCompare(b.name) || a.version.localeCompare(b.version))

const uniquePackages = [
  ...new Map(
    packages.map((dependency) => [`${dependency.name}@${dependency.version}`, dependency])
  ).values(),
]

function licenseFiles(packagePath) {
  return readdirSync(packagePath)
    .filter((fileName) => /^(LICENSE|LICENCE|COPYING|NOTICE)([-._].*)?$/i.test(fileName))
    .sort((a, b) => a.localeCompare(b))
}

function contentsFor(dependency) {
  const files = licenseFiles(dependency.path)
  if (files.length > 0) {
    return files.map((fileName) => ({
      fileName,
      text: readFileSync(join(dependency.path, fileName), "utf8").trimEnd(),
    }))
  }

  if (dependency.name === "react-compiler-runtime") {
    const react = uniquePackages.find((candidate) => candidate.name === "react")
    const reactLicense = react === undefined ? [] : licenseFiles(react.path)
    if (react === undefined || reactLicense.length === 0) {
      throw new Error("No se encontró el texto MIT de React para react-compiler-runtime.")
    }

    return [
      {
        fileName: "LICENSE de React (mismo repositorio upstream; el paquete declara MIT)",
        text: readFileSync(join(react.path, reactLicense[0]), "utf8").trimEnd(),
      },
    ]
  }

  throw new Error(
    `No se encontró un archivo de licencia para ${dependency.name}@${dependency.version}.`
  )
}

const lines = [
  "AVISOS Y LICENCIAS DE DEPENDENCIAS DE TERCEROS",
  "Cuaderno eléctrico",
  "",
  "Generado con `pnpm licenses list --prod --json` desde el árbol de dependencias instalado.",
  "Estos componentes conservan sus licencias originales; no se relicencian bajo la licencia del proyecto.",
  "Cada sección incluye el archivo de licencia publicado por el paquete correspondiente.",
]

for (const dependency of uniquePackages) {
  for (const license of contentsFor(dependency)) {
    lines.push(
      "",
      "=".repeat(78),
      `${dependency.name}@${dependency.version} — ${dependency.license}`,
      `Archivo: ${license.fileName}`,
      "",
      license.text
    )
  }
}

writeFileSync(join(publicDirectory, "THIRD_PARTY_NOTICES.txt"), `${lines.join("\n")}\n`)
copyFileSync(join(root, "LICENSE"), join(publicDirectory, "LICENSE.txt"))
console.log(`Avisos generados para ${uniquePackages.length} paquetes de producción.`)
