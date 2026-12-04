import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Check,
  Code2,
  Copy,
  Download,
  ExternalLink,
  FileCode2,
  FileJson,
  Globe2,
  Link2,
  Package,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import {
  ASTRONOMY_GLOSSARY,
  CELESTIAL_BODIES,
  COSMIC_PHENOMENA,
  INTERIOR_LAYERS_BY_BODY,
  PLANET_FORMATION_ORIGINS,
  PORTAL_MODULES,
  SOLAR_SYSTEM_FORMATION_STAGES,
  SPACE_MISSIONS,
  SPACE_QUIZ_QUESTIONS,
  SURFACE_EVA_PROFILES,
} from '../data/solarSystemData';
import {
  buildShareUrl,
  getAppBaseUrl,
  SHARED_APP_FALLBACK_URL,
  toHashRoute,
  validateExternalUrl,
} from '../utils/appRouting';
import { AppView } from './TopBar';

interface BundledSourceFile {
  path: string;
  size: number;
  content: string;
}

interface SourceBundlePayload {
  generatedAt: string;
  totalFiles: number;
  totalBytes: number;
  files: BundledSourceFile[];
}

interface PortalDirectoryProps {
  onNavigateView: (view: AppView) => void;
  onInspectIn3D: (id: string) => void;
}

interface CustomExternalLink {
  id: string;
  label: string;
  url: string;
  description: string;
}

const STORAGE_KEY = 'solar_portal_external_links_v1';

function loadSavedLinks(): CustomExternalLink[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item) =>
        item &&
        typeof item.id === 'string' &&
        typeof item.label === 'string' &&
        validateExternalUrl(String(item.url || '')) !== null,
    );
  } catch {
    return [];
  }
}

