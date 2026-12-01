"""Secure Brand Guidelines PDF Extractor (Gemini 4 Multimodal PDF Vision + Smart Local pypdf Parser)."""

from __future__ import annotations

import base64
import io
import logging
import os
import re
import tempfile
import time
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

from fastapi import HTTPException
from pypdf import PdfReader

from .ai_providers import _extract_json_from_text
from .color_science import cielab_delta_e, hex_to_rgb, relative_luminance, rgb_to_hex
from .gemini_client import create_gemini_client, upload_developer_file
from .security import sanitize_error, validate_hex_color

logger = logging.getLogger("brandcraft.pdf")

MAX_PDF_BYTES = 25 * 1024 * 1024  # 25 MB
MAX_PAGES_LOCAL = 40

KNOWN_FONTS = [
    "Playfair Display",
    "Plus Jakarta Sans",
    "Space Grotesk",
    "Syne",
    "Bebas Neue",
    "Inter",
    "Quicksand",
    "JetBrains Mono",
    "Montserrat",
    "Poppins",
    "DM Sans",
    "Manrope",
    "Sora",
    "Roboto",
    "Lato",
    "Open Sans",
    "Helvetica Neue",
    "Helvetica",
    "Futura",
    "Avenir",
    "Proxima Nova",
    "Garamond",
    "Bodoni",
    "Didot",
    "Gotham",
    "Graphik",
    "Circular",
    "Source Sans",
    "Work Sans",
    "Lora",
    "Merriweather",
    "Cormorant Garamond",
    "Outfit",
    "Geist",
]

HEX_FIND_RE = re.compile(r"(?:#|HEX[:\s]+)([0-9A-Fa-f]{6})\b")
RGB_FIND_RE = re.compile(
    r"\bRGB\s*[:(]?\s*(\d{1,3})\s*[,/\s]+\s*(\d{1,3})\s*[,/\s]+\s*(\d{1,3})\s*\)?",
    re.IGNORECASE,
)


def validate_pdf_upload(content: bytes, original_filename: str) -> PdfReader:
    """
    Validates extension, size, PDF header magic bytes, and structural readability.
    TODO(security): Strip active PDF scripts/actions via CDR and run sandboxed antivirus scanning in multi-user deployments.
    """
    safe_name = os.path.basename(original_filename or "brand_guide.pdf")
    if not safe_name.lower().endswith(".pdf"):
        raise HTTPException(status_code=400, detail="Only .pdf Brand Guidelines documents are supported.")
    if not content or len(content) > MAX_PDF_BYTES:
        raise HTTPException(status_code=413, detail="PDF file is empty or exceeds the 25 MB safety limit.")
    if b"%PDF-" not in content[:32]:
        raise HTTPException(status_code=400, detail="File header does not match a valid PDF document.")

    try:
        reader = PdfReader(io.BytesIO(content), strict=False)
        if reader.is_encrypted:
            raise HTTPException(status_code=400, detail="Password-protected PDFs cannot be parsed. Please export an unlocked PDF.")
        if len(reader.pages) == 0:
            raise HTTPException(status_code=400, detail="PDF contains no readable pages.")
        return reader
    except HTTPException:
        raise
    except Exception:
        raise HTTPException(status_code=400, detail="Unable to parse PDF structure. Ensure the file is a valid PDF.")


def _extract_embedded_pdf_fonts(reader: PdfReader) -> List[str]:
    """Reads embedded PDF /Font /BaseFont names to uncover exact typefaces used in the brand book."""
    found: List[str] = []
    seen: set[str] = set()
    for page in reader.pages[:MAX_PAGES_LOCAL]:
        try:
            resources = page.get("/Resources")
            if not resources or "/Font" not in resources:
                continue
            fonts_dict = resources["/Font"].get_object()
            for _, fref in fonts_dict.items():
                fobj = fref.get_object()
                base_font = str(fobj.get("/BaseFont", ""))
                if not base_font:
                    continue
                cleaned = base_font.lstrip("/")
                # Strip 6-char subset tag e.g. ABCDEF+PlayfairDisplay-Bold
                if "+" in cleaned:
                    cleaned = cleaned.split("+", 1)[1]
                # Remove weight/style suffix
                family = re.split(r"[-,_]", cleaned)[0]
                # Split CamelCase e.g. PlayfairDisplay -> Playfair Display
                family = re.sub(r"(?<=[a-z])(?=[A-Z])", " ", family).strip()
                if family and len(family) >= 3 and family.lower() not in seen:
                    seen.add(family.lower())
                    found.append(family)
        except Exception:
            continue
    return found


