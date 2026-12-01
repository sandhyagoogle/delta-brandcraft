import React, { useState } from 'react';
import { FileUp, RefreshCw } from 'lucide-react';
import { api } from '../lib/api';
import type { BrandPalette, PaletteAnalysis, StyleGuidelines } from '../types';

export interface PdfImportSummary {
  filename: string;
  pageCount: number;
  fieldsExtracted: number;
  engine: string;
  swatches: string[];
  fonts: string[];
}

interface BrandPdfImportBarProps {
  summary: PdfImportSummary | null;
  onExtracted: (payload: {
    palette: Partial<BrandPalette>;
    guidelines: Partial<StyleGuidelines>;
    analysis: PaletteAnalysis;
    summary: PdfImportSummary;
  }) => void;
  onError: (msg: string | null) => void;
}

/**
 * Sleek monochrome dropzone bar for importing a Brand Guidelines / Style Guide PDF.
 * Populates both Step 2 (Brand Palette) and Step 3 (Corporate Style Guidelines) in one action.
 */
export const BrandPdfImportBar: React.FC<BrandPdfImportBarProps> = ({
  summary,
  onExtracted,
  onError,
}) => {
  const [extracting, setExtracting] = useState(false);
  const [dragActive, setDragActive] = useState(false);

  const handleFile = async (file: File) => {
    if (!file.name.toLowerCase().endsWith('.pdf')) {
      onError('Please upload a .pdf Brand Guidelines document.');
      return;
    }
    setExtracting(true);
    onError(null);
    try {
      const res = await api.extractBrandGuidePdf(file);
      onExtracted({
        palette: res.palette,
        guidelines: res.guidelines,
        analysis: res.analysis,
        summary: {
          filename: file.name,
          pageCount: res.pageCount,
          fieldsExtracted: res.fieldsExtracted,
          engine: res.engine,
          swatches: res.extractedSwatches || [],
          fonts: res.detectedFonts || [],
        },
      });
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Unable to extract guidelines from PDF.');
    } finally {
      setExtracting(false);
    }
  };

  return (
    <label
      onDragOver={(e) => {
        e.preventDefault();
        setDragActive(true);
      }}
      onDragLeave={() => setDragActive(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDragActive(false);
        const f = e.dataTransfer.files?.[0];
        if (f) handleFile(f);
      }}
      className={`group flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-dashed px-4 py-3.5 cursor-pointer transition-all ${
        dragActive
          ? 'border-white/50 bg-white/[0.05]'
          : 'border-white/[0.12] bg-white/[0.02] hover:border-white/25 hover:bg-white/[0.035]'
      }`}
    >
      <input
        type="file"
        accept="application/pdf,.pdf"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) handleFile(f);
          e.target.value = '';
        }}
      />

      <div className="flex items-center gap-3 min-w-0">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/[0.08] bg-[#16161A] text-zinc-300 group-hover:text-white transition-colors">
          {extracting ? <RefreshCw className="h-4 w-4 animate-spin" /> : <FileUp className="h-4 w-4" />}
        </div>
        <div className="min-w-0">
          {extracting ? (
            <>
              <div className="text-xs font-medium text-white">Extracting Brand Book PDF...</div>
              <div className="text-[11px] text-zinc-500">Reading colors, typography, logo rules, tone &amp; guardrails</div>
            </>
          ) : summary ? (
            <>
              <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-white">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                <span className="truncate max-w-[260px]">{summary.filename}</span>
                <span className="font-mono-tech text-[11px] font-normal text-zinc-400">
                  · {summary.pageCount}p · {summary.fieldsExtracted} fields filled
                </span>
              </div>
              <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[11px] text-zinc-500">
                <span>Auto-filled Brand colors, tone &amp; guardrails</span>
                {summary.swatches.length > 0 && (
                  <span className="inline-flex items-center gap-1">
                    {summary.swatches.slice(0, 6).map((hx, idx) => (
                      <span
                        key={`${hx}-${idx}`}
                        className="h-2.5 w-2.5 rounded-full ring-1 ring-white/20"
                        style={{ backgroundColor: hx }}
                        title={hx}
                      />
                    ))}
                  </span>
                )}
              </div>
            </>
          ) : (
            <>
              <div className="text-xs font-medium text-zinc-200 group-hover:text-white transition-colors">
                Import Brand Guidelines PDF
              </div>
              <div className="text-[11px] text-zinc-500">
                Drop a brand book (.pdf) to auto-fill Name, Colors, Tone &amp; Guardrails
              </div>
            </>
          )}
        </div>
      </div>

      <span className="btn-secondary shrink-0 rounded-lg px-3 py-1.5 text-[11px]">
        {summary ? 'Replace PDF' : 'Choose PDF'}
      </span>
    </label>
  );
};
