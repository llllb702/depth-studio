# Depth Studio

[简体中文](./README.zh-CN.md) · [Project home](../README.md) · [Live demo](https://depth-studio-cn.wongwait.chatgpt.site)

Upload a video and Depth Studio generates a grayscale depth version frame by frame in your browser, then exports it as MP4. A full-body pose overlay is optional. Your video stays on your device and is not uploaded to an application server.

## Core features

- Frame-by-frame depth estimation with Depth Anything V2 Small
- Optional MediaPipe human-pose estimation
- Separate previews and downloads for depth and depth-plus-skeleton outputs
- Full-length result preview; when splitting is enabled, one Export button downloads a ZIP containing all 15-second MP4 segments
- Automatic output sizing: 1280×720 landscape, 720×1280 portrait, or 720×720 square
- Source-frame-rate preservation where possible, H.264 encoding, and MP4 export
- WebGPU-first inference with WASM / CPU fallback
- Bilingual interface, conversion progress, and cancellation

## Run locally

Requires Node.js `>= 22.13.0` and a recent Chromium browser with WebGPU and WebCodecs support.

```bash
git clone https://github.com/llllb702/depth-studio.git
cd depth-studio
npm install
npm run dev
```

Production build:

```bash
npm run build
npm run start
```

## Usage

1. Upload an MP4, MOV, or WebM video.
2. Select Spatial Depth. Select Pose as well when a skeleton overlay is needed.
3. Select Convert and wait for frame-by-frame processing to finish.
4. Preview and download the MP4 result.

## Notes

- Monocular depth is relative depth, not metric distance.
- Long, high-resolution, or high-frame-rate videos require more time and memory.
- Exported MP4 files currently do not include the source audio track.
- Model files are downloaded on first use.
- Videos, frames, and exports are not uploaded to an application server.

## License

Code is available under the [PolyForm Noncommercial License 1.0.0](../LICENSE). Personal, educational, research, and other noncommercial uses are permitted. **Commercial use is prohibited.** Third-party dependencies and models remain subject to their own licenses.

Because the license restricts commercial use, this is source-available software rather than open source under the strict OSI definition.
