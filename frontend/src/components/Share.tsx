import { useEffect, useRef, useState } from "react";
import { go, get, set, tr, useApp } from "../store";

const sizes = [
  [1080, 1920],
  [1080, 1080],
  [1920, 1080],
];
function download(blob: Blob, name: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "melt-your-limits." + name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}
export default function Share() {
  const env = useApp((s) => s.env),
    thought = useApp((s) => s.thought);
  const [format, resize] = useState(1),
    [both, split] = useState(false),
    [include, consent] = useState(false),
    [busy, record] = useState(false);
  const [quote, write] = useState(
    tr("Now take the first step.", "अब पहला कदम उठाएँ।"),
  );
  const canvas = useRef<HTMLCanvasElement>(null);
  const [w, h] = sizes[format];
  useEffect(() => {
    const c = canvas.current!,
      ctx = c.getContext("2d")!,
      bg = new Image(),
      after = new Image(),
      ice = new Image();
    ice.src = "/textures/ice.webp";
    bg.src = "/textures/" + (env || "void") + ".webp";
    after.src = "/textures/2.webp";
    let frame = 0,
      alive = true;
    Promise.all([bg.decode(), after.decode(), ice.decode()]).then(() => {
      if (!alive) return;
      const start = performance.now();
      const stream = busy ? c.captureStream(24) : null;
      const recorder = stream ? new MediaRecorder(stream) : null;
      if (recorder) {
        const chunks: Blob[] = [];
        recorder.ondataavailable = (e) => chunks.push(e.data);
        recorder.onstop = () => {
          if (alive) {
            download(
              new Blob(chunks, { type: recorder.mimeType }),
              recorder.mimeType.includes("mp4") ? "mp4" : "webm",
            );
            record(false);
          }
        };
        recorder.start();
      }
      function draw() {
        if (!alive) {
          if (recorder?.state === "recording") recorder.stop();
          stream?.getTracks().forEach((t) => t.stop());
          return;
        }
        const p = busy ? Math.min(1, (performance.now() - start) / 5000) : 0;
        if (busy) set({ progress: p });
        ctx.drawImage(bg, 0, 0, w, h);
        const gl = document.querySelector<HTMLCanvasElement>(".world canvas");
        if (gl) {
          const k = Math.min(w / gl.width, h / gl.height) * 1.18;
          ctx.drawImage(
            gl,
            (w - gl.width * k) / 2,
            h * 0.44 - (gl.height * k) / 2,
            gl.width * k,
            gl.height * k,
          );
        } else if (p < 1) {
          const size = Math.min(w, h) * 0.35;
          ctx.save();
          ctx.translate(w / 2, h * (0.44 + 0.25 * p));
          ctx.rotate(0.18 * (1 - p));
          ctx.scale(1 - p * 0.6, 1 - p);
          ctx.beginPath();
          ctx.roundRect(
            -size / 2,
            -size / 2,
            size,
            size,
            size * (0.08 + 0.4 * p),
          );
          ctx.clip();
          ctx.drawImage(ice, -size / 2, -size / 2, size, size);
          ctx.restore();
        }
        ctx.save();
        if (both && !busy) {
          ctx.beginPath();
          ctx.rect(w / 2, 0, w / 2, h);
          ctx.clip();
        } else ctx.globalAlpha = p * 0.76;
        ctx.drawImage(after, 0, 0, w, h);
        ctx.restore();
        const grad = ctx.createLinearGradient(0, h * 0.5, 0, h);
        grad.addColorStop(0, "transparent");
        grad.addColorStop(1, "#020713ef");
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, h);
        ctx.textAlign = "center";
        ctx.fillStyle = "#ebfaff";
        ctx.font = "700 32px sans-serif";
        ctx.fillText("M E L T   Y O U R   L I M I T S", w / 2, h * 0.11);
        if (include) ctx.fillText(thought, w / 2, h * 0.48, w * 0.78);
        ctx.font = "bold 72px sans-serif";
        ctx.fillText(quote, w / 2, h * 0.86, w * 0.87);
        if (p === 1) {
          recorder?.stop();
          stream?.getTracks().forEach((t) => t.stop());
        } else frame = requestAnimationFrame(draw);
      }
      draw();
    });
    return () => {
      alive = false;
      if (!busy) cancelAnimationFrame(frame);
      if (get().screen === "Share") set({ progress: 0 });
    };
  }, [busy, quote, w, h, both, env, thought, include]);
  return (
    <div className="panel">
      <h2>{tr("Create a card", "कार्ड बनाएँ")}</h2>
      <canvas
        ref={canvas}
        width={w}
        height={h}
        style={{ maxWidth: "100%", maxHeight: "33vh" }}
      />
      <fieldset className="w-full" disabled={busy}>
        <input
          aria-label="Quote"
          maxLength={75}
          value={quote}
          onChange={(e) => write(e.target.value)}
        />
        <div className="row">
          <select
            aria-label="Format"
            value={format}
            onChange={(e) => resize(+e.target.value)}
          >
            {sizes.map(([x, y], i) => (
              <option key={i} value={i}>
                {x} × {y}
              </option>
            ))}
          </select>
          <label style={{ width: "auto" }}>
            <input
              type="checkbox"
              checked={both}
              onChange={() => split(!both)}
            />{" "}
            {tr("Before & after", "पहले और बाद")}
          </label>
          <label style={{ width: "auto" }}>
            <input
              type="checkbox"
              checked={include}
              onChange={() => consent(!include)}
            />{" "}
            {tr("Include private thought", "निजी विचार शामिल करें")}
          </label>
        </div>
        <div className="row mt-5">
          <button
            className="primary"
            onClick={() =>
              canvas.current?.toBlob((b) => b && download(b, "png"))
            }
          >
            {tr("Save PNG", "चित्र सहेजें")}
          </button>
          {typeof MediaRecorder !== "undefined" &&
            typeof HTMLCanvasElement.prototype.captureStream === "function" && (
              <button className="secondary" onClick={() => record(true)}>
                {busy ? "…" : tr("Save melt video", "वीडियो सहेजें")}
              </button>
            )}
          <button onClick={() => go("Home")}>{tr("Finish", "समाप्त करें")}</button>
        </div>
      </fieldset>
    </div>
  );
}
