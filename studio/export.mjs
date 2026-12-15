import { readFile, writeFile } from "node:fs/promises";
import { Script } from "node:vm";

const assets = new URL("./dist/", import.meta.url);
const output = new URL("../Findex.html", import.meta.url);
const readAsset = (name) => readFile(new URL(name, assets), "utf8");
const logo = await readAsset("brand.svg");
const logoUrl = "data:image/svg+xml;base64," + Buffer.from(logo).toString("base64");
let html = await readAsset("index.html");

for (const [tag, name] of html.matchAll(/<link rel="stylesheet" href="([^"]+)">/g)) {
  const css = await readAsset(name);
  html = html.replace(tag, () => "<style>\n" + css + "\n</style>");
}
for (const [tag, name] of html.matchAll(/<script src="([^"]+)"><\/script>/g)) {
  const code = (await readAsset(name))
    .replaceAll('src="brand.svg"', 'src="' + logoUrl + '"')
    .replace(/<\/script/gi, "<\\/script");
  html = html.replace(tag, () => "<script>\n" + code + "\n</script>");
}
html = html.replace('href="brand.svg"', 'href="' + logoUrl + '"');
for (const match of html.matchAll(/<script>([\s\S]*?)<\/script>/gi)) {
  new Script(match[1], {filename:"Findex.html"});
}
await writeFile(output, html);
console.log("已生成可离线打开的 Findex.html");
