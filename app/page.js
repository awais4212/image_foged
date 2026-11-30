
"use client";

import { useState, useEffect, useRef } from "react";
import JSZip from "jszip";
import UTIF from "utif";

// --------------------------------------------------
// IMAGEFORGE - IMAGE CONVERTER
// Created with love by Awais
// --------------------------------------------------

const ACCEPTED_FORMATS = [
  "jpg",
  "jpeg",
  "png",
  "webp",
  "avif",
  "gif",
  "bmp",
  "tif",
  "tiff",
];

function formatBytes(bytes) {
  if (!bytes) return "0 KB";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(2)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function getExtension(name) {
  return name.split(".").pop().toLowerCase();
}

function getOutputName(name, format) {
  const base = name.replace(/\.[^/.]+$/, "");
  return `${base}.${format}`;
}

function Icon({ name, size = 20, className = "" }) {
  const common = {
    width: size,
    height: size,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round",
    strokeLinejoin: "round",
    className,
    "aria-hidden": true,
  };

  const paths = {
    image: (
      <>
        <rect x="3" y="3" width="18" height="18" rx="4" />
        <circle cx="8.5" cy="8.5" r="1.5" />
        <path d="m21 15-5-5L5 21" />
      </>
    ),
    upload: (
      <>
        <path d="M12 16V4" />
        <path d="m7 9 5-5 5 5" />
        <path d="M20 16v4H4v-4" />
      </>
    ),
    download: (
      <>
        <path d="M12 3v12" />
        <path d="m7 10 5 5 5-5" />
        <path d="M5 21h14" />
      </>
    ),
    trash: (
      <>
        <path d="M3 6h18" />
        <path d="M8 6V4h8v2" />
        <path d="m19 6-1 14H6L5 6" />
        <path d="M10 11v5M14 11v5" />
      </>
    ),
    sun: (
      <>
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2v2M12 20v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42" />
      </>
    ),
    moon: (
      <path d="M20.9 13A9 9 0 0 1 11 3.1 9 9 0 1 0 20.9 13Z" />
    ),
    github: (
      <path d="M9 19c-5 1.5-5-2.5-7-3m14 6v-3.87a3.37 3.37 0 0 0-.94-2.61c3.14-.35 6.44-1.54 6.44-7A5.44 5.44 0 0 0 20 4.77 5.07 5.07 0 0 0 19.91 1S18.73.65 16 2.48a13.38 13.38 0 0 0-7 0C6.27.65 5.09 1 5.09 1A5.07 5.07 0 0 0 5 4.77a5.44 5.44 0 0 0-1.5 3.78c0 5.42 3.3 6.61 6.44 7A3.37 3.37 0 0 0 9 18.13V22" />
    ),
    check: <path d="m5 12 4 4L19 6" />,
    close: <path d="m18 6-12 12M6 6l12 12" />,
    sparkles: (
      <>
        <path d="m12 3 1.9 5.8L20 11l-6.1 2.2L12 19l-1.9-5.8L4 11l6.1-2.2L12 3Z" />
        <path d="m19 14 1 3 3 1-3 1-1 3-1-3-3-1 3-1 1-3Z" />
      </>
    ),
    shield: (
      <path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z" />
    ),
    refresh: (
      <>
        <path d="M20 7v5h-5" />
        <path d="M4 17v-5h5" />
        <path d="M5.6 9a7 7 0 0 1 11.5-2L20 12M4 12l2.9 5a7 7 0 0 0 11.5-2" />
      </>
    ),
    file: (
      <>
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z" />
        <path d="M14 2v6h6M8 13h8M8 17h8" />
      </>
    ),
  };

  return <svg {...common}>{paths[name] || paths.image}</svg>;
}

// --------------------------------------------------
// IMAGE DECODING
// --------------------------------------------------

async function getImageData(file) {
  const extension = getExtension(file.name);

  // TIFF support
  if (extension === "tif" || extension === "tiff") {
    const buffer = await file.arrayBuffer();
    const ifds = UTIF.decode(buffer);

    if (!ifds || !ifds.length) {
      throw new Error("Unable to read TIFF image.");
    }

    UTIF.decodeImage(buffer, ifds[0]);

    const width = ifds[0].width;
    const height = ifds[0].height;
    const rgba = UTIF.toRGBA8(ifds[0]);

    return new ImageData(
      new Uint8ClampedArray(rgba),
      width,
      height
    );
  }

  // Native browser decoding for other formats
  let bitmap;

  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new Error(
      `Your browser could not decode this ${extension.toUpperCase()} image.`
    );
  }

  try {
    const canvas = document.createElement("canvas");
    canvas.width = bitmap.width;
    canvas.height = bitmap.height;

    const context = canvas.getContext("2d", {
      willReadFrequently: true,
    });

    if (!context) {
      throw new Error("Could not create image canvas.");
    }

    context.drawImage(bitmap, 0, 0);

    return context.getImageData(
      0,
      0,
      canvas.width,
      canvas.height
    );
  } finally {
    bitmap.close();
  }
}

