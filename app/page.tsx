"use client";

import {
  ArrowDownToLine,
  Check,
  Cpu,
  Film,
  Focus,
  Layers3,
  LoaderCircle,
  Pause,
  Play,
  RotateCcw,
  Video,
  WandSparkles,
  X,
} from "lucide-react";
import {
  ChangeEvent,
  CSSProperties,
  DragEvent,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

type FeatureKey = "depth" | "pose";
type Language = "zh" | "en";
type Landmark = { x: number; y: number; z?: number; visibility?: number };
type Connection = { start: number; end: number };
type ExportSegment = { blob: Blob; url: string };
type OutputSpec = {
  width: number;
  height: number;
  label: "landscape" | "portrait" | "square";
};

const UI_COPY = {
  zh: {
    studioTitle: "空间深度视频工作台",
    uploadStep: "上传视频",
    modeStep: "选择模式",
    exportStep: "AI 生成导出",
    uploadTitle: "上传视频",
    localOnly: "视频仅在此设备上处理",
    drop: "拖放视频到这里",
    browse: "或点击浏览文件",
    formatTip: "MP4、MOV 或 WebM · 建议先用短视频测试",
    reading: "读取中",
    remove: "移除视频",
    modeTitle: "选择转换模式",
    modeSubtitle: "默认生成空间深度视频",
    depth: "空间深度",
    depthDetail: "Depth Anything V2",
    pose: "姿态",
    poseDetail: "MediaPipe 全身骨骼姿态",
    engineIdle: "状态",
    engineLoading: "正在加载模型",
    engineReady: "已就绪",
    localProcessing: "本地处理",
    convert: "转换",
    reconvert: "重新转换",
    converting: "转换中",
    loadingModel: "加载模型…",
    cancel: "取消",
    cancelling: "取消中…",
    previewTitle: "最终效果预览",
    previewReady: "切换预览纯深度或骨骼合成效果",
    previewBuilding: "正在逐帧生成最终视频",
    previewPrompt: "先生成完整视频，再进行预览",
    uploadPrompt: "上传视频后即可开始",
    depthPreview: "深度",
    posePreview: "骨骼",
    statusLoading: "加载模型",
    statusFinal: "最终视频",
    statusWaiting: "等待生成",
    buildingDepth: "正在构建空间深度",
    everyFrame: "逐帧计算 · 完成后显示最终视频",
    emptyTitle: "你的最终深度视频将在这里播放",
    emptyDetail: "先逐帧生成，再预览和下载",
    timeline: "视频进度",
    depthPoseOutput: "深度＋骨骼输出",
    depthOutput: "纯深度输出",
    calculating: "正在独立计算",
    sameFile: "当前预览与下载为同一文件",
    convertHint: "在步骤 2 点击转换，每一帧独立计算深度",
    exportAction: "导出",
    packaging: "正在打包…",
    language: "语言",
    splitExport: "每 15 秒拆分",
    splitDetail: "每段最长 15 秒",
  },
  en: {
    studioTitle: "Spatial Depth Video Studio",
    uploadStep: "Upload",
    modeStep: "Choose mode",
    exportStep: "Generate & export",
    uploadTitle: "Upload video",
    localOnly: "Your video is processed only on this device",
    drop: "Drop a video here",
    browse: "or click to browse",
    formatTip: "MP4, MOV or WebM · Test with a short clip first",
    reading: "Reading",
    remove: "Remove video",
    modeTitle: "Choose conversion mode",
    modeSubtitle: "Spatial depth is enabled by default",
    depth: "Spatial Depth",
    depthDetail: "Depth Anything V2",
    pose: "Pose",
    poseDetail: "MediaPipe full-body skeleton",
    engineIdle: "Status",
    engineLoading: "Loading model",
    engineReady: "Ready",
    localProcessing: "On-device",
    convert: "Convert",
    reconvert: "Convert again",
    converting: "Converting",
    loadingModel: "Loading model…",
    cancel: "Cancel",
    cancelling: "Cancelling…",
    previewTitle: "Final preview",
    previewReady: "Switch between depth and skeleton composite",
    previewBuilding: "Generating the final video frame by frame",
    previewPrompt: "Generate the full video before previewing",
    uploadPrompt: "Upload a video to begin",
    depthPreview: "Depth",
    posePreview: "Skeleton",
    statusLoading: "Loading model",
    statusFinal: "Final video",
    statusWaiting: "Waiting",
    buildingDepth: "Building spatial depth",
    everyFrame: "Frame-by-frame · Final video appears when complete",
    emptyTitle: "Your final depth video will play here",
    emptyDetail: "Generate every frame, then preview and download",
    timeline: "Video progress",
    depthPoseOutput: "Depth + skeleton output",
    depthOutput: "Depth output",
    calculating: "Processing",
    sameFile: "Preview and download use the same file",
    convertHint: "Click Convert in step 2 to calculate depth for every frame",
    exportAction: "Export",
    packaging: "Packaging…",
    language: "Language",
    splitExport: "Split every 15 seconds",
    splitDetail: "Up to 15 seconds per part",
  },
} as const;

const OPENPOSE_COCO_COLORS = [
  "#ff0055",
  "#ff0000",
  "#ff5500",
  "#ffaa00",
  "#ffff00",
  "#aaff00",
  "#55ff00",
  "#00ff00",
  "#00ff55",
  "#00ffaa",
  "#00ffff",
  "#00aaff",
  "#0055ff",
  "#0000ff",
  "#ff00aa",
  "#aa00ff",
  "#ff00ff",
  "#5500ff",
];

const SPACE_DOTS = Array.from({ length: 44 }, (_, index) => {
  const angle = index * 2.399963;
  const radius = 32 + (index % 9) * 4.2;
  return {
    x: `${Math.cos(angle) * radius}vw`,
    y: `${Math.sin(angle) * radius * 0.48}vh`,
    size: `${1.2 + (index % 5) * 0.38}px`,
    delay: `${-(index % 14) * 0.34}s`,
    duration: `${4.4 + (index % 6) * 0.22}s`,
  };
});

function formatTime(seconds: number) {
  if (!Number.isFinite(seconds)) return "00:00";
  return `${Math.floor(seconds / 60)
    .toString()
    .padStart(2, "0")}:${Math.floor(seconds % 60)
    .toString()
    .padStart(2, "0")}`;
}

function getOutputSpec(width: number, height: number): OutputSpec {
  const aspectRatio = width / Math.max(1, height);
  if (aspectRatio > 1.1)
    return { width: 1280, height: 720, label: "landscape" };
  if (aspectRatio < 0.9) return { width: 720, height: 1280, label: "portrait" };
  return { width: 720, height: 720, label: "square" };
}

function getContainRect(
  sourceWidth: number,
  sourceHeight: number,
  targetWidth: number,
  targetHeight: number,
) {
  const scale = Math.min(
    targetWidth / Math.max(1, sourceWidth),
    targetHeight / Math.max(1, sourceHeight),
  );
  const width = sourceWidth * scale;
  const height = sourceHeight * scale;
  return {
    x: (targetWidth - width) / 2,
    y: (targetHeight - height) / 2,
    width,
    height,
  };
}

export default function Home() {
  const inputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const resultVideoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sourceCanvasRef = useRef<HTMLCanvasElement>(null);
  const depthCanvasRef = useRef<HTMLCanvasElement>(null);
  const animationRef = useRef<number>(0);
  const depthModelRef = useRef<any>(null);
  const poseModelRef = useRef<any>(null);
  const poseConnectionsRef = useRef<Connection[]>([]);
  const poseLandmarksRef = useRef<Landmark[][]>([]);
  const initializingRef = useRef<Promise<void> | null>(null);
  const inferenceBusyRef = useRef(false);
  const lastInferenceRef = useRef(0);
  const lastLandmarkRef = useRef(0);
  const videoFrameCallbackRef = useRef<number | null>(null);
  const fpsSamplesRef = useRef<number[]>([]);
  const sourceFpsRef = useRef(30);
  const offlineExportRef = useRef(false);
  const cancelRequestedRef = useRef(false);
  const resultUrlsRef = useRef<string[]>([]);

  const [file, setFile] = useState<File | null>(null);
  const [language, setLanguage] = useState<Language>("zh");
  const [url, setUrl] = useState("");
  const [resultSegments, setResultSegments] = useState<ExportSegment[]>([]);
  const [splitResultSegments, setSplitResultSegments] = useState<
    ExportSegment[]
  >([]);
  const [poseResultSegments, setPoseResultSegments] = useState<ExportSegment[]>(
    [],
  );
  const [splitPoseResultSegments, setSplitPoseResultSegments] = useState<
    ExportSegment[]
  >([]);
  const [previewMode, setPreviewMode] = useState<"depth" | "pose">("depth");
  const [splitEvery15s, setSplitEvery15s] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [sourceDuration, setSourceDuration] = useState(0);
  const [previewDuration, setPreviewDuration] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [processed, setProcessed] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [packaging, setPackaging] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [exportProgress, setExportProgress] = useState(0);
  const [engineStatus, setEngineStatus] = useState("尚未加载");
  const [engineBackend, setEngineBackend] = useState("本地处理");
  const [engineError, setEngineError] = useState("");
  const [features, setFeatures] = useState<Record<FeatureKey, boolean>>({
    depth: true,
    pose: false,
  });
  const t = UI_COPY[language];
  const featureOptions: {
    key: FeatureKey;
    title: string;
    detail: string;
    icon: typeof Layers3;
  }[] = [
    { key: "depth", title: t.depth, detail: t.depthDetail, icon: Layers3 },
    { key: "pose", title: t.pose, detail: t.poseDetail, icon: Focus },
  ];
  const resultUrl = resultSegments[0]?.url ?? "";
  const poseResultUrl = poseResultSegments[0]?.url ?? "";
  const showingPose = previewMode === "pose" && poseResultSegments.length > 0;
  const activeSegments = splitEvery15s
    ? showingPose
      ? splitPoseResultSegments
      : splitResultSegments
    : showingPose
      ? poseResultSegments
      : resultSegments;
  const activeResultUrl = showingPose ? poseResultUrl : resultUrl;
  const enginePercent = engineStatus.match(/\d+%/)?.[0];
  const displayEngineStatus = depthModelRef.current
    ? t.engineReady
    : processing
      ? `${t.engineLoading}${enginePercent ? ` · ${enginePercent}` : ""}`
      : t.engineIdle;
  const displayEngineBackend = depthModelRef.current
    ? engineBackend
    : t.localProcessing;

  const updateSourceFps = useCallback((fps: number) => {
    if (!Number.isFinite(fps) || fps < 10 || fps > 120) return;
    const commonRates = [23.976, 24, 25, 29.97, 30, 48, 50, 59.94, 60, 90, 120];
    const nearest = commonRates.reduce((best, rate) =>
      Math.abs(rate - fps) < Math.abs(best - fps) ? rate : best,
    );
    const normalized =
      Math.abs(nearest - fps) < 1.2 ? nearest : Math.round(fps * 10) / 10;
    sourceFpsRef.current = normalized;
  }, []);

  const startFrameRateTracking = useCallback(
    (video: HTMLVideoElement) => {
      const trackedVideo = video as HTMLVideoElement & {
        requestVideoFrameCallback?: (
          callback: (now: number, metadata: { mediaTime: number }) => void,
        ) => number;
        cancelVideoFrameCallback?: (id: number) => void;
      };
      if (!trackedVideo.requestVideoFrameCallback) return;
      if (videoFrameCallbackRef.current !== null)
        trackedVideo.cancelVideoFrameCallback?.(videoFrameCallbackRef.current);
      fpsSamplesRef.current = [];
      let previousMediaTime: number | null = null;
      const sample = (_now: number, metadata: { mediaTime: number }) => {
        if (previousMediaTime !== null) {
          const delta = metadata.mediaTime - previousMediaTime;
          if (delta > 0) {
            const fps = 1 / delta;
            if (fps >= 10 && fps <= 120) {
              fpsSamplesRef.current = [
                ...fpsSamplesRef.current.slice(-11),
                fps,
              ];
              if (fpsSamplesRef.current.length >= 4) {
                const sorted = [...fpsSamplesRef.current].sort((a, b) => a - b);
                updateSourceFps(sorted[Math.floor(sorted.length / 2)]);
              }
            }
          }
        }
        previousMediaTime = metadata.mediaTime;
        videoFrameCallbackRef.current =
          trackedVideo.requestVideoFrameCallback?.(sample) ?? null;
      };
      videoFrameCallbackRef.current =
        trackedVideo.requestVideoFrameCallback(sample);
    },
    [updateSourceFps],
  );

  const initializeEngines = useCallback(async () => {
    if (depthModelRef.current) return;
    if (initializingRef.current) return initializingRef.current;
    initializingRef.current = (async () => {
      setEngineError("");
      setEngineStatus("正在下载 Depth Anything V2…");
      const transformers = await import("@huggingface/transformers");
      const hasWebGPU = Boolean(
        (navigator as Navigator & { gpu?: unknown }).gpu,
      );
      const progress = (event: any) => {
        if (event?.status === "progress" && Number.isFinite(event.progress)) {
          setEngineStatus(`正在加载深度模型 ${Math.round(event.progress)}%`);
        }
      };
      try {
        depthModelRef.current = await (transformers.pipeline as any)(
          "depth-estimation",
          "onnx-community/depth-anything-v2-small",
          {
            device: hasWebGPU ? "webgpu" : "wasm",
            dtype: hasWebGPU ? "fp16" : "q8",
            progress_callback: progress,
          },
        );
        setEngineBackend(hasWebGPU ? "WebGPU · M4 GPU" : "WASM · CPU");
      } catch (webgpuError) {
        if (!hasWebGPU) throw webgpuError;
        setEngineStatus("WebGPU 不可用，正在切换兼容模式…");
        depthModelRef.current = await (transformers.pipeline as any)(
          "depth-estimation",
          "onnx-community/depth-anything-v2-small",
          { device: "wasm", dtype: "q8", progress_callback: progress },
        );
        setEngineBackend("WASM · CPU 兼容模式");
      }

      setEngineStatus("正在加载人物识别模型…");
      try {
        const vision = await import("@mediapipe/tasks-vision");
        const fileset = await vision.FilesetResolver.forVisionTasks(
          "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.0.0/wasm",
        );
        const createPose = (delegate: "GPU" | "CPU") =>
          vision.PoseLandmarker.createFromOptions(fileset, {
            baseOptions: {
              modelAssetPath:
                "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task",
              delegate,
            },
            runningMode: "VIDEO",
            numPoses: 2,
          });
        let pose;
        try {
          pose = await createPose("GPU");
        } catch {
          pose = await createPose("CPU");
        }
        poseModelRef.current = pose;
        poseConnectionsRef.current = vision.PoseLandmarker.POSE_CONNECTIONS;
      } catch (error) {
        const detail = error instanceof Error ? error.message : String(error);
        console.error("MediaPipe initialization failed", error);
        setEngineError(`深度模型可用；姿态模型加载失败：${detail}`);
      }
      setEngineStatus("已就绪");
    })();
    try {
      await initializingRef.current;
    } finally {
      initializingRef.current = null;
    }
  }, []);

  const analyzeCurrentFrame = useCallback(async () => {
    const video = videoRef.current;
    const source = sourceCanvasRef.current;
    const depthCanvas = depthCanvasRef.current;
    if (
      !video ||
      !source ||
      !depthCanvas ||
      video.readyState < 2 ||
      !depthModelRef.current ||
      inferenceBusyRef.current
    )
      return;
    inferenceBusyRef.current = true;
    try {
      const maxSide = 518;
      const ratio = Math.min(
        1,
        maxSide / Math.max(video.videoWidth, video.videoHeight),
      );
      source.width = Math.max(
        14,
        Math.round((video.videoWidth * ratio) / 14) * 14,
      );
      source.height = Math.max(
        14,
        Math.round((video.videoHeight * ratio) / 14) * 14,
      );
      source
        .getContext("2d")
        ?.drawImage(video, 0, 0, source.width, source.height);

      const output = await depthModelRef.current(source);
      const depth = output.depth;
      const previous = document.createElement("canvas");
      previous.width = depthCanvas.width;
      previous.height = depthCanvas.height;
      if (depthCanvas.width && depthCanvas.height)
        previous.getContext("2d")?.drawImage(depthCanvas, 0, 0);
      depthCanvas.width = depth.width;
      depthCanvas.height = depth.height;
      const dctx = depthCanvas.getContext("2d");
      if (dctx) {
        const image = dctx.createImageData(depth.width, depth.height);
        for (let i = 0; i < depth.width * depth.height; i++) {
          const value = depth.data[i];
          const p = i * 4;
          image.data[p] = value;
          image.data[p + 1] = value;
          image.data[p + 2] = value;
          image.data[p + 3] = 255;
        }
        dctx.putImageData(image, 0, 0);
        if (previous.width) {
          dctx.save();
          dctx.globalAlpha = 0.24;
          dctx.drawImage(previous, 0, 0, depth.width, depth.height);
          dctx.restore();
        }
      }
      lastInferenceRef.current = performance.now();
    } catch (error) {
      setEngineError(
        error instanceof Error
          ? `推理失败：${error.message}`
          : "当前帧推理失败",
      );
    } finally {
      inferenceBusyRef.current = false;
    }
  }, []);

  const analyzeLandmarks = useCallback(() => {
    const video = videoRef.current;
    if (!video || video.readyState < 2) return;
    const timestamp = performance.now();
    try {
      if (poseModelRef.current)
        poseLandmarksRef.current =
          poseModelRef.current.detectForVideo(video, timestamp).landmarks ?? [];
      lastLandmarkRef.current = timestamp;
    } catch {
      // A depth frame can still be rendered if landmark inference skips a frame.
    }
  }, []);

  const drawLandmarks = useCallback(
    (
      ctx: CanvasRenderingContext2D,
      w: number,
      h: number,
      offsetX = 0,
      offsetY = 0,
    ) => {
      const poses = poseLandmarksRef.current;
      if (features.pose && poses.length) {
        ctx.save();
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        ctx.lineWidth = Math.max(2, w / 420);
        ctx.shadowColor = "rgba(0,0,0,.42)";
        ctx.shadowBlur = Math.max(1, w / 700);
        for (const pose of poses) {
          for (const connection of poseConnectionsRef.current) {
            const a = pose[connection.start],
              b = pose[connection.end];
            if (
              !a ||
              !b ||
              (a.visibility ?? 1) < 0.45 ||
              (b.visibility ?? 1) < 0.45
            )
              continue;
            ctx.strokeStyle =
              OPENPOSE_COCO_COLORS[
                connection.start % OPENPOSE_COCO_COLORS.length
              ];
            ctx.beginPath();
            ctx.moveTo(offsetX + a.x * w, offsetY + a.y * h);
            ctx.lineTo(offsetX + b.x * w, offsetY + b.y * h);
            ctx.stroke();
          }
          pose.forEach((p, index) => {
            if ((p.visibility ?? 1) > 0.45) {
              ctx.fillStyle =
                OPENPOSE_COCO_COLORS[index % OPENPOSE_COCO_COLORS.length];
              ctx.beginPath();
              ctx.arc(
                offsetX + p.x * w,
                offsetY + p.y * h,
                Math.max(2.4, w / 280),
                0,
                Math.PI * 2,
              );
              ctx.fill();
            }
          });
        }
        ctx.restore();
      }
    },
    [features],
  );

  const drawFrame = useCallback(() => {
    const video = videoRef.current,
      canvas = canvasRef.current,
      depthCanvas = depthCanvasRef.current;
    if (!video || !canvas || video.readyState < 2) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const w = canvas.width,
      h = canvas.height;
    const rect = getContainRect(video.videoWidth, video.videoHeight, w, h);
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, w, h);
    ctx.save();
    if (processed && features.depth && depthCanvas?.width) {
      if (!offlineExportRef.current) {
        ctx.filter = "grayscale(1) contrast(1.18) brightness(.78)";
        ctx.drawImage(video, rect.x, rect.y, rect.width, rect.height);
        ctx.globalAlpha = 0.64;
      }
      ctx.filter = "grayscale(1) contrast(1.32) brightness(.9)";
      ctx.drawImage(depthCanvas, rect.x, rect.y, rect.width, rect.height);
    } else {
      ctx.filter = "grayscale(1) contrast(1.04)";
      ctx.drawImage(video, rect.x, rect.y, rect.width, rect.height);
    }
    ctx.restore();
    if (processed) drawLandmarks(ctx, rect.width, rect.height, rect.x, rect.y);
  }, [processed, features, drawLandmarks]);

  const drawFinalFrame = useCallback(
    (includePose: boolean) => {
      const canvas = canvasRef.current,
        depthCanvas = depthCanvasRef.current;
      if (!canvas || !depthCanvas?.width) return;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      const w = canvas.width,
        h = canvas.height;
      const rect = getContainRect(depthCanvas.width, depthCanvas.height, w, h);
      ctx.fillStyle = "#000";
      ctx.fillRect(0, 0, w, h);
      ctx.save();
      ctx.filter = "grayscale(1) contrast(1.32) brightness(.9)";
      ctx.drawImage(depthCanvas, rect.x, rect.y, rect.width, rect.height);
      ctx.restore();
      if (includePose)
        drawLandmarks(ctx, rect.width, rect.height, rect.x, rect.y);
    },
    [drawLandmarks],
  );

  useEffect(() => {
    const loop = () => {
      if (!resultUrl && !offlineExportRef.current) drawFrame();
      animationRef.current = requestAnimationFrame(loop);
    };
    animationRef.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animationRef.current);
  }, [drawFrame, resultUrl]);

  useEffect(
    () => () => {
      const video = videoRef.current as
        | (HTMLVideoElement & {
            cancelVideoFrameCallback?: (id: number) => void;
          })
        | null;
      if (video && videoFrameCallbackRef.current !== null)
        video.cancelVideoFrameCallback?.(videoFrameCallbackRef.current);
      if (url) URL.revokeObjectURL(url);
    },
    [url],
  );

  useEffect(
    () => () => {
      resultUrlsRef.current.forEach((resultUrl) =>
        URL.revokeObjectURL(resultUrl),
      );
      poseModelRef.current?.close?.();
    },
    [],
  );

  const clearResults = () => {
    resultUrlsRef.current.forEach((resultUrl) =>
      URL.revokeObjectURL(resultUrl),
    );
    resultUrlsRef.current = [];
    setResultSegments([]);
    setSplitResultSegments([]);
    setPoseResultSegments([]);
    setSplitPoseResultSegments([]);
    setPreviewMode("depth");
    setPreviewDuration(0);
  };

  const loadFile = (next: File) => {
    if (!next.type.startsWith("video/")) return;
    if (url) URL.revokeObjectURL(url);
    clearResults();
    setFile(next);
    setUrl(URL.createObjectURL(next));
    setProcessed(false);
    setCurrentTime(0);
    setPlaying(false);
    setEngineError("");
    setSourceDuration(0);
    fpsSamplesRef.current = [];
    sourceFpsRef.current = 30;
    poseLandmarksRef.current = [];
  };
  const handleInput = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files?.[0]) loadFile(e.target.files[0]);
  };
  const drop = (e: DragEvent) => {
    e.preventDefault();
    setDragging(false);
    if (e.dataTransfer.files?.[0]) loadFile(e.dataTransfer.files[0]);
  };
  const togglePlay = async () => {
    const v = resultVideoRef.current;
    if (!v) return;
    if (v.paused) {
      await v.play();
      setPlaying(true);
    } else {
      v.pause();
      setPlaying(false);
    }
  };
  const exportEveryFrame = async () => {
    const canvas = canvasRef.current,
      video = videoRef.current;
    if (!canvas || !video || !file) return;
    cancelRequestedRef.current = false;
    setCancelling(false);
    const VideoEncoderClass = (window as any).VideoEncoder,
      VideoFrameClass = (window as any).VideoFrame;
    if (!VideoEncoderClass || !VideoFrameClass) {
      setEngineError(
        "当前浏览器不支持逐帧 MP4 硬件编码，请使用最新版 Chrome 或 Codex 内置浏览器。",
      );
      return;
    }
    setProcessing(true);
    setEngineError("");
    try {
      await initializeEngines();
    } catch (error) {
      setEngineError(error instanceof Error ? error.message : "模型加载失败");
      setProcessing(false);
      return;
    }
    setProcessing(false);
    clearResults();
    setProcessed(false);
    setExporting(true);
    setExportProgress(0);
    if (fpsSamplesRef.current.length < 4 && video.requestVideoFrameCallback) {
      video.currentTime = 0;
      await video.play();
      await new Promise<void>((resolve) => {
        const started = performance.now();
        const wait = () =>
          fpsSamplesRef.current.length >= 4 ||
          performance.now() - started > 1200
            ? resolve()
            : requestAnimationFrame(wait);
        wait();
      });
    }
    video.pause();
    setPlaying(false);
    await new Promise<void>((resolve) => {
      const wait = () =>
        inferenceBusyRef.current ? requestAnimationFrame(wait) : resolve();
      wait();
    });
    const seekTo = (time: number) =>
      new Promise<void>((resolve) => {
        if (Math.abs(video.currentTime - time) < 0.0001) {
          resolve();
          return;
        }
        video.addEventListener("seeked", () => resolve(), { once: true });
        video.currentTime = Math.min(time, Math.max(0, video.duration - 0.001));
      });
    try {
      const fps = sourceFpsRef.current,
        totalFrames = Math.max(1, Math.ceil(video.duration * fps));
      const muxerFrameRate = Math.max(1, Math.round(fps));
      const spec = getOutputSpec(video.videoWidth, video.videoHeight);
      const { width, height } = spec;
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
      let encoderError: Error | null = null;
      const configs = ["avc1.640028", "avc1.4D4028", "avc1.42001f"].map(
        (codec) => ({
          codec,
          width,
          height,
          bitrate: Math.max(4_000_000, width * height * fps * 0.22),
          framerate: fps,
          avc: { format: "avc" },
        }),
      );
      let config: any = null;
      for (const candidate of configs) {
        const support = await VideoEncoderClass.isConfigSupported(candidate);
        if (support.supported) {
          config = candidate;
          break;
        }
      }
      if (!config) throw new Error("此设备没有可用的 H.264 硬件编码器");
      const { Muxer, ArrayBufferTarget } = await import("mp4-muxer");
      const createMuxer = () => {
        const target = new ArrayBufferTarget();
        const muxer = new Muxer({
          target,
          video: {
            codec: "avc" as const,
            width,
            height,
            frameRate: muxerFrameRate,
          },
          fastStart: "in-memory" as const,
        });
        return { target, muxer };
      };
      const cloneChunkAt = (chunk: any, timestampOffset: number) => {
        const data = new Uint8Array(chunk.byteLength);
        chunk.copyTo(data);
        return new chunk.constructor({
          type: chunk.type,
          timestamp: Math.max(0, chunk.timestamp - timestampOffset),
          duration: chunk.duration ?? undefined,
          data,
        });
      };
      let depthFullOutput = createMuxer();
      let depthSegmentOutput = createMuxer();
      let poseFullOutput = features.pose ? createMuxer() : null;
      let poseSegmentOutput = features.pose ? createMuxer() : null;
      let segmentStartTimestamp = 0;
      let depthMetadata: any = null;
      let poseMetadata: any = null;
      const createEncoder = (pose: boolean) => {
        const encoder = new VideoEncoderClass({
          output: (chunk: any, meta: any) => {
            if (pose) {
              if (!poseFullOutput || !poseSegmentOutput) return;
              if (meta?.decoderConfig) poseMetadata = meta;
              poseFullOutput.muxer.addVideoChunk(chunk, meta);
              poseSegmentOutput.muxer.addVideoChunk(
                cloneChunkAt(chunk, segmentStartTimestamp),
                meta?.decoderConfig ? meta : poseMetadata,
              );
            } else {
              if (meta?.decoderConfig) depthMetadata = meta;
              depthFullOutput.muxer.addVideoChunk(chunk, meta);
              depthSegmentOutput.muxer.addVideoChunk(
                cloneChunkAt(chunk, segmentStartTimestamp),
                meta?.decoderConfig ? meta : depthMetadata,
              );
            }
          },
          error: (error: Error) => {
            encoderError = error;
          },
        });
        encoder.configure(config);
        return encoder;
      };
      const depthEncoder = createEncoder(false);
      const poseEncoder = features.pose ? createEncoder(true) : null;
      const splitDepthBlobs: Blob[] = [];
      const splitPoseBlobs: Blob[] = [];
      const framesPerSegment = Math.max(1, Math.round(fps * 15));
      const finalizeCurrentSegments = () => {
        depthSegmentOutput.muxer.finalize();
        splitDepthBlobs.push(
          new Blob([depthSegmentOutput.target.buffer], { type: "video/mp4" }),
        );
        if (poseSegmentOutput) {
          poseSegmentOutput.muxer.finalize();
          splitPoseBlobs.push(
            new Blob([poseSegmentOutput.target.buffer], { type: "video/mp4" }),
          );
        }
      };
      offlineExportRef.current = true;
      let previousProgress = -1;
      for (let index = 0; index < totalFrames; index++) {
        if (index > 0 && index % framesPerSegment === 0) {
          await depthEncoder.flush();
          await poseEncoder?.flush();
          finalizeCurrentSegments();
          depthSegmentOutput = createMuxer();
          poseSegmentOutput = features.pose ? createMuxer() : null;
          segmentStartTimestamp = Math.round((index * 1_000_000) / fps);
        }
        if (cancelRequestedRef.current) {
          depthEncoder.close();
          poseEncoder?.close();
          throw new DOMException("Conversion cancelled", "AbortError");
        }
        await seekTo(index / fps);
        if (features.pose) analyzeLandmarks();
        await analyzeCurrentFrame();
        if (encoderError) throw encoderError;
        if (cancelRequestedRef.current) {
          depthEncoder.close();
          poseEncoder?.close();
          throw new DOMException("Conversion cancelled", "AbortError");
        }
        const timestamp = Math.round((index * 1_000_000) / fps),
          frameDuration = Math.round(1_000_000 / fps),
          keyFrame =
            index % framesPerSegment === 0 ||
            index % Math.max(1, Math.round(fps * 2)) === 0;
        drawFinalFrame(false);
        const depthFrame = new VideoFrameClass(canvas, {
          timestamp,
          duration: frameDuration,
        });
        depthEncoder.encode(depthFrame, { keyFrame });
        depthFrame.close();
        if (poseEncoder) {
          drawFinalFrame(true);
          const poseFrame = new VideoFrameClass(canvas, {
            timestamp,
            duration: frameDuration,
          });
          poseEncoder.encode(poseFrame, { keyFrame });
          poseFrame.close();
        }
        if (depthEncoder.encodeQueueSize > 8) await depthEncoder.flush();
        if (poseEncoder && poseEncoder.encodeQueueSize > 8)
          await poseEncoder.flush();
        const progress = Math.round(((index + 1) / totalFrames) * 100);
        if (progress !== previousProgress) {
          previousProgress = progress;
          setExportProgress(progress);
        }
      }
      if (cancelRequestedRef.current) {
        depthEncoder.close();
        poseEncoder?.close();
        throw new DOMException("Conversion cancelled", "AbortError");
      }
      await depthEncoder.flush();
      await poseEncoder?.flush();
      depthEncoder.close();
      poseEncoder?.close();
      finalizeCurrentSegments();
      depthFullOutput.muxer.finalize();
      poseFullOutput?.muxer.finalize();
      const depthSegments = [
        new Blob([depthFullOutput.target.buffer], { type: "video/mp4" }),
      ].map((blob) => ({
        blob,
        url: URL.createObjectURL(blob),
      }));
      const splitDepthSegments = splitDepthBlobs.map((blob) => ({
        blob,
        url: URL.createObjectURL(blob),
      }));
      const poseSegments = poseFullOutput
        ? [new Blob([poseFullOutput.target.buffer], { type: "video/mp4" })].map(
            (blob) => ({
              blob,
              url: URL.createObjectURL(blob),
            }),
          )
        : [];
      const splitPoseSegments = splitPoseBlobs.map((blob) => ({
        blob,
        url: URL.createObjectURL(blob),
      }));
      resultUrlsRef.current = [
        ...depthSegments.map((segment) => segment.url),
        ...splitDepthSegments.map((segment) => segment.url),
        ...poseSegments.map((segment) => segment.url),
        ...splitPoseSegments.map((segment) => segment.url),
      ];
      setResultSegments(depthSegments);
      setSplitResultSegments(splitDepthSegments);
      setPoseResultSegments(poseSegments);
      setSplitPoseResultSegments(splitPoseSegments);
      setProcessed(true);
    } catch (error) {
      if (cancelRequestedRef.current) {
        setEngineError("");
      } else {
        setEngineError(
          error instanceof Error
            ? `逐帧生成失败：${error.message}`
            : "逐帧生成失败",
        );
      }
      setProcessed(false);
    } finally {
      offlineExportRef.current = false;
      setExporting(false);
      setCancelling(false);
      cancelRequestedRef.current = false;
      setExportProgress(0);
      await seekTo(0);
    }
  };

  const cancelConversion = () => {
    if (!exporting || cancelling) return;
    cancelRequestedRef.current = true;
    setCancelling(true);
    videoRef.current?.pause();
  };

  const saveBlob = (blob: Blob, filename: string) => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };

  const exportResult = async () => {
    if (!file || activeSegments.length === 0 || packaging) return;
    const baseName = file.name.replace(/\.[^.]+$/, "");
    const resultType = showingPose ? "depth-pose" : "depth";
    if (!splitEvery15s) {
      saveBlob(activeSegments[0].blob, `${baseName}-${resultType}.mp4`);
      return;
    }
    setPackaging(true);
    try {
      const { zipSync } = await import("fflate");
      const files: Record<string, Uint8Array> = {};
      await Promise.all(
        activeSegments.map(async (segment, index) => {
          const part = String(index + 1).padStart(2, "0");
          files[`${baseName}-${resultType}-part-${part}.mp4`] = new Uint8Array(
            await segment.blob.arrayBuffer(),
          );
        }),
      );
      const archive = zipSync(files, { level: 0 });
      saveBlob(
        new Blob([archive], { type: "application/zip" }),
        `${baseName}-${resultType}-segments.zip`,
      );
    } catch (error) {
      setEngineError(
        error instanceof Error ? `导出失败：${error.message}` : "导出失败",
      );
    } finally {
      setPackaging(false);
    }
  };

  return (
    <main>
      <section className={`studio-wrap lang-${language}`} id="studio">
        <div className="studio-top">
          <div>
            <a className="brand" href="#studio" aria-label="Depth Studio">
              <span className="brand-mark">
                <span />
              </span>
              <span>Depth Studio</span>
            </a>
            <h2>{t.studioTitle}</h2>
          </div>
          <div className="studio-actions">
            <div className="step-chip">
              <span>1</span> {t.uploadStep} <b>→</b>
              <span>2</span> {t.modeStep} <b>→</b>
              <span>3</span> {t.exportStep}
            </div>
            <div
              className={`language-switch ${language}`}
              aria-label={t.language}
            >
              <button
                className={language === "zh" ? "active" : ""}
                aria-pressed={language === "zh"}
                onClick={() => setLanguage("zh")}
              >
                中文
              </button>
              <button
                className={language === "en" ? "active" : ""}
                aria-pressed={language === "en"}
                onClick={() => setLanguage("en")}
              >
                EN
              </button>
            </div>
          </div>
        </div>
        <div className="studio-grid">
          <section className="upload-card motion-card">
            <div className="card-heading">
              <span>01</span>
              <div>
                <h3>{t.uploadTitle}</h3>
                <p>{t.localOnly}</p>
              </div>
            </div>
            <input
              ref={inputRef}
              type="file"
              accept="video/mp4,video/quicktime,video/webm"
              onChange={handleInput}
              hidden
            />
            {!file ? (
              <button
                className={`dropzone ${dragging ? "dragging" : ""}`}
                onClick={() => inputRef.current?.click()}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragging(true);
                }}
                onDragLeave={() => setDragging(false)}
                onDrop={drop}
              >
                <span className="upload-icon">
                  <Video size={26} />
                  <span>↑</span>
                </span>
                <strong>{t.drop}</strong>
                <small>{t.browse}</small>
                <em>{t.formatTip}</em>
              </button>
            ) : (
              <div className="file-card">
                <span className="file-icon">
                  <Film size={25} />
                </span>
                <div>
                  <strong>{file.name}</strong>
                  <small>
                    {(file.size / 1024 / 1024).toFixed(1)} MB ·{" "}
                    {sourceDuration ? formatTime(sourceDuration) : t.reading}
                  </small>
                </div>
                <button
                  aria-label={t.remove}
                  onClick={() => {
                    clearResults();
                    setFile(null);
                    setUrl("");
                    setProcessed(false);
                    setSourceDuration(0);
                  }}
                >
                  <X size={17} />
                </button>
              </div>
            )}
          </section>
          <section
            className={`mode-card motion-card ${processing || exporting ? "is-working" : ""}`}
          >
            <div className="card-heading">
              <span>02</span>
              <div>
                <h3>{t.modeTitle}</h3>
                <p>{t.modeSubtitle}</p>
              </div>
            </div>
            <div className="feature-list">
              {featureOptions.map(({ key, title, detail, icon: Icon }) => (
                <button
                  key={key}
                  className={features[key] ? "active" : ""}
                  onClick={() => setFeatures((f) => ({ ...f, [key]: !f[key] }))}
                >
                  <span className="feature-icon">
                    <Icon size={19} />
                  </span>
                  <span>
                    <strong>{title}</strong>
                    <small>{detail}</small>
                  </span>
                  <i>{features[key] && <Check size={12} />}</i>
                </button>
              ))}
            </div>
            <div
              className={`engine-inline ${processing || exporting ? "working" : ""}`}
            >
              <Cpu size={14} />
              <span>
                <strong>{displayEngineStatus}</strong>
                <small>{displayEngineBackend}</small>
                {engineError && <em>{engineError}</em>}
              </span>
            </div>
            <div className="convert-actions">
              <button
                className={`convert-button ${processing || exporting ? "working" : ""}`}
                aria-busy={processing || exporting}
                disabled={!file || processing || exporting || !features.depth}
                onClick={exportEveryFrame}
              >
                {processing ? (
                  <LoaderCircle className="spin" size={16} />
                ) : exporting ? (
                  <LoaderCircle className="spin" size={16} />
                ) : (
                  <WandSparkles size={16} />
                )}{" "}
                {processing
                  ? t.loadingModel
                  : exporting
                    ? `${t.converting} ${exportProgress}%`
                    : processed
                      ? t.reconvert
                      : t.convert}
              </button>
              {exporting && (
                <button
                  className="cancel-button"
                  disabled={cancelling}
                  onClick={cancelConversion}
                >
                  {cancelling ? t.cancelling : t.cancel}
                </button>
              )}
            </div>
          </section>
        </div>
        <section className="preview-card motion-card">
          <div className="preview-head">
            <div className="card-heading">
              <span>03</span>
              <div>
                <h3>{t.previewTitle}</h3>
                <p>
                  {file
                    ? processed
                      ? t.previewReady
                      : exporting
                        ? t.previewBuilding
                        : t.previewPrompt
                    : t.uploadPrompt}
                </p>
              </div>
            </div>
            <div className="preview-side">
              {poseResultUrl && (
                <div className="preview-switch">
                  <button
                    className={previewMode === "depth" ? "active" : ""}
                    onClick={() => {
                      setPreviewMode("depth");
                      setCurrentTime(0);
                      setPlaying(false);
                    }}
                  >
                    {t.depthPreview}
                  </button>
                  <button
                    className={previewMode === "pose" ? "active" : ""}
                    onClick={() => {
                      setPreviewMode("pose");
                      setCurrentTime(0);
                      setPlaying(false);
                    }}
                  >
                    {t.posePreview}
                  </button>
                </div>
              )}
              <span
                aria-live="polite"
                className={`status ${processed ? "ready" : ""} ${processing || exporting ? "working" : ""}`}
              >
                <i />
                {processing
                  ? t.statusLoading
                  : exporting
                    ? `${exportProgress}%`
                    : processed
                      ? t.statusFinal
                      : t.statusWaiting}
              </span>
            </div>
          </div>
          <div className={`preview-stage ${exporting ? "working" : ""}`}>
            {url ? (
              <>
                <video
                  ref={videoRef}
                  src={url}
                  playsInline
                  muted
                  onLoadedMetadata={(e) => {
                    const v = e.currentTarget;
                    setSourceDuration(v.duration);
                    startFrameRateTracking(v);
                    const spec = getOutputSpec(v.videoWidth, v.videoHeight);
                    const c = canvasRef.current;
                    if (c) {
                      c.width = spec.width;
                      c.height = spec.height;
                    }
                    drawFrame();
                  }}
                />
                <canvas
                  ref={canvasRef}
                  className={
                    exporting || resultUrl ? "inference-canvas" : undefined
                  }
                />
                {exporting && (
                  <div
                    className="conversion-progress dot-progress"
                    aria-live="polite"
                  >
                    <div className="dot-matrix">
                      <div className="space-particles">
                        {SPACE_DOTS.map((dot, index) => (
                          <u
                            key={index}
                            style={
                              {
                                "--dot-x": dot.x,
                                "--dot-y": dot.y,
                                "--dot-size": dot.size,
                                "--dot-delay": dot.delay,
                                "--dot-duration": dot.duration,
                              } as CSSProperties
                            }
                          />
                        ))}
                      </div>
                      <b key={exportProgress}>
                        {exportProgress}
                        <em>%</em>
                      </b>
                    </div>
                    <strong>{t.buildingDepth}</strong>
                    <small>{t.everyFrame}</small>
                  </div>
                )}
                {activeResultUrl && !exporting && (
                  <video
                    key={activeResultUrl}
                    ref={resultVideoRef}
                    className="result-video"
                    src={activeResultUrl}
                    playsInline
                    onLoadedMetadata={(e) =>
                      setPreviewDuration(e.currentTarget.duration)
                    }
                    onTimeUpdate={(e) =>
                      setCurrentTime(e.currentTarget.currentTime)
                    }
                    onPlay={() => setPlaying(true)}
                    onPause={() => setPlaying(false)}
                  />
                )}
                <canvas ref={sourceCanvasRef} className="inference-canvas" />
                <canvas ref={depthCanvasRef} className="inference-canvas" />
              </>
            ) : (
              <div className="empty-preview">
                <span className="depth-orb">
                  <Layers3 size={30} />
                </span>
                <strong>{t.emptyTitle}</strong>
              </div>
            )}
          </div>
          <div className="timeline">
            <button onClick={togglePlay} disabled={!resultUrl}>
              {playing ? (
                <Pause size={16} fill="currentColor" />
              ) : (
                <Play size={16} fill="currentColor" />
              )}
            </button>
            <span>{formatTime(currentTime)}</span>
            <input
              aria-label={t.timeline}
              type="range"
              min="0"
              max={previewDuration || 1}
              step=".01"
              value={currentTime}
              disabled={!resultUrl}
              onChange={(e) => {
                const v = resultVideoRef.current;
                if (v) {
                  v.currentTime = Number(e.target.value);
                  setCurrentTime(Number(e.target.value));
                }
              }}
            />
            <span>{formatTime(previewDuration)}</span>
            <button
              onClick={() => {
                const v = resultVideoRef.current;
                if (v) {
                  v.currentTime = 0;
                  setCurrentTime(0);
                }
              }}
              disabled={!resultUrl}
            >
              <RotateCcw size={15} />
            </button>
          </div>
          <div className="output-bar output-only">
            <button
              className={`split-option ${splitEvery15s ? "active" : ""}`}
              aria-pressed={splitEvery15s}
              disabled={processing || exporting}
              onClick={() => setSplitEvery15s((enabled) => !enabled)}
            >
              <span>
                <strong>{t.splitExport}</strong>
              </span>
              <i aria-hidden="true">
                <u />
              </i>
            </button>
            <div className="output-actions">
              <button
                className="export"
                disabled={activeSegments.length === 0 || exporting || packaging}
                onClick={exportResult}
              >
                {packaging ? (
                  <LoaderCircle className="spin" size={16} />
                ) : (
                  <ArrowDownToLine size={16} />
                )}
                {packaging ? t.packaging : t.exportAction}
              </button>
            </div>
          </div>
        </section>
      </section>
    </main>
  );
}