def _extract_colors_with_context(text: str) -> Tuple[Dict[str, str], List[str]]:
    """Extracts HEX and RGB colors from PDF text and maps them into the 5-color brand hierarchy."""
    occurrences: List[Tuple[str, str]] = []  # (hex, context_lower)

    for m in HEX_FIND_RE.finditer(text):
        hx = f"#{m.group(1).upper()}"
        ctx = text[max(0, m.start() - 90): min(len(text), m.end() + 90)].lower()
        occurrences.append((hx, ctx))

    for m in RGB_FIND_RE.finditer(text):
        r, g, b = int(m.group(1)), int(m.group(2)), int(m.group(3))
        if 0 <= r <= 255 and 0 <= g <= 255 and 0 <= b <= 255:
            hx = rgb_to_hex((r, g, b))
            ctx = text[max(0, m.start() - 90): min(len(text), m.end() + 90)].lower()
            occurrences.append((hx, ctx))

    if not occurrences:
        return {}, []

    # Score frequency & role keywords
    counts: Dict[str, int] = {}
    role_scores: Dict[str, Dict[str, int]] = {}
    for hx, ctx in occurrences:
        counts[hx] = counts.get(hx, 0) + 1
        rs = role_scores.setdefault(hx, {"primary": 0, "secondary": 0, "accent": 0, "dark": 0, "light": 0})
        if any(k in ctx for k in ("primary", "main brand", "core color", "hero color", "brand color")):
            rs["primary"] += 3
        if any(k in ctx for k in ("secondary", "support", "complementary")):
            rs["secondary"] += 3
        if any(k in ctx for k in ("accent", "highlight", "cta", "action", "pop")):
            rs["accent"] += 3
        if any(k in ctx for k in ("dark", "black", "charcoal", "obsidian", "slate", "ink", "text")):
            rs["dark"] += 2
        if any(k in ctx for k in ("light", "white", "cream", "ivory", "alabaster", "canvas", "paper", "off-white")):
            rs["light"] += 2

    unique_hexes = sorted(counts.keys(), key=lambda h: counts[h], reverse=True)

    # Classify each swatch by saturation & luminance
    meta = {}
    for hx in unique_hexes:
        rgb = hex_to_rgb(hx)
        r, g, b = rgb[0] / 255.0, rgb[1] / 255.0, rgb[2] / 255.0
        mx, mn = max(r, g, b), min(r, g, b)
        sat = 0.0 if mx == 0 else (mx - mn) / mx
        lum = relative_luminance(rgb)
        meta[hx] = (rgb, sat, lum)

    assigned: Dict[str, str] = {}
    used: set[str] = set()

    def pick_best(role_key: str, predicate) -> Optional[str]:
        cands = [h for h in unique_hexes if h not in used and predicate(h)]
        if not cands:
            return None
        cands.sort(key=lambda h: (role_scores[h][role_key], counts[h]), reverse=True)
        return cands[0]

    # 1. Neutral Dark (low luminance)
    dark = pick_best("dark", lambda h: meta[h][2] < 0.14)
    if dark:
        assigned["neutralDarkHex"] = dark
        used.add(dark)

    # 2. Neutral Light (high luminance)
    light = pick_best("light", lambda h: meta[h][2] > 0.72)
    if light:
        assigned["neutralLightHex"] = light
        used.add(light)

    # 3. Primary (chromatic preferred)
    primary = pick_best("primary", lambda h: meta[h][1] >= 0.14 and 0.03 < meta[h][2] < 0.88) or pick_best("primary", lambda _h: True)
    if primary:
        assigned["primaryHex"] = primary
        used.add(primary)

    # 4. Secondary (distinct from primary)
    secondary = pick_best(
        "secondary",
        lambda h: (not primary or cielab_delta_e(meta[h][0], meta[primary][0]) > 14),
    ) or pick_best("secondary", lambda _h: True)
    if secondary:
        assigned["secondaryHex"] = secondary
        used.add(secondary)

    # 5. Accent (prefer higher saturation)
    accent = pick_best("accent", lambda h: meta[h][1] >= 0.2) or pick_best("accent", lambda _h: True)
    if accent:
        assigned["accentHex"] = accent
        used.add(accent)

    return assigned, unique_hexes[:10]


