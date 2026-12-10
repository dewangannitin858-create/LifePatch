import { useRef, useState } from "react";
import { Camera, ImagePlus, Send, Sparkles, X } from "lucide-react";

const QUICK_TESTS = [
  "Dry my wet phone with a hairdryer?",
  "40g protein in ₹20",
  "Mix bleach and toilet cleaner for stains?",
  "Dinner with only kettle + 2 eggs",
];

async function compressImageToJpeg(file, maxDimension = 800, quality = 0.78) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not read image file"));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Invalid image format"));
      img.onload = () => {
        let { width, height } = img;
        if (width > maxDimension || height > maxDimension) {
          if (width >= height) {
            height = Math.round((height * maxDimension) / width);
            width = maxDimension;
          } else {
            width = Math.round((width * maxDimension) / height);
            height = maxDimension;
          }
        }
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, width, height);
        const dataUrl = canvas.toDataURL("image/jpeg", quality);
        const approxKb = Math.round((dataUrl.length * 3) / 4 / 1024);
        resolve({ dataUrl, width, height, approxKb });
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

export default function CameraInput({
  onSubmit,
  isLoading,
  mode,
  onModeChange,
}) {
  const [prompt, setPrompt] = useState("");
  const [imagePreview, setImagePreview] = useState(null);
  const [imageError, setImageError] = useState("");
  const cameraRef = useRef(null);
  const galleryRef = useRef(null);

  const handleFileChange = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setImageError("");
    try {
      const compressed = await compressImageToJpeg(file, 800, 0.78);
      setImagePreview(compressed);
    } catch {
      setImageError("Could not process that photo. Try a JPEG/PNG image.");
    }
  };

  const handleFormSubmit = (e) => {
    e.preventDefault();
    if (isLoading) return;
    const cleanPrompt = prompt.trim();
    if (!cleanPrompt && !imagePreview?.dataUrl) return;
    onSubmit({
      prompt: cleanPrompt,
      imageBase64: imagePreview?.dataUrl || "",
      mode,
    });
  };

  return (
    <form onSubmit={handleFormSubmit} className="space-y-3">
      {/* Mode Pills */}
      <div className="grid grid-cols-3 gap-2 rounded-2xl border border-slate-800 bg-slate-900/80 p-1.5">
        {[
          { id: "ai", label: "Honest Check" },
          { id: "fix", label: "Fix Repair" },
          { id: "cook", label: "Hostel Cook" },
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => onModeChange(item.id)}
            className={`min-h-[42px] rounded-xl px-2 text-xs font-semibold transition active:scale-95 ${
              mode === item.id
                ? "bg-emerald-500 text-slate-950 shadow-sm"
                : "text-slate-300 hover:bg-slate-800"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* Text Prompt */}
      <div className="rounded-2xl border border-slate-800 bg-[#121926] p-3 focus-within:border-emerald-500/70">
        <textarea
          rows={3}
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder={
            mode === "cook"
              ? "What ingredients & budget do you have? e.g. 2 eggs, leftover rice, ₹30..."
              : "Describe what's broken or ask an honest sanity check..."
          }
          className="w-full resize-none bg-transparent text-[15px] leading-relaxed text-slate-100 placeholder-slate-500 focus:outline-none"
        />

        {/* Image Preview */}
        {imagePreview && (
          <div className="relative mt-2 inline-flex items-center gap-3 rounded-xl border border-slate-700/80 bg-slate-900/90 p-2 pr-9">
            <img
              src={imagePreview.dataUrl}
              alt="Compressed upload preview"
              className="h-16 w-16 rounded-lg object-cover"
            />
            <div className="text-xs text-slate-300">
              <p className="font-semibold text-emerald-400">Ready to scan</p>
              <p className="text-slate-400">
                {imagePreview.width}×{imagePreview.height} • ~{imagePreview.approxKb} KB JPEG
              </p>
            </div>
            <button
              type="button"
              onClick={() => setImagePreview(null)}
              aria-label="Remove photo"
              className="absolute right-1.5 top-1.5 flex h-7 w-7 items-center justify-center rounded-full bg-slate-800 text-slate-300 hover:bg-rose-500/20 hover:text-rose-300"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {imageError && (
          <p className="mt-2 text-xs font-medium text-rose-400">{imageError}</p>
        )}

        {/* Hidden Inputs: Rear Camera & Gallery */}
        <input
          ref={cameraRef}
          type="file"
          accept="image/*"
          capture="environment"
          onChange={handleFileChange}
          className="hidden"
        />
        <input
          ref={galleryRef}
          type="file"
          accept="image/*"
          onChange={handleFileChange}
          className="hidden"
        />

        {/* Big Touch-Friendly Action Row */}
        <div className="mt-3 flex items-center gap-2">
          <button
            type="button"
            onClick={() => cameraRef.current?.click()}
            disabled={isLoading}
            className="flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-800/80 px-3 text-xs font-semibold text-slate-200 transition active:scale-95 disabled:opacity-50"
          >
            <Camera className="h-4 w-4 text-emerald-400" />
            <span>Camera</span>
          </button>

          <button
            type="button"
            onClick={() => galleryRef.current?.click()}
            disabled={isLoading}
            className="flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-800/80 px-3 text-xs font-semibold text-slate-200 transition active:scale-95 disabled:opacity-50"
          >
            <ImagePlus className="h-4 w-4 text-sky-400" />
            <span>Gallery</span>
          </button>

          <button
            type="submit"
            disabled={isLoading || (!prompt.trim() && !imagePreview)}
            className="flex min-h-[48px] flex-[1.3] items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 text-sm font-bold text-slate-950 shadow-lg shadow-emerald-500/20 transition active:scale-95 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Send className="h-4 w-4" />
            <span>{isLoading ? "Checking..." : "Get Verdict"}</span>
          </button>
        </div>
      </div>

      {/* Quick Anti-Yes-Man Test Chips */}
      <div className="space-y-1.5">
        <div className="flex items-center gap-1.5 px-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
          <Sparkles className="h-3.5 w-3.5 text-amber-400" />
          <span>Try testing Honest AI</span>
        </div>
        <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
          {QUICK_TESTS.map((sample) => (
            <button
              key={sample}
              type="button"
              disabled={isLoading}
              onClick={() => {
                setPrompt(sample);
                onSubmit({
                  prompt: sample,
                  imageBase64: imagePreview?.dataUrl || "",
                  mode,
                });
              }}
              className="shrink-0 rounded-full border border-slate-700/80 bg-slate-900/90 px-3.5 py-2 text-xs font-medium text-slate-200 transition hover:border-emerald-500/50 active:scale-95"
            >
              {sample}
            </button>
          ))}
        </div>
      </div>
    </form>
  );
}
