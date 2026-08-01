# Depth Studio

[English](./README.en.md) · [项目首页](../README.md) · [在线演示](https://depth-studio-cn.wongwait.chatgpt.site)

上传一段视频，Depth Studio 会在浏览器中逐帧生成黑白深度画面，并导出为 MP4。你也可以在画面上叠加人体姿态骨骼。视频只在你的设备上处理，不会上传到应用服务器。

## 核心功能

- Depth Anything V2 Small 逐帧深度估计
- 可选 MediaPipe 人体姿态识别
- 深度与“深度＋骨骼”结果独立预览和下载
- 保持完整结果预览；开启拆分后，通过一个“导出”按钮下载包含所有 15 秒 MP4 分段的 ZIP 文件
- 自动按视频方向输出：横屏 1280×720、竖屏 720×1280、方形 720×720
- 尽量保持原视频帧率，使用 H.264 编码并导出 MP4
- WebGPU 优先，无法使用时回退到 WASM / CPU
- 支持中英文、转换进度和取消转换

## 本地运行

需要 Node.js `>= 22.13.0` 和支持 WebGPU、WebCodecs 的最新版 Chromium 浏览器。

```bash
git clone https://github.com/llllb702/depth-studio.git
cd depth-studio
npm install
npm run dev
```

生产构建：

```bash
npm run build
npm run start
```

## 使用

1. 上传 MP4、MOV 或 WebM 视频。
2. 选择“空间深度”，需要骨骼时同时选择“姿态”。
3. 点击“转换”，等待逐帧处理完成。
4. 预览并下载 MP4 结果。

## 注意事项

- 单目深度是相对深度，不是测量级真实距离。
- 长视频、高分辨率和高帧率会增加处理时间与内存占用。
- 当前导出的 MP4 不包含原视频音轨。
- 首次使用需要联网下载模型。
- 视频、视频帧和导出结果不会上传到应用服务器。

## 许可证

代码采用 [PolyForm Noncommercial License 1.0.0](../LICENSE)。允许个人、教育、研究及其他非商业用途，**禁止商业使用**。第三方依赖和模型继续遵循各自许可证。

由于许可证限制商业用途，本项目是源码公开项目，不属于 OSI 严格定义下的开源软件。