SECTION_LABEL_RE = re.compile(r"^[A-Z][A-Za-z0-9 &/\-]{1,34}:\s*")
KNOWN_SECTION_HEADINGS = {
    "color palette", "brand colors", "typography", "logo", "logo system",
    "logo guidelines", "imagery", "photography", "voice & tone", "voice and tone",
    "brand story", "mission", "core values", "brand values", "target audience",
    "unacceptable uses", "guardrails", "accessibility", "coexistence",
}


def _extract_snippet_near_keywords(lines: List[str], keywords: List[str], max_chars: int = 320) -> Optional[str]:
    """Finds a heading or labeled line matching brand guide keywords and cleanly stops at the next section/label."""
    for idx, line in enumerate(lines):
        low = line.lower()
        # Prefer matching the label prefix before ':' when present, or heading text
        label_part = low.split(":", 1)[0] if ":" in low else low
        if not any(k in label_part for k in keywords) and not (":" not in low and any(k in low for k in keywords)):
            continue

        collected: List[str] = []
        if ":" in line:
            after = line.split(":", 1)[1].strip()
            if len(after) >= 6:
                collected.append(after)
        elif len(line) > 55:
            collected.append(line.strip())

        for nxt in lines[idx + 1: idx + 6]:
            s = nxt.strip()
            if not s:
                if collected:
                    break
                continue
            s_low = s.lower().rstrip(":")
            # Stop cleanly at the next labeled field or section heading
            if collected and (
                SECTION_LABEL_RE.match(s)
                or s_low in KNOWN_SECTION_HEADINGS
                or (len(s) < 35 and s.isupper())
            ):
                break
            collected.append(s)
            if sum(len(x) for x in collected) >= max_chars:
                break

        joined = re.sub(r"\s+", " ", " ".join(collected)).strip()
        if len(joined) >= 10:
            return joined[:max_chars].rstrip(" ,;")
    return None


