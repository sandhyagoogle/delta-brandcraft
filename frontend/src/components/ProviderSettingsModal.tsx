import React, { useEffect, useState } from 'react';
import { ExternalLink, Lock, RefreshCw, X } from 'lucide-react';
import { api } from '../lib/api';
import type { ProviderSettingsResponse } from '../types';

interface ProviderSettingsModalProps {
  open: boolean;
  onClose: () => void;
  onUpdated: (settings: ProviderSettingsResponse) => void;
}

export const ProviderSettingsModal: React.FC<ProviderSettingsModalProps> = ({ open, onClose, onUpdated }) => {
  const [settings, setSettings] = useState<ProviderSettingsResponse | null>(null);
  const [inputs, setInputs] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setStatusMsg(null);
    setErrorMsg(null);
    api
      .getProviderSettings()
      .then((res) => {
        setSettings(res);
        setInputs({});
      })
      .catch((err) => setErrorMsg(err instanceof Error ? err.message : 'Unable to fetch provider settings.'));
  }, [open]);

  if (!open) return null;

  const runLiveTest = async () => {
    setTesting(true);
    setErrorMsg(null);
    try {
      const check = await api.testGeminiConnection();
      if (check.ok) {
        setStatusMsg(check.message);
      } else {
        setErrorMsg(check.message);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to test Gemini connection.');
    } finally {
      setTesting(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      const payload: Record<string, string | null> = {};
      for (const [k, v] of Object.entries(inputs)) {
        if (v !== undefined) payload[k] = v;
      }
      const updated = await api.updateProviderSettings(payload);
      setSettings(updated);
      setInputs({});
      onUpdated(updated);
      if (updated.executionMode === 'live_gemini') {
        setStatusMsg('Key saved — testing live Gemini API connection...');
        await runLiveTest();
      } else {
        setStatusMsg('Saved securely on local server.');
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to save provider settings.');
    } finally {
      setSaving(false);
    }
  };

  const fields = [
    {
      key: 'GCP_PROJECT_ID',
      label: 'GCP Project ID (Vertex AI / ADC)',
      hint: 'Recommended — uses local gcloud credentials for all Gemini models',
      placeholder: 'delta-brandcraft',
      type: 'text' as const,
    },
    {
      key: 'GCP_LOCATION',
      label: 'GCP Location',
      hint: 'Use global for Gemini 4, Nano Banana 2.1, Omni 1.2 Flash & TTS',
      placeholder: 'global',
      type: 'text' as const,
    },
    {
      key: 'GEMINI_API_KEY',
      label: 'Google Gemini API Key (Optional fallback)',
      hint: 'Used only when GCP Project ID is blank',
      placeholder: 'AIza...',
      type: 'password' as const,
    },
    {
      key: 'RUNWAY_API_KEY',
      label: 'Runway Gen-4',
      hint: 'Optional external provider',
      placeholder: 'key_...',
      type: 'password' as const,
    },
    {
      key: 'LUMA_API_KEY',
      label: 'Luma Ray 2',
      hint: 'Optional external provider',
      placeholder: 'luma-...',
      type: 'password' as const,
    },
    {
      key: 'KLING_API_KEY',
      label: 'Kling Cinema',
      hint: 'Optional external provider',
      placeholder: 'kling_...',
      type: 'password' as const,
    },
    {
      key: 'CUSTOM_VIDEO_ENDPOINT',
      label: 'Custom HTTPS Endpoint',
      hint: 'Bring your own inference URL',
      placeholder: 'https://api.example.com/v1/render',
      type: 'url' as const,
    },
    {
      key: 'CUSTOM_VIDEO_API_KEY',
      label: 'Custom Endpoint Bearer Token',
      hint: 'Optional Authorization secret',
      placeholder: 'Bearer secret',
      type: 'password' as const,
    },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-md p-4">
      <div className="w-full max-w-xl rounded-2xl border border-white/10 bg-[#111114] shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between border-b border-white/[0.07] px-6 py-4">
          <div>
            <h3 className="font-display text-sm font-semibold text-white">Model Providers &amp; API Keys</h3>
            <p className="text-xs text-zinc-500 mt-0.5">
              Stored strictly server-side (never exposed to browser localStorage).
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-zinc-500 hover:bg-white/[0.06] hover:text-zinc-200 transition-colors"
            aria-label="Close provider settings"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSave} className="p-6 space-y-4 max-h-[75vh] overflow-y-auto">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/[0.06] bg-white/[0.02] px-4 py-3">
            <div className="flex items-center gap-2.5">
              <span
                className={`h-2 w-2 rounded-full ${
                  settings?.executionMode === 'live_gemini' ? 'bg-emerald-400' : 'bg-amber-400'
                }`}
              />
              <div>
                <span className="block text-xs font-medium text-zinc-200">
                  {settings?.authMode === 'gcp_vertex'
                    ? `GCP Vertex AI Connected · ${settings.gcpProject} (${settings.gcpLocation || 'global'})`
                    : settings?.executionMode === 'live_gemini'
                    ? 'Live Gemini API Key Connected'
                    : 'Preview Mode — Enter a GCP Project ID or Gemini API Key'}
                </span>
                {settings?.authMode === 'gcp_vertex' ? (
                  <span className="mt-0.5 block text-[11px] text-zinc-400">
                    {settings.adcAvailable
                      ? 'Authenticated via local Google Application Default Credentials (gcloud ADC)'
                      : 'ADC credentials missing — run gcloud auth application-default login'}
                  </span>
                ) : settings?.executionMode !== 'live_gemini' ? (
                  <a
                    href="https://aistudio.google.com/apikey"
                    target="_blank"
                    rel="noreferrer"
                    className="mt-0.5 inline-flex items-center gap-1 text-[11px] text-zinc-400 hover:text-white underline underline-offset-2"
                  >
                    <span>Get a Gemini API key in Google AI Studio</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                ) : null}
              </div>
            </div>
            {settings?.executionMode === 'live_gemini' ? (
              <button
                type="button"
                onClick={runLiveTest}
                disabled={testing}
                className="btn-secondary inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11px]"
              >
                {testing && <RefreshCw className="h-3 w-3 animate-spin" />}
                <span>{testing ? 'Testing...' : 'Test Connection'}</span>
              </button>
            ) : (
              <span className="font-mono-tech text-[10px] text-amber-300/90">Placeholders only</span>
            )}
          </div>

          <div className="space-y-3">
            {fields.map((f) => {
              const entry = settings?.providers?.[f.key];
              return (
                <div key={f.key} className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <label htmlFor={`provider-${f.key}`} className="text-xs font-medium text-zinc-200">
                      {f.label}{' '}
                      <span className="font-normal text-zinc-500">— {f.hint}</span>
                    </label>
                    {entry?.configured && (
                      <span className="font-mono-tech text-[10px] text-emerald-400">
                        {entry.masked}
                      </span>
                    )}
                  </div>
                  <input
                    id={`provider-${f.key}`}
                    type={f.type}
                    autoComplete="off"
                    value={inputs[f.key] ?? ''}
                    onChange={(e) => setInputs((prev) => ({ ...prev, [f.key]: e.target.value }))}
                    placeholder={
                      entry?.configured
                        ? f.type === 'password'
                          ? 'Configured — paste new value to rotate'
                          : `Current: ${entry.masked} (type to change)`
                        : f.placeholder
                    }
                    className="studio-input w-full rounded-lg px-3 py-2 text-xs font-mono-tech placeholder:text-zinc-600"
                  />
                </div>
              );
            })}
          </div>

          {errorMsg && (
            <p className="rounded-lg border border-rose-500/25 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
              {errorMsg}
            </p>
          )}
          {statusMsg && (
            <p className="rounded-lg border border-emerald-500/25 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-300">
              {statusMsg}
            </p>
          )}

          <div className="flex items-center justify-between pt-3 border-t border-white/[0.07]">
            <span className="inline-flex items-center gap-1.5 text-[11px] text-zinc-500">
              <Lock className="h-3 w-3" />
              0600 local vault (gitignored)
            </span>
            <div className="flex items-center gap-2">
              <button type="button" onClick={onClose} className="btn-secondary rounded-lg px-3.5 py-2 text-xs">
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="btn-primary inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs"
              >
                {saving && <RefreshCw className="h-3.5 w-3.5 animate-spin" />}
                <span>Save Keys</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
