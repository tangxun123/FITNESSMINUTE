const fs = require('node:fs/promises');
const path = require('node:path');
const { Script } = require('node:vm');
const { minify: minifyHTML } = require('html-minifier-terser');
const CleanCSS = require('clean-css');
const terser = require('terser');
const obfuscate = process.argv.includes('--obfuscate');

const dist = path.join(__dirname, 'dist');
const files = ['index.html', 'app.min.js', 'style.min.css', 'favicon.ico', 'LICENSE'];

async function build() {
  let html = await fs.readFile(path.join(__dirname, 'index.html'), 'utf8');
  function extract(tag, replacement) {
    const blocks = [...html.matchAll(new RegExp(`<${tag}>([\\s\\S]*?)</${tag}>`, 'gi'))];
    if (blocks.length !== 1) throw Error(`预期恰好一个内联 ${tag}，请检查页面结构`);
    html = html.replace(blocks[0][0], replacement);
    return blocks[0][1];
  }
  const styles = extract('style', '<link rel="stylesheet" href="./style.min.css">');
  const source = extract('script', '<script src="./app.min.js"></script>');
  html = html.replace(/<link rel="icon"[^>]*>/i, '<link rel="icon" type="image/png" href="./favicon.ico">');
  const page = await minifyHTML(html, {
    removeComments: true, collapseWhitespace: true, conservativeCollapse: true,
    caseSensitive: true, keepClosingSlash: true
  });
  const css = new CleanCSS({ level: 1, format: false, rebase: false }).minify(styles);
  if (css.errors.length) throw Error(css.errors.join('\n'));

  // 将业务代码封装在局部作用域，保留 Web API 属性名，避免给逐帧动画增加控制流开销。
  const compressed = await terser.minify(`(function(){\n${source}\n})();`, {
    compress: { drop_console: true, drop_debugger: true },
    mangle: true, format: { comments: false }, sourceMap: false
  });
  const js = obfuscate ? require('javascript-obfuscator').obfuscate(compressed.code, {
    seed: 42, compact: true, sourceMap: false,
    stringArray: true, stringArrayThreshold: 0.8, stringArrayEncoding: ['base64'],
    controlFlowFlattening: false, deadCodeInjection: false, renameProperties: false
  }).getObfuscatedCode() : compressed.code;
  new Script(js);
  if (/<(?:script|style)>/i.test(page) || [page, css.styles, js].some(s => s.includes('sourceMappingURL='))) {
    throw Error('检测到内联代码或源码映射，停止发布');
  }
  const outputs = [page, js, css.styles, await fs.readFile(path.join(__dirname, 'favicon.png')),
    await fs.readFile(path.join(__dirname, 'LICENSE'))];
  await fs.mkdir(dist, { recursive: true });
  if ((await fs.lstat(dist)).isSymbolicLink()) throw Error('dist 不能是符号链接');
  // 不清空用户目录；发现额外文件时拒绝将其混入发布包。
  for (const entry of await fs.readdir(dist, { withFileTypes: true })) {
    if (!entry.isFile() || !files.includes(entry.name)) throw Error(`请检查 dist 中的额外项目：${entry.name}`);
  }
  for (const [i, name] of files.entries()) {
    await fs.writeFile(path.join(dist, name), outputs[i]);
    console.log(`${name}: ${Buffer.byteLength(outputs[i])} bytes`);
  }
  console.log('构建成功。仅部署 dist 内的文件，不要公开项目根目录。');
}

build().catch(error => { console.error(error.message); process.exitCode = 1; });
