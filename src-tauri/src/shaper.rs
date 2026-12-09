use rustybuzz::ttf_parser::{GlyphId, OutlineBuilder};
use rustybuzz::{Direction, Face, UnicodeBuffer};
use serde::Serialize;
use std::fmt::Write;
use std::sync::OnceLock;

const DEFAULT_FONT_PATH: &str = "fonts/NotoNastaliqUrdu-Regular.ttf";
static FONT_CACHE: OnceLock<Vec<u8>> = OnceLock::new();

#[derive(Debug, Clone, Serialize)]
pub struct GlyphPath {
    pub path_d: String,
    pub x_offset: i32,
    pub y_offset: i32,
    pub x_advance: i32,
    pub y_advance: i32,
    pub cluster: u32,
    pub units_per_em: u16,
}

struct SvgPathBuilder {
    path: String,
}

impl SvgPathBuilder {
    fn new() -> Self {
        Self { path: String::with_capacity(128) }
    }
}

impl OutlineBuilder for SvgPathBuilder {
    fn move_to(&mut self, x: f32, y: f32) { let _ = write!(self.path, "M{:.2} {:.2} ", x, y); }
    fn line_to(&mut self, x: f32, y: f32) { let _ = write!(self.path, "L{:.2} {:.2} ", x, y); }
    fn quad_to(&mut self, x1: f32, y1: f32, x: f32, y: f32) { let _ = write!(self.path, "Q{:.2} {:.2} {:.2} {:.2} ", x1, y1, x, y); }
    fn curve_to(&mut self, x1: f32, y1: f32, x2: f32, y2: f32, x: f32, y: f32) { let _ = write!(self.path, "C{:.2} {:.2} {:.2} {:.2} {:.2} {:.2} ", x1, y1, x2, y2, x, y); }
    fn close(&mut self) { self.path.push_str("Z "); }
}

fn load_font_bytes() -> Result<&'static [u8], String> {
    if let Some(bytes) = FONT_CACHE.get() { return Ok(bytes.as_slice()); }
    let bytes = std::fs::read(DEFAULT_FONT_PATH).map_err(|e| format!("Could not read font: {}", e))?;
    let _ = FONT_CACHE.set(bytes);
    FONT_CACHE.get().map(|b| b.as_slice()).ok_or_else(|| "Failed to cache font".to_string())
}

pub fn shape_to_glyph_paths(text: &str) -> Result<Vec<GlyphPath>, String> {
    if text.is_empty() { return Ok(Vec::new()); }
    let font_bytes = load_font_bytes()?;
    let face = Face::from_slice(font_bytes, 0).ok_or_else(|| "Invalid font".to_string())?;
    let units_per_em = face.units_per_em() as u16;

    let mut buffer = UnicodeBuffer::new();
    buffer.push_str(text);
    buffer.set_direction(Direction::RightToLeft);
    buffer.set_script(rustybuzz::script::ARABIC);
    buffer.guess_segment_properties();

    let glyph_buffer = rustybuzz::shape(&face, &[], buffer);
    let infos = glyph_buffer.glyph_infos();
    let positions = glyph_buffer.glyph_positions();

    let mut glyphs = Vec::with_capacity(infos.len());
    for (info, pos) in infos.iter().zip(positions.iter()) {
        let mut builder = SvgPathBuilder::new();
        face.outline_glyph(GlyphId(info.glyph_id as u16), &mut builder);
        glyphs.push(GlyphPath {
            path_d: builder.path,
            x_offset: pos.x_offset,
            y_offset: pos.y_offset,
            x_advance: pos.x_advance,
            y_advance: pos.y_advance,
            cluster: info.cluster,
            units_per_em,
        });
    }
    Ok(glyphs)
}
