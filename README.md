# Tauri Canvas Nastaliq (Linux WebKitGTK Fix)

## The Problem
Tauri on Linux uses WebKitGTK. WebKitGTK has a critical bug (Bug 255972) where HTML `contentEditable` fails to shape complex scripts like Urdu Nastaliq. The letters disconnect and break.

## The Solution
This repository demonstrates how to bypass WebKitGTK entirely using a Canvas-based editor:
1. **Rust Backend:** Uses `rustybuzz` and `ttf-parser` to shape the text and extract SVG vector paths (`Path2D`) for every glyph.
2. **React Frontend:** Uses a hidden `<textarea>` for input, and draws the glyphs directly onto an HTML5 `<canvas>` using `ctx.fill(new Path2D(path_d))`.

This results in perfect, InPage-like Nastaliq rendering on Linux.

## Requirements
Add these to your Tauri `src-tauri/Cargo.toml`:
```toml
rustybuzz = "0.20.1"
ttf-parser = "0.25"
serde = { version = "1", features = ["derive"] }
