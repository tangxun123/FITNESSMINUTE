# FITNESSMINUTE · 工位一分钟

在两次会议之间，用一分钟换个姿势。选择一个坐姿练习，跟着 SVG 人物、中文口令和节奏音乐完成一组。无需注册，不依赖应用服务器。

**18 个动作 · 8 个场景 · 原生 HTML / CSS / JavaScript · MIT**

## 立即使用

下载并解压仓库，双击 `index.html`。也可以在项目目录执行 `npm run dev`，打开 <http://127.0.0.1:5173/>。推荐使用现代 Chrome、Edge 或 Safari。

1. 按场景、身体部位、目标和显眼程度筛选动作。例如「开会 → 肩颈 → 坐姿调整」。
2. 点击「开始」或按空格跟练。左右方向键切换筛选结果，Esc 重置。
3. 可独立打开「跟练音乐」和「SOUND · 语音」。在「音色」里试听系统声音，或调节语速和音调。音乐默认关闭，初始音量 55%，播报时会自动降低。

音乐由 Web Audio 本地合成。每个动作都有自己的旋律，节拍根据收紧、保持、放松等阶段安排。中文语音依赖浏览器和系统提供的声音，不支持时回退到提示音。振动反馈需要设备支持。

## 隐私与安全

- 训练记录、音量和语音偏好存储在当前浏览器的 `localStorage`。清理站点数据会删除记录；不同域名、端口和本地文件之间通常不共享记录。
- 项目不包含账号、分析脚本或上传记录的接口。部分系统语音可能调用在线服务；需要离线使用时可关闭语音。
- 本工具仅用于日常活动提示，不提供诊疗建议。请坐稳，在舒适范围内练习。出现疼痛、麻木或眩晕立即停止。驾驶及需要持续注意环境时请勿使用。

## 开发与发布

开发环境：Node.js 22 或更高版本，npm。页面本身没有运行时 npm 依赖。

```sh
npm ci                 # 安装构建依赖
npm run dev            # 本地预览；CSS 热替换，HTML 和 JS 改动自动刷新
npm test               # 校验动作配置、音乐、音量曲线和脚本语法
npm run build          # 生成可直接部署的 dist/
npm run build:obfuscated  # 可选：额外混淆发布版 JS，不等同于加密
```

### GitHub Pages

将源码推送到 GitHub，在 **Settings → Pages → Build and deployment → Source** 选择 **GitHub Actions**。在 **Actions → Deploy Pages → Run workflow** 手动发布，选择 `main`。工作流只上传 `dist/`，不会在每次提交时自动上线。普通推送和拉取请求只运行检查与构建。

也可以直接把 `dist/` 的内容放到静态网站目录，无需 Node.js 服务。构建时会同时复制 MIT 许可。

## 参与开发

页面保持单文件，方便直接打开。`index.html` 中的 `DATA` 定义动作和分类，`DEMO` 与 `drawPose` 负责演示，`scores` 与 `voiceCues` 负责音乐和语音。`dev.cjs` 只用于本机预览，`build.cjs` 生成发布版。

欢迎提交 Issue 和 Pull Request。新增动作、测试及反馈说明见 [贡献指南](CONTRIBUTING.md)。

## 许可

[MIT](LICENSE) © FITNESSMINUTE contributors
