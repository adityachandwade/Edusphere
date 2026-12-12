const fs = require("fs");
const path = require("path");
const srcDir = path.join(__dirname, "src");

const walk = (d) =>
  fs.readdirSync(d, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]
  );

for (const f of walk(srcDir)) {
  if (!f.endsWith(".js") || f.endsWith("apiConfig.js")) continue;
  let s = fs.readFileSync(f, "utf8");
  if (!s.includes("localhost:5001")) continue;

  s = s
    .replace(/=(["'])http:\/\/localhost:5001([^"']*)\1/g, "={`${API_URL}$2`}")
    .replace(/"http:\/\/localhost:5001([^"]*)"/g, "`${API_URL}$1`")
    .replace(/'http:\/\/localhost:5001([^']*)'/g, "`${API_URL}$1`")
    .replace(/http:\/\/localhost:5001/g, "${API_URL}");

  let rel = path
    .relative(path.dirname(f), path.join(srcDir, "apiConfig"))
    .split(path.sep)
    .join("/");
  if (!rel.startsWith(".")) rel = "./" + rel;

  fs.writeFileSync(f, `import { API_URL } from "${rel}";\n` + s);
  console.log("updated", path.relative(srcDir, f));
}