def _extract_local_pdf(reader: PdfReader, filename: str) -> Dict[str, Any]:
    """Deterministic local brand book extraction using pypdf text + embedded font inspection."""
    page_texts: List[str] = []
    for page in reader.pages[:MAX_PAGES_LOCAL]:
        try:
            txt = page.extract_text() or ""
            if txt.strip():
                page_texts.append(txt)
        except Exception:
            continue

    full_text = "\n".join(page_texts)
    lines = [re.sub(r"\s+", " ", ln).strip() for ln in full_text.splitlines() if ln.strip()]

    colors_map, swatches = _extract_colors_with_context(full_text)

    # Fonts: combine text mentions + embedded PDF font descriptors
    text_fonts: List[str] = []
    low_text = full_text.lower()
    for kf in KNOWN_FONTS:
        if re.search(rf"\b{re.escape(kf.lower())}\b", low_text):
            text_fonts.append(kf)

    embedded_fonts = _extract_embedded_pdf_fonts(reader)
    all_fonts = list(dict.fromkeys(text_fonts + embedded_fonts))

    # Brand Name: PDF metadata title -> first clean non-generic cover line -> filename
    meta_title = ""
    try:
        if reader.metadata and reader.metadata.title:
            meta_title = str(reader.metadata.title).strip()
    except Exception:
        pass

    brand_name = ""
    if meta_title and len(meta_title) <= 60 and not meta_title.lower().startswith(("microsoft", "adobe", "untitled", "slide")):
        brand_name = re.sub(r"\b(brand\s+guidelines?|style\s+guide|brand\s+book|identity\s+guide)\b", "", meta_title, flags=re.IGNORECASE).strip(" -–—|:")
    if not brand_name:
        for ln in lines[:8]:
            if 2 <= len(ln) <= 50 and not re.search(r"(table of contents|page \d|confidential|version \d|\d{4})", ln, re.IGNORECASE):
                cleaned = re.sub(r"\b(brand\s+guidelines?|style\s+guide|brand\s+book|identity\s+guide)\b", "", ln, flags=re.IGNORECASE).strip(" -–—|:")
                if len(cleaned) >= 2:
                    brand_name = cleaned
                    break
    if not brand_name:
        stem = os.path.splitext(os.path.basename(filename))[0]
        brand_name = re.sub(r"[_\-]+", " ", stem).strip().title()[:50] or "Imported Brand"

    palette_patch: Dict[str, Any] = {}
    palette_patch.update(colors_map)
    if len(all_fonts) >= 1:
        palette_patch["primaryFont"] = all_fonts[0]
    if len(all_fonts) >= 2:
        palette_patch["secondaryFont"] = all_fonts[1]

    clear_space = _extract_snippet_near_keywords(
        lines, ["clear space", "exclusion zone", "safe space", "minimum size", "logo margin", "logo usage"]
    )
    if clear_space:
        palette_patch["logoClearSpaceRule"] = clear_space

    imagery = _extract_snippet_near_keywords(
        lines, ["imagery", "photography", "art direction", "visual style", "photo style", "lighting"]
    )
    if imagery:
        palette_patch["imageryStyleGuide"] = imagery

    guidelines_patch: Dict[str, Any] = {"brandName": brand_name}

    tagline = _extract_snippet_near_keywords(lines, ["tagline", "slogan", "brand line", "motto"], max_chars=120)
    if tagline:
        guidelines_patch["tagline"] = tagline

    story = _extract_snippet_near_keywords(
        lines, ["brand story", "mission statement", "our mission", "about us", "brand purpose", "who we are", "vision"]
    )
    if story:
        guidelines_patch["brandStory"] = story

    values = _extract_snippet_near_keywords(lines, ["brand values", "core values", "our values", "pillars", "principles"], max_chars=260)
    if values:
        guidelines_patch["brandValues"] = values

    audience = _extract_snippet_near_keywords(lines, ["target audience", "audience", "persona", "who we speak to"], max_chars=260)
    if audience:
        guidelines_patch["targetAudience"] = audience

    voice = _extract_snippet_near_keywords(lines, ["voice & tone", "voice and tone", "tone of voice", "brand voice", "personality"], max_chars=260)
    if voice:
        guidelines_patch["voiceAndTone"] = voice

    formatting = _extract_snippet_near_keywords(lines, ["formatting", "casing", "title case", "grammar", "copy style", "punctuation"], max_chars=260)
    if formatting:
        guidelines_patch["formattingRules"] = formatting

    wcag = _extract_snippet_near_keywords(lines, ["wcag", "contrast ratio", "accessibility", "4.5:1", "7:1"], max_chars=220)
    if wcag:
        guidelines_patch["wcagMinContrast"] = wcag

    coexist = _extract_snippet_near_keywords(lines, ["coexistence", "co-branding", "busy background", "scrim", "partner logo", "dark backgrounds"], max_chars=260)
    if coexist:
        guidelines_patch["coexistenceRules"] = coexist

    # Unacceptable uses / Don'ts
    donts_lines: List[str] = []
    for idx, ln in enumerate(lines):
        low = ln.lower()
        if any(k in low for k in ("never ", "do not ", "don't ", "avoid ", "unacceptable", "misuse", "incorrect usage")):
            chunk = ln if len(ln) > 25 else " ".join(lines[idx: idx + 3])
            if chunk not in donts_lines:
                donts_lines.append(chunk)
            if len(donts_lines) >= 4:
                break
    if donts_lines:
        guidelines_patch["unacceptableUses"] = "; ".join(donts_lines)[:500]

    return {
        "mode": "local_pdf_parser",
        "engine": "BrandCraft Local PDF Parser (pypdf + font/color intelligence)",
        "pageCount": len(reader.pages),
        "palette": palette_patch,
        "guidelines": guidelines_patch,
        "extractedSwatches": swatches,
        "detectedFonts": all_fonts[:6],
    }


