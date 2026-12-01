"""SQLite persistence for Brand Kits, Campaigns, and Media Assets (strictly parameterized queries)."""

from __future__ import annotations

import json
import sqlite3
import time
import uuid
from contextlib import contextmanager
from typing import Any, Dict, Iterator, List, Optional

from .security import DATA_DIR

DB_PATH = (DATA_DIR / "brandcraft.db").resolve()


@contextmanager
def get_conn() -> Iterator[sqlite3.Connection]:
    conn = sqlite3.connect(str(DB_PATH), timeout=15.0)
    conn.row_factory = sqlite3.Row
    try:
        yield conn
        conn.commit()
    finally:
        conn.close()


DEFAULT_BRAND_KITS = [
    {
        "id": "kit_aurelia_atelier",
        "name": "Aurelia Atelier — Sustainable Luxury",
        "palette": {
            "primaryHex": "#C8A45D",
            "secondaryHex": "#1F2937",
            "accentHex": "#F59E0B",
            "neutralDarkHex": "#0B0E14",
            "neutralLightHex": "#F7F4EE",
            "primaryFont": "Playfair Display",
            "secondaryFont": "Inter",
            "fallbackFont": "Georgia, serif",
            "logoAssetId": None,
            "logoClearSpaceRule": "Minimum 1.5x cap-height clear space around mark; monochrome reversed white on dark scenes.",
            "imageryStyleGuide": "Architectural chiaroscuro studio lighting, crisp specular highlights, tactile stone and brushed brass surfaces with subtle warm volumetric depth.",
        },
        "guidelines": {
            "brandName": "Aurelia Atelier",
            "tagline": "Crafted in Permanence",
            "brandStory": "Pioneering sustainable luxury through precision material engineering and enduring sculptural silhouettes.",
            "brandValues": "Craftsmanship, Sustainability, Restraint, Timeless Permanence",
            "targetAudience": "Design-conscious luxury buyers and editorial tastemakers aged 28-55.",
            "voiceAndTone": "Sophisticated, calm, tactile, authoritative without pretension",
            "brandVoice": {
                "voiceId": "Kore",
                "voiceName": "Kore",
                "voiceLabel": "Firm & Editorial",
                "voiceStyle": "Warm, poised, cinema-grade commercial narration with measured pacing",
                "voiceMode": "dedicated_vo",
            },
            "formattingRules": "Title Case for headlines, generous letter-spacing, zero emojis or exclamation marks.",
            "wcagMinContrast": "4.5:1 AA minimum (7:1 AAA preferred for end-card headlines)",
            "coexistenceRules": "Use a 40% obsidian scrim overlay before placing wordmarks over textured photographic frames.",
            "unacceptableUses": "Never warp, melt, or alter bottle geometry; never apply neon drop-shadows, harsh magenta casts, Dutch tilts, or cluttered props.",
        },
    },
    {
        "id": "kit_veloce_precision",
        "name": "Veloce Labs — Precision Industrial Tech",
        "palette": {
            "primaryHex": "#4F46E5",
            "secondaryHex": "#06B6D4",
            "accentHex": "#F59E0B",
            "neutralDarkHex": "#090D16",
            "neutralLightHex": "#F8FAFC",
            "primaryFont": "Space Grotesk",
            "secondaryFont": "Inter",
            "fallbackFont": "Helvetica Neue, sans-serif",
            "logoAssetId": None,
            "logoClearSpaceRule": "1.5x icon width clearance; never place on gradients with contrast below 4.5:1.",
            "imageryStyleGuide": "High-contrast studio rim lighting, clean optical macro glass reflections, ultra-sharp anodized titanium micro-textures.",
        },
        "guidelines": {
            "brandName": "Veloce Labs",
            "tagline": "Engineered Beyond Motion",
            "brandStory": "Building precision-machined acoustic and wearable hardware where aerospace engineering meets effortless minimalism.",
            "brandValues": "Precision, Optical Clarity, Performance, Honest Materials",
            "targetAudience": "Creative technologists, industrial designers, and prosumer hardware enthusiasts.",
            "voiceAndTone": "Precise, kinetic, confident, minimal, technical yet human",
            "brandVoice": {
                "voiceId": "Charon",
                "voiceName": "Charon",
                "voiceLabel": "Calm & Technical",
                "voiceStyle": "Crisp, calm, informative studio narration with clean articulation",
                "voiceMode": "dedicated_vo",
            },
            "formattingRules": "Sentence case headlines, tabular numerals for specs, tight editorial copy.",
            "wcagMinContrast": "4.5:1 AA ratio for all UI and broadcast lower-thirds",
            "coexistenceRules": "Anchor wordmark strictly in lower-right or center end-card safe zone (10% title-safe margin).",
            "unacceptableUses": "Never distort industrial bevels or typography on hardware chassis; no cartoon gloss, lens flare spam, or unapproved pastel washes.",
        },
    },
    {
        "id": "kit_solstice_botanicals",
        "name": "Solstice Botanicals — Editorial Skincare",
        "palette": {
            "primaryHex": "#1B5E4B",
            "secondaryHex": "#D4A373",
            "accentHex": "#E07A5F",
            "neutralDarkHex": "#14211D",
            "neutralLightHex": "#FAF7F2",
            "primaryFont": "Plus Jakarta Sans",
            "secondaryFont": "Quicksand",
            "fallbackFont": "system-ui, sans-serif",
            "logoAssetId": None,
            "logoClearSpaceRule": "2.0x mark padding on bright sunlit editorial frames.",
            "imageryStyleGuide": "Sun-drenched travertine and limestone plinths, organic moving botanical leaf shadows, warm golden-hour key light with clean skin-safe neutral color temperature.",
        },
        "guidelines": {
            "brandName": "Solstice Botanicals",
            "tagline": "Pure Ritual, Proven Science",
            "brandStory": "Clinically validated cold-pressed botanicals housed in refillable apothecary glass.",
            "brandValues": "Transparency, Bio-Efficacy, Sunlit Calm, Circular Packaging",
            "targetAudience": "Modern wellness consumers seeking clean, dermatologist-grade rituals.",
            "voiceAndTone": "Warm, luminous, grounded, clinically reassuring",
            "brandVoice": {
                "voiceId": "Aoede",
                "voiceName": "Aoede",
                "voiceLabel": "Warm & Storyteller",
                "voiceStyle": "Warm, luminous, gentle storyteller cadence with natural intimacy",
                "voiceMode": "dedicated_vo",
            },
            "formattingRules": "Clean lowercase or sentence case subtitles, calm unhurried pacing.",
            "wcagMinContrast": "4.5:1 AA contrast across travertine light surfaces and deep forest typography",
            "coexistenceRules": "Keep packaging label 100% unobstructed by foreground foliage or water droplets.",
            "unacceptableUses": "Never obscure label typography, never shift forest green (#1B5E4B) toward neon lime, never use harsh cold fluorescent lighting.",
        },
    },
]


