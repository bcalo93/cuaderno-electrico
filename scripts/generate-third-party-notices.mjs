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
        version: entry.versions[index] ?? entry.versions[0] ?? "unknown",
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
      throw new Error("Could not find React's MIT license text for react-compiler-runtime.")
    }

    return [
      {
        fileName: "React LICENSE (same upstream repository; package declares MIT)",
        text: readFileSync(join(react.path, reactLicense[0]), "utf8").trimEnd(),
      },
    ]
  }

  throw new Error(`Could not find a license file for ${dependency.name}@${dependency.version}.`)
}

const lines = [
  "THIRD-PARTY DEPENDENCY NOTICES AND LICENSES",
  "Cuaderno eléctrico",
  "",
  "Generated with `pnpm licenses list --prod --json` from the installed dependency tree.",
  "These components retain their original licenses; they are not relicensed under the project license.",
  "Each section includes the license file published by the corresponding package.",
]

for (const dependency of uniquePackages) {
  for (const license of contentsFor(dependency)) {
    lines.push(
      "",
      "=".repeat(78),
      `${dependency.name}@${dependency.version} — ${dependency.license}`,
      `File: ${license.fileName}`,
      "",
      license.text
    )
  }
}

writeFileSync(join(publicDirectory, "THIRD_PARTY_NOTICES.txt"), `${lines.join("\n")}\n`)
copyFileSync(join(root, "LICENSE"), join(publicDirectory, "LICENSE.txt"))
console.log(`Generated notices for ${uniquePackages.length} production packages.`)