// --------------------------------------------------
// IMAGE PREVIEW
// --------------------------------------------------

async function createPreview(file) {
  const extension = getExtension(file.name);

  if (extension === "tif" || extension === "tiff") {
    const imageData = await getImageData(file);

    const canvas = document.createElement("canvas");
    canvas.width = imageData.width;
    canvas.height = imageData.height;

    canvas.getContext("2d").putImageData(imageData, 0, 0);

    return canvas.toDataURL("image/png");
  }

  return URL.createObjectURL(file);
}

// --------------------------------------------------
// IMAGE ENCODING
// --------------------------------------------------

function encodeWebP(imageData, quality) {
  return new Promise((resolve, reject) => {
    const canvas = document.createElement("canvas");

    canvas.width = imageData.width;
    canvas.height = imageData.height;

    const context = canvas.getContext("2d");

    context.putImageData(imageData, 0, 0);

    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error("WebP encoding failed."));
          return;
        }

        if (blob.type !== "image/webp") {
          reject(
            new Error("Your browser does not support WebP encoding.")
          );
          return;
        }

        resolve(blob);
      },
      "image/webp",
      quality / 100
    );
  });
}

async function encodeAVIF(imageData, quality) {
  // Real AVIF encoding using WebAssembly
  const { encode } = await import("@jsquash/avif");

  const result = await encode(imageData, {
    quality,
    speed: 6,
  });

  return new Blob([result], {
    type: "image/avif",
  });
}

// --------------------------------------------------
// DOWNLOAD
// --------------------------------------------------

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);

  const link = document.createElement("a");
  link.href = url;
  link.download = filename;

  document.body.appendChild(link);
  link.click();
  link.remove();

  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

// --------------------------------------------------
// MAIN PAGE
// --------------------------------------------------