def init_db() -> None:
    """Initializes SQLite tables and seeds starter Brand Kits if empty."""
    with get_conn() as conn:
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS media_assets (
                id TEXT PRIMARY KEY,
                category TEXT NOT NULL,
                original_name TEXT NOT NULL,
                stored_filename TEXT NOT NULL,
                mime_type TEXT NOT NULL,
                size_bytes INTEGER NOT NULL,
                width INTEGER,
                height INTEGER,
                created_at REAL NOT NULL
            )
            """
        )
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS brand_kits (
                id TEXT PRIMARY KEY,
                name TEXT NOT NULL,
                palette_json TEXT NOT NULL,
                guidelines_json TEXT NOT NULL,
                updated_at REAL NOT NULL
            )
            """
        )
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS campaigns (
                id TEXT PRIMARY KEY,
                name TEXT NOT NULL,
                state_json TEXT NOT NULL,
                updated_at REAL NOT NULL
            )
            """
        )

        row = conn.execute("SELECT COUNT(*) AS cnt FROM brand_kits").fetchone()
        if row and row["cnt"] == 0:
            now = time.time()
            for kit in DEFAULT_BRAND_KITS:
                conn.execute(
                    "INSERT INTO brand_kits (id, name, palette_json, guidelines_json, updated_at) VALUES (?, ?, ?, ?, ?)",
                    (
                        kit["id"],
                        kit["name"],
                        json.dumps(kit["palette"]),
                        json.dumps(kit["guidelines"]),
                        now,
                    ),
                )


def insert_media_asset(
    asset_id: str,
    category: str,
    original_name: str,
    stored_filename: str,
    mime_type: str,
    size_bytes: int,
    width: Optional[int],
    height: Optional[int],
) -> Dict[str, Any]:
    now = time.time()
    with get_conn() as conn:
        conn.execute(
            """
            INSERT INTO media_assets (id, category, original_name, stored_filename, mime_type, size_bytes, width, height, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (asset_id, category, original_name, stored_filename, mime_type, size_bytes, width, height, now),
        )
    return {
        "id": asset_id,
        "category": category,
        "originalName": original_name,
        "mimeType": mime_type,
        "sizeBytes": size_bytes,
        "width": width,
        "height": height,
        "url": f"/api/media/{asset_id}",
    }


