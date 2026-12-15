// Build the two browser runtime archives from the pinned official Pyodide distribution.
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { join } from "node:path";
import { createHash } from "node:crypto";
import { gzipSync } from "node:zlib";

const dir = process.argv[2];
if (!dir) throw Error("Pass the extracted pyodide@0.27.7 package directory including the five wheels and license files.");
const output = new URL("./dist/python/", import.meta.url);
await mkdir(output, {recursive:true});
const lock = JSON.parse(await readFile(join(dir,"pyodide-lock.json"),"utf8"));
if (lock.info.version !== "0.27.7") throw Error("Expected Pyodide 0.27.7.");
async function archive(name, files) {
  const chunks = [], entries = [];
  for (const file of files) {
    const bytes = await readFile(join(dir,file));
    entries.push([file,bytes.length]);
    chunks.push(bytes);
  }
  const meta = Buffer.from(JSON.stringify(entries)), size = Buffer.alloc(4);
  size.writeUInt32LE(meta.length);
  await writeFile(new URL(name+".gz",output),gzipSync(Buffer.concat([size,meta,...chunks]),{level:9}));
}
const wheels = [];
for (const name of ["numpy","pandas","python-dateutil","pytz","six"]) {
  const {file_name,sha256} = lock.packages[name];
  const digest = createHash("sha256").update(await readFile(join(dir,file_name))).digest("hex");
  if (digest !== sha256) throw Error("Wheel checksum mismatch: "+name);
  wheels.push(file_name);
}
await archive("core",["pyodide.js","pyodide.asm.js","pyodide.asm.wasm","python_stdlib.zip","pyodide-lock.json","LICENSE-Python","LICENSE-Pyodide"]);
await archive("science",wheels);