export const PortalDirectory: React.FC<PortalDirectoryProps> = ({
  onNavigateView,
  onInspectIn3D,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [usePublicShareBase, setUsePublicShareBase] = useState<boolean>(true);

  // External link stitcher state (for merging this app with user's other web links)
  const [externalLinks, setExternalLinks] = useState<CustomExternalLink[]>(loadSavedLinks);
  const [newLabel, setNewLabel] = useState('');
  const [newUrl, setNewUrl] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [sourceBundle, setSourceBundle] = useState<SourceBundlePayload | null>(null);
  const [selectedSourcePath, setSelectedSourcePath] = useState<string>('src/App.tsx');

  useEffect(() => {
    let cancelled = false;
    fetch('/he-mat-troi-source-bundle.json')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: SourceBundlePayload | null) => {
        if (!cancelled && data && Array.isArray(data.files) && data.files.length > 0) {
          setSourceBundle(data);
          if (!data.files.some((f) => f.path === selectedSourcePath)) {
            setSelectedSourcePath(data.files[0].path);
          }
        }
      })
      .catch(() => {
        // Non-blocking fallback if bundle not yet generated
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const activeBaseUrl = usePublicShareBase ? SHARED_APP_FALLBACK_URL : getAppBaseUrl();

  const copyText = async (key: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedId(key);
      setTimeout(() => setCopiedId((prev) => (prev === key ? null : prev)), 2000);
    } catch {
      // Clipboard fallback unavailable
    }
  };

  const triggerBlobDownload = (filename: string, content: string, mimeType: string) => {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handleDownloadDatasetJson = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      sources: ['NASA Goddard Planetary Fact Sheet', 'NASA JPL Horizons', 'IAU', 'ESA'],
      celestialBodies: CELESTIAL_BODIES,
      interiorLayersByBody: INTERIOR_LAYERS_BY_BODY,
      spaceMissions: SPACE_MISSIONS,
      surfaceEvaProfiles: SURFACE_EVA_PROFILES,
      formationStages: SOLAR_SYSTEM_FORMATION_STAGES,
      planetFormationOrigins: PLANET_FORMATION_ORIGINS,
      cosmicPhenomena: COSMIC_PHENOMENA,
      spaceQuizQuestions: SPACE_QUIZ_QUESTIONS,
      astronomyGlossary: ASTRONOMY_GLOSSARY,
      portalModules: PORTAL_MODULES,
    };
    triggerBlobDownload(
      'solar-system-complete-data.json',
      JSON.stringify(payload, null, 2),
      'application/json;charset=utf-8',
    );
  };

  const handleDownloadMergedTextBundle = () => {
    if (!sourceBundle) return;
    const merged = sourceBundle.files
      .map(
        (f) =>
          `${'='.repeat(80)}\nFILE: ${f.path} (${f.size} bytes)\n${'='.repeat(80)}\n${f.content}\n`,
      )
      .join('\n');
    triggerBlobDownload(
      'he-mat-troi-all-source-code.txt',
      merged,
      'text/plain;charset=utf-8',
    );
  };

  const selectedSourceFile = useMemo(
    () => sourceBundle?.files.find((f) => f.path === selectedSourcePath) || null,
    [sourceBundle, selectedSourcePath],
  );

  const sectionLinks: { id: AppView; label: string; desc: string }[] = [
    { id: 'explore', label: 'Trang chính Hệ Mặt Trời 3D', desc: 'Mô phỏng 3D quỹ đạo, mặt cắt cấu trúc & sứ mệnh' },
    { id: 'astronaut', label: 'Góc nhìn Phi hành gia (EVA)', desc: 'Điều khiển di chuyển trực tiếp trên bề mặt hành tinh' },
    { id: 'phenomena', label: 'Hiện tượng & Hình thành Hành tinh', desc: '4 giai đoạn tiến hóa tinh vân & tác động vũ trụ' },
    { id: 'compare', label: 'Phòng thí nghiệm So sánh', desc: 'Đối chiếu đường kính, trọng lực g, nhiệt độ' },
    { id: 'game', label: 'Trò chơi Giải mã Vũ trụ', desc: 'Trắc nghiệm NASA & xếp thứ tự 8 hành tinh' },
    { id: 'portal', label: 'Cổng Liên kết & Từ điển Anh–Việt', desc: 'Trang liên kết ghép nối website hoàn chỉnh' },
  ];

  const handleAddExternalLink = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedLabel = newLabel.trim();
    const validUrl = validateExternalUrl(newUrl);
    if (!trimmedLabel) {
      setFormError('Vui lòng nhập tên chuyên đề / đường dẫn.');
      return;
    }
    if (!validUrl) {
      setFormError('URL chưa hợp lệ. Hãy bắt đầu bằng https://, http:// hoặc /duong-dan.');
      return;
    }

    const updated: CustomExternalLink[] = [
      ...externalLinks,
      {
        id: `ext-${Date.now()}`,
        label: trimmedLabel,
        url: validUrl,
        description: newDesc.trim() || 'Liên kết chuyên đề mở rộng đã kiểm tra định dạng hợp lệ.',
      },
    ];
    setExternalLinks(updated);
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    setNewLabel('');
    setNewUrl('');
    setNewDesc('');
    setFormError(null);
  };

  const handleRemoveExternalLink = (id: string) => {
    const updated = externalLinks.filter((item) => item.id !== id);
    setExternalLinks(updated);
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  };

  // Clean, zero-broken-link HTML navbar + iframe snippet for user's master website
  const combinedHtmlSnippet = useMemo(() => {
    const internalAnchors = sectionLinks
      .map(
        (s) =>
          `  <a href="${buildShareUrl(s.id, null, activeBaseUrl)}" target="_blank" rel="noopener noreferrer">${s.label}</a>`,
      )
      .join('\n');

    const externalAnchors = externalLinks
      .map(
        (ext) =>
          `  <a href="${ext.url}" target="_blank" rel="noopener noreferrer">${ext.label}</a>`,
      )
      .join('\n');

    return `<nav aria-label="Menu Khám Phá Vũ Trụ">
${internalAnchors}${externalAnchors ? `\n${externalAnchors}` : ''}
</nav>

<!-- Nhúng trực tiếp mô hình 3D Hệ Mặt Trời vào trang web tổng -->
<iframe
  src="${buildShareUrl('explore', null, activeBaseUrl)}"
  title="Hệ Mặt Trời 3D - Khám Phá Vũ Trụ"
  width="100%"
  height="680"
  style="border: 1px solid #1e293b; border-radius: 16px;"
  loading="lazy"
  allowfullscreen
></iframe>`;
  }, [activeBaseUrl, externalLinks]);

  const filteredGlossary = ASTRONOMY_GLOSSARY.filter(
    (item) =>
      item.termVi.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.termEn.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.definitionVi.toLowerCase().includes(searchQuery.toLowerCase()),
  );

  return (
    <div className="relative z-10 min-h-screen pt-20 pb-16 px-4 sm:px-6 bg-transparent text-slate-100">
      <div className="max-w-[1200px] mx-auto space-y-10">
        {/* Intro Header */}
        <section className="space-y-2 max-w-3xl">
          <div className="text-xs text-cyan-400 font-medium">
            Cổng Liên kết Chia sẻ · Ghép nối Website & Từ điển Song ngữ
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-white tracking-tight text-balance">
            Chia Sẻ Liên Kết & Ghép Nối Thành Website Hoàn Chỉnh
          </h1>
          <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
            Mỗi chuyên đề và từng hành tinh đều có đường dẫn cố định dùng được ngay khi gửi cho bạn bè hoặc nhúng vào website tổng, đảm bảo điều hướng thông suốt không lỗi liên kết hỏng.
          </p>
        </section>

        {/* Shareable Link Builder & Zero-Broken-Link Directory */}
        <section className="rounded-2xl bg-[#0b1122] border border-slate-800 p-5 sm:p-6 space-y-6">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-800 pb-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <Link2 className="w-5 h-5 text-cyan-400" />
                <h2 className="font-display text-xl font-semibold text-white">
                  Đường dẫn Chia sẻ Trực tiếp (Deep Links)
                </h2>
              </div>
              <p className="text-xs text-slate-400">
                Chọn tên miền gốc dùng để gửi cho người khác hoặc ghép vào dự án web của bạn:
              </p>
            </div>

            <div className="inline-flex p-1 rounded-xl bg-[#070b17] border border-slate-800 self-start">
              <button
                type="button"
                onClick={() => setUsePublicShareBase(true)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                  usePublicShareBase ? 'bg-cyan-500 text-slate-950 font-semibold' : 'text-slate-300 hover:text-white'
                }`}
              >
                Link Chia sẻ Công khai
              </button>
              <button
                type="button"
                onClick={() => setUsePublicShareBase(false)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                  !usePublicShareBase ? 'bg-cyan-500 text-slate-950 font-semibold' : 'text-slate-300 hover:text-white'
                }`}
              >
                Link Trình duyệt Hiện tại
              </button>
            </div>
          </div>

          {/* Primary Share URL Box */}
          <div className="rounded-xl bg-[#070b17] border border-slate-800 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="text-xs text-slate-400 mb-1">Link chính gửi cho người khác:</div>
              <div className="font-mono-tabular text-xs sm:text-sm text-cyan-300 truncate">
                {buildShareUrl('explore', null, activeBaseUrl)}
              </div>
            </div>
            <button
              type="button"
              onClick={() => copyText('main-share', buildShareUrl('explore', null, activeBaseUrl))}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-cyan-500 text-slate-950 font-semibold text-xs hover:bg-cyan-400 transition-colors shrink-0 self-start sm:self-auto cursor-pointer"
            >
              {copiedId === 'main-share' ? (
                <>
                  <Check className="w-4 h-4" />
                  <span>Đã sao chép</span>
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4" />
                  <span>Sao chép Link chính</span>
                </>
              )}
            </button>
          </div>

          {/* 5 Section Deep Links */}
          <div className="space-y-2.5">
            <div className="text-xs font-semibold text-slate-300">
              Link từng chuyên đề (mở trực tiếp đúng mục):
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {sectionLinks.map((sec) => {
                const fullUrl = buildShareUrl(sec.id, null, activeBaseUrl);
                const hashOnly = toHashRoute(sec.id);
                const key = `sec-${sec.id}`;
                return (
                  <div
                    key={sec.id}
                    className="rounded-xl bg-[#070b17] border border-slate-800/90 p-3.5 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-white truncate">{sec.label}</div>
                      <div className="text-xs text-slate-400 truncate">{sec.desc}</div>
                      <div className="font-mono-tabular text-[11px] text-cyan-400/90 mt-1 truncate">
                        {hashOnly}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <a
                        href={hashOnly}
                        onClick={(e) => {
                          e.preventDefault();
                          onNavigateView(sec.id);
                        }}
                        className="px-2.5 py-1.5 rounded-lg border border-slate-700 text-xs text-slate-200 hover:bg-slate-800 transition-colors"
                      >
                        Mở
                      </a>
                      <button
                        type="button"
                        onClick={() => copyText(key, fullUrl)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#0e172d] border border-slate-700 text-xs text-cyan-300 hover:border-cyan-400 transition-colors cursor-pointer"
                      >
                        {copiedId === key ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                        <span>{copiedId === key ? 'Đã chép' : 'Chép'}</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* All 9 Celestial Body Direct Links */}
          <div className="space-y-2.5">
            <div className="text-xs font-semibold text-slate-300">
              Link trực tiếp tới từng Hành tinh trong không gian 3D:
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {CELESTIAL_BODIES.map((b) => {
                const fullUrl = buildShareUrl('explore', b.id, activeBaseUrl);
                const hashOnly = toHashRoute('explore', b.id);
                const key = `planet-${b.id}`;
                return (
                  <div
                    key={b.id}
                    className="rounded-xl bg-[#070b17] border border-slate-800/80 px-3 py-2.5 flex items-center justify-between gap-2"
                  >
                    <a
                      href={hashOnly}
                      onClick={(e) => {
                        e.preventDefault();
                        onInspectIn3D(b.id);
                      }}
                      className="flex items-center gap-2 min-w-0 group"
                    >
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: b.accentColor }}
                      />
                      <span className="text-xs font-medium text-slate-200 group-hover:text-cyan-300 truncate">
                        {b.nameVi} ({b.nameEn})
                      </span>
                    </a>
                    <button
                      type="button"
                      onClick={() => copyText(key, fullUrl)}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-[#0e172d] border border-slate-800 text-[11px] text-slate-300 hover:text-cyan-300 hover:border-slate-600 shrink-0 cursor-pointer"
                    >
                      {copiedId === key ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                      <span>{copiedId === key ? 'Đã chép' : 'Chép link'}</span>
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* External Website Link Stitcher & HTML Embed Generator */}
        <section className="rounded-2xl bg-[#0b1122] border border-slate-800 p-5 sm:p-6 space-y-5">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Code2 className="w-5 h-5 text-amber-400" />
              <h2 className="font-display text-xl font-semibold text-white">
                Ghép với Các Link Khác thành Một Website Hoàn Chỉnh
              </h2>
            </div>
            <p className="text-xs sm:text-sm text-slate-400">
              Dán URL các trang web hoặc chuyên đề khác của bạn vào đây để kiểm tra định dạng hợp lệ (chống liên kết hỏng) và tạo sẵn mã HTML menu điều hướng + khung nhúng 3D.
            </p>
          </div>

          <form onSubmit={handleAddExternalLink} className="grid grid-cols-1 md:grid-cols-12 gap-3">
            <input
              type="text"
              value={newLabel}
              onChange={(e) => setNewLabel(e.target.value)}
              placeholder="Tên mục (vd: Vòng đời Ngôi sao)"
              className="md:col-span-3 px-3.5 py-2.5 rounded-xl bg-[#070b17] border border-slate-700 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-400"
            />
            <input
              type="text"
              value={newUrl}
              onChange={(e) => setNewUrl(e.target.value)}
              placeholder="URL hợp lệ (https://... hoặc /ngoi-sao.html)"
              className="md:col-span-4 px-3.5 py-2.5 rounded-xl bg-[#070b17] border border-slate-700 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-400"
            />
            <input
              type="text"
              value={newDesc}
              onChange={(e) => setNewDesc(e.target.value)}
              placeholder="Mô tả ngắn (không bắt buộc)"
              className="md:col-span-3 px-3.5 py-2.5 rounded-xl bg-[#070b17] border border-slate-700 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-400"
            />
            <button
              type="submit"
              className="md:col-span-2 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-cyan-500 text-slate-950 font-semibold text-sm hover:bg-cyan-400 transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Thêm link</span>
            </button>
          </form>

          {formError && (
            <div className="text-xs text-rose-300 bg-rose-950/40 border border-rose-500/50 rounded-lg px-3 py-2">
              {formError}
            </div>
          )}

          {externalLinks.length > 0 && (
            <div className="space-y-2">
              <div className="text-xs font-semibold text-slate-300">
                Các liên kết ngoài đã gắn kết ({externalLinks.length}):
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {externalLinks.map((ext) => (
                  <div
                    key={ext.id}
                    className="rounded-xl bg-[#070b17] border border-slate-800 p-3.5 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <a
                        href={ext.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-sm font-semibold text-cyan-300 hover:underline inline-flex items-center gap-1.5 truncate max-w-full"
                      >
                        <span className="truncate">{ext.label}</span>
                        <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                      </a>
                      <div className="text-xs text-slate-400 truncate mt-0.5">{ext.description}</div>
                      <div className="font-mono-tabular text-[11px] text-slate-500 truncate mt-0.5">
                        {ext.url}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemoveExternalLink(ext.id)}
                      aria-label={`Xóa liên kết ${ext.label}`}
                      className="w-9 h-9 rounded-lg border border-slate-800 text-slate-400 hover:text-rose-400 hover:border-rose-500/40 flex items-center justify-center shrink-0 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Copyable HTML Integration Snippet */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs font-semibold text-slate-300">
                Mã HTML ghép menu & khung nhúng cho website tổng của bạn:
              </span>
              <button
                type="button"
                onClick={() => copyText('html-snippet', combinedHtmlSnippet)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0e172d] border border-slate-700 text-xs font-medium text-cyan-300 hover:border-cyan-400 transition-colors cursor-pointer"
              >
                {copiedId === 'html-snippet' ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Đã chép mã HTML</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Sao chép mã HTML</span>
                  </>
                )}
              </button>
            </div>
            <pre className="rounded-xl bg-[#050812] border border-slate-800 p-4 text-xs font-mono-tabular text-slate-300 overflow-x-auto leading-relaxed">
              <code>{combinedHtmlSnippet}</code>
            </pre>
          </div>
        </section>

        {/* Full Source Code & Complete Dataset Export Bundle */}
        <section className="rounded-2xl bg-[#0b1122] border border-slate-800 p-5 sm:p-6 space-y-5">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-800 pb-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <Package className="w-5 h-5 text-emerald-400" />
                <h2 className="font-display text-xl font-semibold text-white">
                  Gói Mã Nguồn &amp; Dữ Liệu Hoàn Chỉnh (Để Ghép Code)
                </h2>
              </div>
              <p className="text-xs sm:text-sm text-slate-400">
                Tải trọn bộ toàn bộ dữ liệu NASA + toàn bộ mã nguồn 3D, mặt cắt, sứ mệnh và chiến đấu phi hành gia giữ nguyên từ đầu đến nay để ghép vào dự án web khác.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <a
                href="/he-mat-troi-full-source.zip"
                download="he-mat-troi-full-source.zip"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-xs transition-colors"
              >
                <Download className="w-4 h-4" />
                <span>Tải Trọn Bộ Code (.zip)</span>
              </a>

              <button
                type="button"
                onClick={handleDownloadDatasetJson}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0e172d] border border-cyan-500/40 text-cyan-300 hover:border-cyan-400 text-xs font-semibold transition-colors cursor-pointer"
              >
                <FileJson className="w-4 h-4" />
                <span>Tải Dữ liệu NASA (.json)</span>
              </button>

              {sourceBundle && (
                <button
                  type="button"
                  onClick={handleDownloadMergedTextBundle}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0e172d] border border-slate-700 text-slate-200 hover:border-slate-500 text-xs font-medium transition-colors cursor-pointer"
                >
                  <FileCode2 className="w-4 h-4" />
                  <span>Tải Gộp 1 File (.txt)</span>
                </button>
              )}
            </div>
          </div>

          {sourceBundle && (
            <div className="space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <label className="text-xs text-slate-400" htmlFor="source-file-select">
                    Chọn file trong gói ({sourceBundle.totalFiles} file ·{' '}
                    {(sourceBundle.totalBytes / 1024).toFixed(1)} KB):
                  </label>
                  <select
                    id="source-file-select"
                    value={selectedSourcePath}
                    onChange={(e) => setSelectedSourcePath(e.target.value)}
                    className="px-3 py-1.5 rounded-lg bg-[#070b17] border border-slate-700 text-xs font-mono-tabular text-cyan-300 focus:outline-none focus:border-cyan-400 cursor-pointer"
                  >
                    {sourceBundle.files.map((f) => (
                      <option key={f.path} value={f.path} className="bg-[#090f1f]">
                        {f.path} ({(f.size / 1024).toFixed(1)} KB)
                      </option>
                    ))}
                  </select>
                </div>

                {selectedSourceFile && (
                  <button
                    type="button"
                    onClick={() => copyText('source-file-copy', selectedSourceFile.content)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0e172d] border border-slate-700 text-xs font-medium text-cyan-300 hover:border-cyan-400 transition-colors cursor-pointer self-start sm:self-auto"
                  >
                    {copiedId === 'source-file-copy' ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                        <span>Đã chép {selectedSourceFile.path}</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Sao chép file này</span>
                      </>
                    )}
                  </button>
                )}
              </div>

              {selectedSourceFile && (
                <pre className="rounded-xl bg-[#050812] border border-slate-800 p-4 text-[11px] font-mono-tabular text-slate-300 overflow-auto max-h-[380px] leading-relaxed">
                  <code>{selectedSourceFile.content}</code>
                </pre>
              )}
            </div>
          )}
        </section>

        {/* Connected Portal Modules Grid (All clickable with zero dead cards) */}
        <section className="space-y-4">
          <div className="flex items-center gap-2">
            <Globe2 className="w-5 h-5 text-cyan-400" />
            <h2 className="font-display text-xl font-semibold text-white">
              Bản đồ Liên kết Các Chuyên đề Website
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {PORTAL_MODULES.map((mod) => (
              <div
                key={mod.id}
                className="rounded-2xl bg-[#0b1122] border border-slate-800 p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-2">
                  <div className="text-xs text-slate-400">
                    {mod.titleEn} · {mod.gradeLevel}
                  </div>
                  <h3 className="font-display text-lg font-semibold text-white">{mod.titleVi}</h3>
                  <p className="text-sm text-slate-300 leading-relaxed">{mod.descriptionVi}</p>
                </div>

                {mod.targetView ? (
                  <a
                    href={toHashRoute(mod.targetView)}
                    onClick={(e) => {
                      e.preventDefault();
                      onNavigateView(mod.targetView!);
                    }}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-cyan-300 hover:text-cyan-200 cursor-pointer self-start"
                  >
                    <span>Truy cập chuyên đề này</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </a>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setNewLabel(mod.titleVi);
                      setNewDesc(mod.descriptionVi);
                      window.scrollTo({ top: 520, behavior: 'smooth' });
                    }}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-300 hover:text-amber-200 cursor-pointer self-start"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Gắn URL chuyên đề của bạn</span>
                  </button>
                )}
              </div>
            ))}
          </div>
        </section>

        {/* Bilingual Astronomy Glossary */}
        <section className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-amber-400" />
              <h2 className="font-display text-xl font-semibold text-white">
                Từ điển Thuật ngữ Thiên văn (Tiếng Việt · English)
              </h2>
            </div>

            <div className="relative w-full sm:w-72">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Tìm thuật ngữ (AU, Kepler, Quỹ đạo...)"
                className="w-full pl-9 pr-3 py-2 rounded-xl bg-[#0b1122] border border-slate-700 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-400"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredGlossary.map((item) => (
              <article
                key={item.termEn}
                className="rounded-xl bg-[#0b1122] border border-slate-800 p-4 space-y-1.5"
              >
                <div className="text-xs text-cyan-400">{item.category}</div>
                <h3 className="text-base font-semibold text-white">
                  {item.termVi} <span className="text-slate-400 font-normal">· {item.termEn}</span>
                </h3>
                <p className="text-sm text-slate-300 leading-relaxed">{item.definitionVi}</p>
              </article>
            ))}
          </div>
        </section>

        {/* Official Scientific Sources */}
        <section className="rounded-2xl bg-[#0b1122] border border-slate-800 p-6 space-y-3">
          <h2 className="font-display text-lg font-semibold text-white">
            Nguồn Tài liệu & Dữ liệu Khoa học Chính thống
          </h2>
          <p className="text-sm text-slate-300 leading-relaxed">
            Toàn bộ thông số đường kính, khối lượng, khoảng cách AU, gia tốc trọng trường g, chu kỳ quay và số lượng vệ tinh tự nhiên trong ứng dụng đều được đối chiếu theo các cơ quan hàng không vũ trụ quốc tế:
          </p>
          <ul className="space-y-1.5 text-sm text-slate-300">
            <li>• NASA Goddard Space Flight Center — Planetary Fact Sheet (nssdc.gsfc.nasa.gov)</li>
            <li>• NASA Science — Solar System Exploration & JPL Horizons System (science.nasa.gov)</li>
            <li>• International Astronomical Union (IAU) — Quy chuẩn đặt tên & đơn vị Thiên văn học</li>
            <li>• European Space Agency (ESA) — Dữ liệu sứ mệnh BepiColombo & Cassini–Huygens</li>
          </ul>
        </section>
      </div>
    </div>
  );
};