export default function Home() {
  const [files, setFiles] = useState([]);
  const [format, setFormat] = useState("webp");
  const [quality, setQuality] = useState(82);
  const [isDark, setIsDark] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [isConverting, setIsConverting] = useState(false);
  const [zipLoading, setZipLoading] = useState(false);
  const [currentYear, setCurrentYear] = useState(null);
  const [message, setMessage] = useState("");

  const inputRef = useRef(null);
  const filesRef = useRef([]);

  useEffect(() => {
    setCurrentYear(new Date().getFullYear());
  }, []);

  useEffect(() => {
    filesRef.current = files;
  }, [files]);

  // Clean up URLs only when the component unmounts
  useEffect(() => {
    return () => {
      filesRef.current.forEach((item) => {
        if (item.preview?.startsWith("blob:")) {
          URL.revokeObjectURL(item.preview);
        }

        if (item.outputUrl) {
          URL.revokeObjectURL(item.outputUrl);
        }
      });
    };
  }, []);

  const convertedFiles = files.filter(
    (file) => file.status === "done" && file.outputBlob
  );

  const totalOriginal = files.reduce(
    (sum, file) => sum + file.file.size,
    0
  );

  const totalConverted = convertedFiles.reduce(
    (sum, file) => sum + file.outputBlob.size,
    0
  );

  const savedBytes = totalOriginal - totalConverted;

  const savedPercentage =
    totalOriginal > 0
      ? Math.round((savedBytes / totalOriginal) * 100)
      : 0;

  // ------------------------------------------------
  // ADD FILES
  // ------------------------------------------------

  async function addFiles(fileList) {
    const selected = Array.from(fileList);

    const valid = selected.filter((file) => {
      const extension = getExtension(file.name);
      return ACCEPTED_FORMATS.includes(extension);
    });

    if (!valid.length) {
      setMessage("Please select a supported image format.");
      return;
    }

    const newItems = [];

    for (const file of valid) {
      try {
        const preview = await createPreview(file);

        newItems.push({
          id: `${Date.now()}-${Math.random()}`,
          file,
          preview,
          status: "pending",
          outputBlob: null,
          outputUrl: null,
          outputName: null,
          error: null,
        });
      } catch (error) {
        newItems.push({
          id: `${Date.now()}-${Math.random()}`,
          file,
          preview: "",
          status: "error",
          outputBlob: null,
          outputUrl: null,
          outputName: null,
          error: error.message,
        });
      }
    }

    setFiles((previous) => [...previous, ...newItems]);
    setMessage("");

    if (selected.length > valid.length) {
      setMessage("Some unsupported files were skipped.");
    }
  }

  function removeFile(id) {
    setFiles((previous) => {
      const item = previous.find((file) => file.id === id);

      if (item?.preview?.startsWith("blob:")) {
        URL.revokeObjectURL(item.preview);
      }

      if (item?.outputUrl) {
        URL.revokeObjectURL(item.outputUrl);
      }

      return previous.filter((file) => file.id !== id);
    });
  }

  function clearFiles() {
    files.forEach((item) => {
      if (item.preview?.startsWith("blob:")) {
        URL.revokeObjectURL(item.preview);
      }

      if (item.outputUrl) {
        URL.revokeObjectURL(item.outputUrl);
      }
    });

    setFiles([]);
    setMessage("");
  }

  // ------------------------------------------------
  // CONVERT ALL IMAGES
  // ------------------------------------------------

  async function convertImages() {
    if (!files.length || isConverting) return;

    setIsConverting(true);
    setMessage("");

    for (const item of files) {

      setFiles((previous) =>
        previous.map((file) =>
          file.id === item.id
            ? { ...file, status: "converting", error: null }
            : file
        )
      );

      try {
        const imageData = await getImageData(item.file);

        let blob;

        if (format === "webp") {
          blob = await encodeWebP(imageData, quality);
        } else {
          blob = await encodeAVIF(imageData, quality);
        }

        const outputUrl = URL.createObjectURL(blob);

        const outputName = getOutputName(item.file.name, format);

        setFiles((previous) =>
          previous.map((file) => {
            if (file.id !== item.id) return file;

            if (file.outputUrl) {
              URL.revokeObjectURL(file.outputUrl);
            }

            return {
              ...file,
              status: "done",
              outputBlob: blob,
              outputUrl,
              outputName,
              width: imageData.width,
              height: imageData.height,
              error: null,
            };
          })
        );
      } catch (error) {
        setFiles((previous) =>
          previous.map((file) =>
            file.id === item.id
              ? {
                  ...file,
                  status: "error",
                  error: error.message || "Conversion failed.",
                }
              : file
          )
        );
      }
    }

    setIsConverting(false);
  }

  // ------------------------------------------------
  // DOWNLOAD SINGLE IMAGE
  // ------------------------------------------------

  function downloadSingle(item) {
    if (!item.outputBlob) return;

    downloadBlob(item.outputBlob, item.outputName);
  }

  // ------------------------------------------------
  // DOWNLOAD ZIP
  // ------------------------------------------------

  async function downloadZip() {
    if (!convertedFiles.length || zipLoading) return;

    setZipLoading(true);

    try {
      const zip = new JSZip();

      convertedFiles.forEach((item) => {
        zip.file(item.outputName, item.outputBlob);
      });

      const blob = await zip.generateAsync({
        type: "blob",
        compression: "DEFLATE",
        compressionOptions: {
          level: 6,
        },
      });

      downloadBlob(blob, `imageforge-${format}-images.zip`);
    } catch {
      setMessage("Unable to create ZIP file.");
    } finally {
      setZipLoading(false);
    }
  }

  // ------------------------------------------------
  // UI
  // ------------------------------------------------

  const theme = isDark
    ? "bg-[#0b0b12] text-white"
    : "bg-[#f6f7fb] text-slate-900";

  const card = isDark
    ? "bg-[#14141f] border-gray-800"
    : "bg-white border-slate-200";

  const muted = isDark
    ? "text-gray-400"
    : "text-slate-500";

  const button =
    "inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-purple-600 px-5 py-3 font-semibold text-white shadow-lg shadow-violet-500/20 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50";

  return (
    <main className={`${theme} min-h-screen transition-colors duration-300`}>
      {/* HEADER */}
      <header
        className={`sticky top-0 z-40 border-b backdrop-blur-xl ${
          isDark
            ? "border-gray-800 bg-[#0b0b12]/90"
            : "border-slate-200 bg-white/90"
        }`}
      >
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4">
          <a href="#" className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-purple-700 text-white shadow-lg">
              <Icon name="image" size={23} />
            </div>

            <div>
              <h1 className="text-xl font-extrabold tracking-tight">
                ImageForge<span className="text-violet-500">.</span>
              </h1>
              <p className={`text-[9px] font-semibold uppercase tracking-[2px] ${muted}`}>
                Image Converter
              </p>
            </div>
          </a>

          <nav className="hidden items-center gap-8 text-sm font-semibold md:flex">
            <a href="#converter" className="transition hover:text-violet-500">
              Converter
            </a>
            <a href="#features" className="transition hover:text-violet-500">
              Features
            </a>
            <a href="#privacy" className="transition hover:text-violet-500">
              Privacy
            </a>
          </nav>

          <div className="flex items-center gap-3">
            <button
              onClick={() => setIsDark(!isDark)}
              aria-label="Toggle theme"
              className={`rounded-xl border p-2.5 transition hover:border-violet-500 ${
                isDark ? "border-gray-700" : "border-slate-200"
              }`}
            >
              <Icon name={isDark ? "sun" : "moon"} />
            </button>

            <a
              href="https://github.com/awais4212"
              target="_blank"
              rel="noreferrer"
              className={`hidden items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold sm:flex ${
                isDark
                  ? "bg-white text-slate-900"
                  : "bg-slate-900 text-white"
              }`}
            >
              <Icon name="github" size={17} />
              GitHub
            </a>
          </div>
        </div>
      </header>

      {/* MAIN */}
      <div id="converter" className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <div className="mx-auto max-w-5xl">
          {/* INTRO */}
          <div className="mb-9 text-center">
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-4 py-2 text-xs font-bold text-emerald-500">
              <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-500" />
              100% LOCAL PROCESSING
            </div>

            <h2 className="text-3xl font-black tracking-tight sm:text-5xl">
              Convert images.
              <span className="block bg-gradient-to-r from-violet-500 to-purple-500 bg-clip-text text-transparent">
                Keep quality. Save space.
              </span>
            </h2>

            <p className={`mx-auto mt-4 max-w-xl text-sm sm:text-base ${muted}`}>
              Convert JPG, PNG, JPEG, GIF, BMP, TIFF and more into
              optimized WebP or AVIF images. Free, private and easy.
            </p>
          </div>

          {/* CONVERTER PANEL */}
          <div className={`overflow-hidden rounded-3xl border shadow-xl ${
            isDark ? "shadow-black/20" : "shadow-slate-200/70"
          }`}>
            <div className="grid md:grid-cols-2">
              {/* UPLOAD */}
              <section className={`p-6 sm:p-8 ${card} border-b md:border-b-0 md:border-r`}>
                <div className="mb-6 flex items-center justify-between">
                  <div>
                    <h3 className="text-lg font-extrabold">
                      Upload your images
                    </h3>
                    <p className={`mt-1 text-sm ${muted}`}>
                      Select multiple images for batch conversion
                    </p>
                  </div>

                  <span className="rounded-lg bg-emerald-500/10 px-3 py-2 text-[9px] font-extrabold tracking-wide text-emerald-500">
                    LOCAL
                  </span>
                </div>

                <div
                  onDragOver={(event) => {
                    event.preventDefault();
                    setIsDragging(true);
                  }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={(event) => {
                    event.preventDefault();
                    setIsDragging(false);
                    addFiles(event.dataTransfer.files);
                  }}
                  onClick={() => inputRef.current?.click()}
                  className={`flex min-h-[275px] cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed p-7 text-center transition ${
                    isDragging
                      ? "border-violet-500 bg-violet-500/10"
                      : isDark
                        ? "border-gray-700 bg-[#191925] hover:border-violet-500"
                        : "border-violet-200 bg-slate-50 hover:border-violet-500 hover:bg-violet-50"
                  }`}
                >
                  <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-violet-500/15 text-violet-500">
                    <Icon name="upload" size={30} />
                  </div>

                  <h4 className="text-lg font-extrabold">
                    Drop your images here
                  </h4>

                  <p className={`mt-2 text-sm ${muted}`}>
                    or click to browse your device
                  </p>

                  <button
                    type="button"
                    onClick={(event) => {
                      event.stopPropagation();
                      inputRef.current?.click();
                    }}
                    className={`${button} mt-6`}
                  >
                    Select Images
                  </button>

                  <p className={`mt-5 text-xs ${muted}`}>
                    JPG · JPEG · PNG · WebP · AVIF · GIF · BMP · TIFF
                  </p>
                  <p className={`mt-1 text-[10px] ${muted}`}>
                    Multiple images supported
                  </p>

                  <input
                    ref={inputRef}
                    type="file"
                    multiple
                    accept=".jpg,.jpeg,.png,.webp,.avif,.gif,.bmp,.tif,.tiff,image/*"
                    className="hidden"
                    onChange={(event) => {
                      addFiles(event.target.files);
                      event.target.value = "";
                    }}
                  />
                </div>

                {/* SELECTED IMAGES */}
                <div className="mt-7">
                  <div className="mb-4 flex items-center justify-between">
                    <h3 className="font-extrabold">
                      Selected Images ({files.length})
                    </h3>

                    {files.length > 0 && (
                      <button
                        onClick={clearFiles}
                        disabled={isConverting}
                        className="text-xs font-bold text-red-500 hover:text-red-400 disabled:opacity-50"
                      >
                        Clear all
                      </button>
                    )}
                  </div>

                  {files.length === 0 ? (
                    <div className={`rounded-xl border border-dashed p-6 text-center ${isDark ? "border-gray-700" : "border-slate-200"}`}>
                      <Icon name="image" size={27} className={`mx-auto ${muted}`} />
                      <p className={`mt-2 text-sm ${muted}`}>
                        Your selected images will appear here.
                      </p>
                    </div>
                  ) : (
                    <div className="max-h-[390px] space-y-3 overflow-y-auto pr-1">
                      {files.map((item) => (
                        <div
                          key={item.id}
                          className={`flex items-center gap-3 rounded-xl border p-3 ${
                            isDark
                              ? "border-gray-800 bg-[#191925]"
                              : "border-slate-100 bg-slate-50"
                          }`}
                        >
                          <div className="h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-gray-200">
                            {item.preview ? (
                              <img
                                src={item.preview}
                                alt={item.file.name}
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <div className="flex h-full items-center justify-center text-gray-500">
                                <Icon name="file" />
                              </div>
                            )}
                          </div>

                          <div className="min-w-0 flex-1">
                            <p className="truncate text-xs font-bold">
                              {item.file.name}
                            </p>
                            <p className={`mt-1 text-[10px] ${muted}`}>
                              {formatBytes(item.file.size)}
                            </p>

                            {item.status === "done" && (
                              <p className="mt-1 text-[10px] font-bold text-emerald-500">
                                ✓ Converted · {formatBytes(item.outputBlob.size)}
                              </p>
                            )}

                            {item.status === "converting" && (
                              <p className="mt-1 text-[10px] font-bold text-violet-500">
                                Converting...
                              </p>
                            )}

                            {item.status === "error" && (
                              <p className="mt-1 truncate text-[10px] font-semibold text-red-500" title={item.error}>
                                {item.error}
                              </p>
                            )}
                          </div>

                          {item.status === "done" && (
                            <button
                              onClick={() => downloadSingle(item)}
                              title="Download image"
                              className="rounded-lg bg-violet-500/10 p-2.5 text-violet-500 transition hover:bg-violet-500 hover:text-white"
                            >
                              <Icon name="download" size={18} />
                            </button>
                          )}

                          <button
                            onClick={() => removeFile(item.id)}
                            disabled={isConverting}
                            title="Remove image"
                            className={`p-1.5 ${muted} hover:text-red-500 disabled:opacity-40`}
                          >
                            <Icon name="close" size={17} />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </section>

              {/* SETTINGS */}
              <section className={`p-6 sm:p-8 ${isDark ? "bg-[#11111b]" : "bg-slate-50/80"}`}>
                <div className="mb-8">
                  <h3 className="text-lg font-extrabold">
                    Conversion Settings
                  </h3>
                  <p className={`mt-1 text-sm ${muted}`}>
                    Customize your output quality
                  </p>
                </div>

                {/* FORMAT */}
                <div>
                  <label className="mb-3 block text-sm font-bold">
                    Output Format
                  </label>

                  <div className="grid grid-cols-2 gap-3">
                    {[
                      {
                        value: "webp",
                        title: "WEBP",
                        description: "Best compatibility",
                        recommended: true,
                      },
                      {
                        value: "avif",
                        title: "AVIF",
                        description: "Advanced compression",
                        recommended: false,
                      },
                    ].map((item) => (
                      <button
                        key={item.value}
                        onClick={() => setFormat(item.value)}
                        disabled={isConverting}
                        className={`rounded-2xl border-2 p-4 text-left transition ${
                          format === item.value
                            ? "border-violet-500 bg-violet-500/10"
                            : isDark
                              ? "border-gray-700 bg-[#191925]"
                              : "border-slate-200 bg-white"
                        }`}
                      >
                        <h4 className="text-xl font-black">
                          {item.title}
                        </h4>
                        <p className={`mt-1 text-xs ${muted}`}>
                          {item.description}
                        </p>
                        {item.recommended && (
                          <span className="mt-3 inline-block rounded-full bg-emerald-500/10 px-2.5 py-1 text-[9px] font-bold text-emerald-500">
                            RECOMMENDED
                          </span>
                        )}
                      </button>
                    ))}
                  </div>
                </div>

                {/* QUALITY */}
                <div className="mt-8">
                  <div className="mb-4 flex items-center justify-between">
                    <label className="text-sm font-bold">
                      Compression Quality
                    </label>

                    <span className="rounded-lg bg-violet-500/10 px-3 py-1.5 text-sm font-extrabold text-violet-500">
                      {quality}%
                    </span>
                  </div>

                  <input
                    type="range"
                    min="10"
                    max="100"
                    value={quality}
                    disabled={isConverting}
                    onChange={(event) => setQuality(Number(event.target.value))}
                    className="w-full cursor-pointer accent-violet-600"
                  />

                  <div className={`mt-2 flex justify-between text-xs ${muted}`}>
                    <span>Smaller file</span>
                    <span>Higher quality</span>
                  </div>

                  <p className={`mt-5 text-xs leading-6 ${muted}`}>
                    Higher quality generally produces larger files.
                    Results depend on the original image.
                  </p>
                </div>

                {/* CONVERT BUTTON */}
                <button
                  onClick={convertImages}
                  disabled={!files.length || isConverting}
                  className={`${button} mt-8 w-full py-4`}
                >
                  {isConverting ? (
                    <>
                      <Icon name="refresh" className="animate-spin" />
                      Converting...
                    </>
                  ) : (
                    <>
                      <Icon name="sparkles" />
                      Convert Images to {format.toUpperCase()}
                    </>
                  )}
                </button>

                <p className={`mt-4 flex items-center justify-center gap-2 text-xs ${muted}`}>
                  <Icon name="shield" size={15} />
                  Your images never leave your device.
                </p>

                {message && (
                  <p className="mt-4 text-center text-xs font-semibold text-amber-500">
                    {message}
                  </p>
                )}
              </section>
            </div>

            {/* RESULTS */}
            {files.some((file) => file.status === "done") && (
              <section className={`border-t p-6 sm:p-8 ${
                isDark
                  ? "border-gray-800 bg-[#14141f]"
                  : "border-slate-200 bg-white"
              }`}>
                <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
                  <div>
                    <div className="flex items-center gap-3">
                      <span className="flex h-9 w-9 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-500">
                        <Icon name="check" />
                      </span>
                      <h3 className="text-xl font-extrabold">
                        Conversion Results
                      </h3>
                    </div>

                    <p className={`mt-2 text-sm ${muted}`}>
                      {convertedFiles.length} of {files.length} images converted successfully.
                    </p>
                  </div>

                  <button
                    onClick={downloadZip}
                    disabled={!convertedFiles.length || zipLoading}
                    className={`${button} bg-slate-900 from-slate-900 to-slate-800 shadow-none`}
                  >
                    <Icon name="download" />
                    {zipLoading ? "Preparing ZIP..." : "Download All ZIP"}
                  </button>
                </div>

                {/* STATS */}
                <div className="mt-8 grid gap-4 sm:grid-cols-3">
                  <div className={`rounded-2xl border p-5 ${isDark ? "border-gray-800 bg-[#191925]" : "border-slate-100 bg-slate-50"}`}>
                    <p className={`text-xs font-semibold ${muted}`}>
                      Original Size
                    </p>
                    <h4 className="mt-2 text-2xl font-black">
                      {formatBytes(totalOriginal)}
                    </h4>
                  </div>

                  <div className={`rounded-2xl border p-5 ${isDark ? "border-gray-800 bg-[#191925]" : "border-slate-100 bg-slate-50"}`}>
                    <p className={`text-xs font-semibold ${muted}`}>
                      Converted Size
                    </p>
                    <h4 className="mt-2 text-2xl font-black">
                      {formatBytes(totalConverted)}
                    </h4>
                  </div>

                  <div className={`rounded-2xl border p-5 ${
                    savedBytes >= 0
                      ? "border-emerald-500/20 bg-emerald-500/5"
                      : "border-amber-500/20 bg-amber-500/5"
                  }`}>
                    <p className="text-xs font-semibold text-emerald-500">
                      Size Difference
                    </p>
                    <h4 className={`mt-2 text-2xl font-black ${
                      savedBytes >= 0 ? "text-emerald-500" : "text-amber-500"
                    }`}>
                      {savedPercentage}%
                    </h4>
                    <p className={`mt-1 text-xs ${muted}`}>
                      {savedBytes >= 0
                        ? `Saved ${formatBytes(savedBytes)}`
                        : `Larger by ${formatBytes(Math.abs(savedBytes))}`}
                    </p>
                  </div>
                </div>

                {/* INDIVIDUAL DOWNLOADS */}
                <div className="mt-8">
                  <h4 className="mb-4 font-extrabold">
                    Download Individual Images
                  </h4>

                  <div className="space-y-3">
                    {convertedFiles.map((item) => (
                      <div
                        key={item.id}
                        className={`flex items-center gap-3 rounded-xl border p-3 ${
                          isDark
                            ? "border-gray-800 bg-[#191925]"
                            : "border-slate-100 bg-slate-50"
                        }`}
                      >
                        <img
                          src={item.outputUrl}
                          alt={item.outputName}
                          className="h-12 w-12 rounded-lg object-cover"
                        />

                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-bold">
                            {item.outputName}
                          </p>
                          <p className={`mt-1 text-xs ${muted}`}>
                            {formatBytes(item.file.size)} → {formatBytes(item.outputBlob.size)}
                          </p>
                        </div>

                        <button
                          onClick={() => downloadSingle(item)}
                          className="rounded-xl bg-violet-500/10 p-3 text-violet-500 transition hover:bg-violet-500 hover:text-white"
                          title="Download this image"
                        >
                          <Icon name="download" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </section>
            )}
          </div>

          {/* FEATURES */}
          <section id="features" className="py-20">
            <div className="mb-10 text-center">
              <h2 className="text-3xl font-black">
                Why choose ImageForge?
              </h2>
              <p className={`mt-3 text-sm ${muted}`}>
                Everything you need for simple and fast image conversion.
              </p>
            </div>

            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {[
                {
                  icon: "sparkles",
                  title: "Batch Conversion",
                  description: "Convert multiple images in one go and save time.",
                },
                {
                  icon: "shield",
                  title: "100% Private",
                  description: "Your images are processed locally in your browser.",
                },
                {
                  icon: "image",
                  title: "Modern Formats",
                  description: "Convert images into WebP and AVIF formats.",
                },
                {
                  icon: "download",
                  title: "Easy Downloads",
                  description: "Download individual images or all images as ZIP.",
                },
                {
                  icon: "refresh",
                  title: "Quality Control",
                  description: "Adjust compression quality according to your needs.",
                },
                {
                  icon: "file",
                  title: "Multiple Inputs",
                  description: "Support for JPG, PNG, GIF, BMP, TIFF and more.",
                },
              ].map((feature) => (
                <div
                  key={feature.title}
                  className={`rounded-2xl border p-6 transition hover:-translate-y-1 hover:border-violet-500 ${
                    isDark ? "border-gray-800 bg-[#14141f]" : "border-slate-200 bg-white"
                  }`}
                >
                  <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-xl bg-violet-500/10 text-violet-500">
                    <Icon name={feature.icon} size={24} />
                  </div>
                  <h3 className="font-extrabold">{feature.title}</h3>
                  <p className={`mt-2 text-sm leading-6 ${muted}`}>
                    {feature.description}
                  </p>
                </div>
              ))}
            </div>
          </section>

          {/* PRIVACY */}
          <section
            id="privacy"
            className={`rounded-3xl border p-8 text-center sm:p-12 ${
              isDark
                ? "border-gray-800 bg-[#14141f]"
                : "border-violet-100 bg-white"
            }`}
          >
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-500/10 text-emerald-500">
              <Icon name="shield" size={32} />
            </div>

            <h2 className="mt-5 text-2xl font-black">
              Your privacy matters.
            </h2>

            <p className={`mx-auto mt-3 max-w-xl text-sm leading-7 ${muted}`}>
              ImageForge processes your images directly in your browser.
              Your images are not uploaded to our servers. You stay in
              control of your files.
            </p>
          </section>
        </div>
      </div>

      {/* FOOTER */}
      <footer
        className={`border-t ${
          isDark
            ? "border-gray-800 bg-[#101019]"
            : "border-slate-200 bg-white"
        }`}
      >
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-5 px-5 py-8 sm:flex-row">
          <div>
            <h3 className="text-lg font-black">
              ImageForge<span className="text-violet-500">.</span>
            </h3>
            <p className={`mt-1 text-xs ${muted}`}>
              Free image conversion, made simple.
            </p>
          </div>

          <div className="flex flex-col items-center gap-3 sm:items-end">
            <a
              href="https://github.com/awais4212"
              target="_blank"
              rel="noreferrer"
              className={`flex items-center gap-2 text-sm font-bold transition hover:text-violet-500 ${muted}`}
            >
              <Icon name="github" size={18} />
              github.com/awais4212
            </a>

            <p className={`text-xs ${muted}`}>
              © {currentYear ?? "2026"} ImageForge. Open source and free to use.
            </p>

            <p className={`text-xs ${muted}`}>
              Made with <span className="text-red-500">♥</span> for users by{" "}
              <a
                href="https://github.com/awais4212"
                target="_blank"
                rel="noreferrer"
                className="font-bold text-violet-500 hover:underline"
              >
                Awais
              </a>
            </p>
          </div>
        </div>
      </footer>
    </main>
  );
}
