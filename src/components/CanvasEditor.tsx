import React, { useEffect, useRef, useState } from "react";
import { invoke } from "@tauri-apps/api/core";

interface GlyphPath {
  path_d: string;
  x_offset: number;
  y_offset: number;
  x_advance: number;
  y_advance: number;
  cluster: number;
  units_per_em: number;
}

interface CanvasEditorProps {
  fontSize?: number;
  width?: number;
  height?: number;
}

export const CanvasEditor: React.FC<CanvasEditorProps> = ({
  fontSize = 36, width = 800, height = 200,
}) => {
  const [text, setText] = useState("پاکستان زندہ باد");
  const [glyphs, setGlyphs] = useState<GlyphPath[]>([]);
  const [caretVisible, setCaretVisible] = useState(true);
  const [isFocused, setIsFocused] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    let isStale = false;
    invoke<GlyphPath[]>("get_shaped_glyph_paths", { text })
      .then((shapedGlyphs) => { if (!isStale) setGlyphs(shapedGlyphs); })
      .catch((err) => console.error("Failed to shape Urdu text:", err));
    return () => { isStale = true; };
  }, [text]);

  useEffect(() => {
    if (!isFocused) { setCaretVisible(false); return; }
    setCaretVisible(true);
    const timer = setInterval(() => setCaretVisible((prev) => !prev), 530);
    return () => clearInterval(timer);
  }, [isFocused, text]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);

    const paddingX = 24;
    const rightEdgeX = width - paddingX;
    const baselineY = height * 0.6;
    const unitsPerEm = glyphs[0]?.units_per_em ?? 2048;
    const scale = fontSize / unitsPerEm;
    const totalAdvancePx = glyphs.reduce((sum, g) => sum + g.x_advance * scale, 0);
    const startX = rightEdgeX - totalAdvancePx;

    ctx.fillStyle = "#111827";
    let penX = startX;

    for (const glyph of glyphs) {
      if (glyph.path_d.length > 0) {
        const drawX = penX + glyph.x_offset * scale;
        const drawY = baselineY - glyph.y_offset * scale;
        ctx.save();
        ctx.translate(drawX, drawY);
        ctx.scale(scale, -scale);
        ctx.fill(new Path2D(glyph.path_d));
        ctx.restore();
      }
      penX += glyph.x_advance * scale;
    }

    if (isFocused && caretVisible) {
      const caretX = text.length === 0 ? rightEdgeX : startX;
      ctx.strokeStyle = "#2563eb";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(caretX, baselineY - fontSize * 0.85);
      ctx.lineTo(caretX, baselineY + fontSize * 0.45);
      ctx.stroke();
    }
  }, [glyphs, text, caretVisible, isFocused, fontSize, width, height]);

  return (
    <div onClick={() => textareaRef.current?.focus()} style={{ position: "relative", width, height, border: `1px solid ${isFocused ? "#2563eb" : "#d1d5db"}`, borderRadius: 8, backgroundColor: "#ffffff", cursor: "text" }}>
      <textarea ref={textareaRef} value={text} dir="rtl" lang="ur" spellCheck={false} onChange={(e) => setText(e.target.value)} onFocus={() => setIsFocused(true)} onBlur={() => setIsFocused(false)} style={{ position: "absolute", opacity: 0, pointerEvents: "none", width: 1, height: 1 }} />
      <canvas ref={canvasRef} style={{ width, height, display: "block" }} />
    </div>
  );
};