def get_media_asset(asset_id: str) -> Optional[Dict[str, Any]]:
    with get_conn() as conn:
        row = conn.execute("SELECT * FROM media_assets WHERE id = ?", (asset_id,)).fetchone()
    if not row:
        return None
    return dict(row)


def list_brand_kits() -> List[Dict[str, Any]]:
    default_voice_by_kit = {
        k["id"]: k["guidelines"]["brandVoice"] for k in DEFAULT_BRAND_KITS
    }
    fallback_voice = DEFAULT_BRAND_KITS[0]["guidelines"]["brandVoice"]
    with get_conn() as conn:
        rows = conn.execute("SELECT id, name, palette_json, guidelines_json, updated_at FROM brand_kits ORDER BY updated_at DESC").fetchall()
    out = []
    for r in rows:
        guidelines = json.loads(r["guidelines_json"])
        if not isinstance(guidelines.get("brandVoice"), dict):
            guidelines["brandVoice"] = dict(default_voice_by_kit.get(r["id"], fallback_voice))
        out.append({
            "id": r["id"],
            "name": r["name"],
            "palette": json.loads(r["palette_json"]),
            "guidelines": guidelines,
            "updatedAt": r["updated_at"],
        })
    return out


def upsert_brand_kit(name: str, palette: Dict[str, Any], guidelines: Dict[str, Any], kit_id: Optional[str] = None) -> Dict[str, Any]:
    kid = kit_id or f"kit_{uuid.uuid4().hex[:12]}"
    now = time.time()
    with get_conn() as conn:
        conn.execute(
            """
            INSERT INTO brand_kits (id, name, palette_json, guidelines_json, updated_at)
            VALUES (?, ?, ?, ?, ?)
            ON CONFLICT(id) DO UPDATE SET
                name = excluded.name,
                palette_json = excluded.palette_json,
                guidelines_json = excluded.guidelines_json,
                updated_at = excluded.updated_at
            """,
            (kid, name[:120], json.dumps(palette), json.dumps(guidelines), now),
        )
    return {"id": kid, "name": name[:120], "palette": palette, "guidelines": guidelines, "updatedAt": now}


def delete_brand_kit(kit_id: str) -> bool:
    with get_conn() as conn:
        cur = conn.execute("DELETE FROM brand_kits WHERE id = ?", (kit_id,))
        return cur.rowcount > 0


def save_campaign(campaign_id: Optional[str], name: str, state: Dict[str, Any]) -> Dict[str, Any]:
    cid = campaign_id or f"camp_{uuid.uuid4().hex[:12]}"
    now = time.time()
    with get_conn() as conn:
        conn.execute(
            """
            INSERT INTO campaigns (id, name, state_json, updated_at)
            VALUES (?, ?, ?, ?)
            ON CONFLICT(id) DO UPDATE SET
                name = excluded.name,
                state_json = excluded.state_json,
                updated_at = excluded.updated_at
            """,
            (cid, name[:120], json.dumps(state), now),
        )
    return {"id": cid, "name": name[:120], "updatedAt": now}


def list_campaigns() -> List[Dict[str, Any]]:
    with get_conn() as conn:
        rows = conn.execute("SELECT id, name, state_json, updated_at FROM campaigns ORDER BY updated_at DESC LIMIT 20").fetchall()
    return [
        {
            "id": r["id"],
            "name": r["name"],
            "state": json.loads(r["state_json"]),
            "updatedAt": r["updated_at"],
        }
        for r in rows
    ]