def extract_brand_guide_from_pdf(content: bytes, original_filename: str) -> Dict[str, Any]:
    """
    Extracts complete Brand Palette + Corporate Style Guidelines from an uploaded Brand Guidelines PDF.
    - Live Mode (GEMINI_API_KEY configured): uploads PDF to Gemini Files API so Gemini 4 Hydrogen
      reads BOTH text and visual swatches/diagrams/dos-and-don'ts illustrations.
    - Studio Preview Mode (zero-key): uses deterministic pypdf text, HEX/RGB context ranking,
      and embedded /BaseFont metadata extraction.
    """
    reader = validate_pdf_upload(content, original_filename)
    local_result = _extract_local_pdf(reader, original_filename)

    created = create_gemini_client(timeout_seconds=150)
    if not created:
        fields_count = len(local_result["palette"]) + len(local_result["guidelines"])
        local_result["fieldsExtracted"] = fields_count
        return local_result

    # Live Gemini 4 Multimodal PDF Vision Extraction
    tmp_path: Optional[Path] = None
    try:
        client, auth_mode = created
        if auth_mode == "gcp_vertex":
            doc_part: Dict[str, Any] = {
                "type": "document",
                "data": base64.b64encode(content).decode("ascii"),
                "mime_type": "application/pdf",
            }
        else:
            with tempfile.NamedTemporaryFile(suffix=".pdf", delete=False) as tf:
                tf.write(content)
                tmp_path = Path(tf.name)
            os.chmod(tmp_path, 0o600)
            file_uri, _ = upload_developer_file(client, tmp_path, "application/pdf")
            doc_part = {"type": "document", "uri": file_uri, "mime_type": "application/pdf"}

        schema = {
            "type": "object",
            "properties": {
                "palette": {
                    "type": "object",
                    "properties": {
                        "primaryHex": {"type": "string"},
                        "secondaryHex": {"type": "string"},
                        "accentHex": {"type": "string"},
                        "neutralDarkHex": {"type": "string"},
                        "neutralLightHex": {"type": "string"},
                        "primaryFont": {"type": "string"},
                        "secondaryFont": {"type": "string"},
                        "fallbackFont": {"type": "string"},
                        "logoClearSpaceRule": {"type": "string"},
                        "imageryStyleGuide": {"type": "string"},
                    },
                },
                "guidelines": {
                    "type": "object",
                    "properties": {
                        "brandName": {"type": "string"},
                        "tagline": {"type": "string"},
                        "brandStory": {"type": "string"},
                        "brandValues": {"type": "string"},
                        "targetAudience": {"type": "string"},
                        "voiceAndTone": {"type": "string"},
                        "formattingRules": {"type": "string"},
                        "wcagMinContrast": {"type": "string"},
                        "coexistenceRules": {"type": "string"},
                        "unacceptableUses": {"type": "string"},
                    },
                },
                "extractedSwatches": {"type": "array", "items": {"type": "string"}},
                "detectedFonts": {"type": "array", "items": {"type": "string"}},
            },
            "required": ["palette", "guidelines"],
        }

        prompt = (
            "Thoroughly read EVERY page (both text and visual color swatches/diagrams/typography charts) of this Brand Guidelines PDF. "
            "Extract exact 6-digit HEX colors (#RRGGBB) for Primary, Secondary, Accent, Neutral Dark, and Neutral Light; "
            "exact Primary Display and Secondary Body typography font family names; logo clear-space rules; photography/imagery art direction; "
            "Brand Name, Tagline, Mission/Brand Story, Core Values, Target Audience, Voice & Tone attributes, Copy Formatting rules, "
            "WCAG Contrast rules, Logo Coexistence/Co-branding rules, and Critical Unacceptable Uses / Don'ts. "
            "If a specific color hex is shown only visually on a swatch, sample its exact hex accurately. Output strict valid JSON."
        )

        interaction = client.interactions.create(
            model="gemini-4-hydrogen",
            system_instruction="You are a Senior Brand Systems Strategist extracting structured Brand Palette and Corporate Style Guidelines from a Brand Book PDF.",
            input=[
                doc_part,
                {"type": "text", "text": prompt},
            ],
            response_format={"type": "text", "mime_type": "application/json", "schema": schema},
            generation_config={"thinking_level": "medium", "max_output_tokens": 32768},
        )

        parsed = _extract_json_from_text(interaction.output_text or "")
        if not parsed:
            raise RuntimeError("Gemini returned unparseable PDF brand extraction JSON.")

        pal = parsed.get("palette") or {}
        # Normalize valid hex codes
        for hk in ("primaryHex", "secondaryHex", "accentHex", "neutralDarkHex", "neutralLightHex"):
            if hk in pal and pal[hk]:
                pal[hk] = validate_hex_color(str(pal[hk]))
            elif hk in local_result["palette"]:
                pal[hk] = local_result["palette"][hk]

        gl = parsed.get("guidelines") or {}
        merged_pal = {**local_result["palette"], **{k: v for k, v in pal.items() if v}}
        merged_gl = {**local_result["guidelines"], **{k: v for k, v in gl.items() if v}}

        return {
            "mode": "live_gemini_pdf",
            "engine": "Gemini 4 Hydrogen Multimodal PDF Vision",
            "pageCount": len(reader.pages),
            "palette": merged_pal,
            "guidelines": merged_gl,
            "extractedSwatches": parsed.get("extractedSwatches") or local_result["extractedSwatches"],
            "detectedFonts": parsed.get("detectedFonts") or local_result["detectedFonts"],
            "fieldsExtracted": len(merged_pal) + len(merged_gl),
        }
    except Exception as exc:
        logger.warning("Live Gemini PDF extraction failed; falling back to local pypdf extractor: %s", sanitize_error(exc))
        local_result["fieldsExtracted"] = len(local_result["palette"]) + len(local_result["guidelines"])
        return local_result
    finally:
        if tmp_path and tmp_path.exists():
            try:
                tmp_path.unlink()
            except OSError:
                pass
