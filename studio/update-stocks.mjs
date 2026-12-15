import {writeFile,rename} from "node:fs/promises";
import {fetchDirectory} from "./stock-directory.mjs";

const catalog=await fetchDirectory();
const file=new URL("./dist/stocks-catalog.js",import.meta.url);
const tmp=new URL("./dist/stocks-catalog.tmp",import.meta.url);
await writeFile(tmp,"globalThis.FinStockCatalog = " + JSON.stringify(catalog) + ";\n");
await rename(tmp,file);
console.log(catalog.date, catalog.rows.length, "条股票记录，",catalog.funds.length,"条 ETF 记录");
