import React, { useState } from 'react';
import {
  X,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Scale,
  Sparkles,
  Link2,
  Check,
  Layers,
  User,
} from 'lucide-react';
import {
  CELESTIAL_BODIES,
  CelestialBodyData,
  INTERIOR_LAYERS_BY_BODY,
  PLANET_FORMATION_ORIGINS,
} from '../data/solarSystemData';
import { buildShareUrl } from '../utils/appRouting';

interface PlanetDetailDrawerProps {
  body: CelestialBodyData;
  showCutaway?: boolean;
  onToggleCutaway?: () => void;
  onEnterAstronautView?: (id: string) => void;
  onClose: () => void;
  onSelectBody: (id: string) => void;
  onCompareBody: (id: string) => void;
  onOpenPhenomena: () => void;
}

export const PlanetDetailDrawer: React.FC<PlanetDetailDrawerProps> = ({
  body,
  showCutaway = false,
  onToggleCutaway,
  onEnterAstronautView,
  onClose,
  onSelectBody,
  onCompareBody,
  onOpenPhenomena,
}) => {
  const [earthWeightKg, setEarthWeightKg] = useState<number>(50);
  const [earthAgeYears, setEarthAgeYears] = useState<number>(14);
  const [copiedLink, setCopiedLink] = useState(false);
  const interiorLayers = INTERIOR_LAYERS_BY_BODY[body.id] || [];

  const handleCopyPlanetLink = async () => {
    const url = buildShareUrl('explore', body.id);
    try {
      await navigator.clipboard.writeText(url);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      // Fallback handled cleanly without window.alert
    }
  };

  const currentIdx = CELESTIAL_BODIES.findIndex((b) => b.id === body.id);
  const prevBody = CELESTIAL_BODIES[(currentIdx - 1 + CELESTIAL_BODIES.length) % CELESTIAL_BODIES.length];
  const nextBody = CELESTIAL_BODIES[(currentIdx + 1) % CELESTIAL_BODIES.length];

  // Physics calculations for THCS/THPT students: P_planet = P_earth * (g_planet / 9.807)
  const gravityRatio = body.gravityMs2 / 9.807;
  const weightOnBody = (earthWeightKg * gravityRatio).toFixed(1);
  const ageOnBody =
    body.orbitalPeriodDays > 0
      ? (earthAgeYears * (365.256 / body.orbitalPeriodDays)).toFixed(2)
      : '—';

  const metrics: { label: string; value: string; unit?: string }[] = [
    { label: 'Đường kính xích đạo', value: body.diameterKm.toLocaleString('vi-VN'), unit: 'km' },
    { label: 'Khối lượng', value: body.massLabel, unit: body.order === 0 ? '' : `(${body.earthMassRatio}× Trái Đất)` },
    {
      label: 'Khoảng cách tới Mặt Trời',
      value: body.order === 0 ? '0' : `${body.distanceMillionKm.toLocaleString('vi-VN')}`,
      unit: body.order === 0 ? 'Trung tâm' : `triệu km · ${body.distanceAU} AU`,
    },
    { label: 'Chu kỳ quỹ đạo (1 năm)', value: body.orbitalPeriodLabelVi },
    { label: 'Chu kỳ tự quay (1 ngày)', value: body.rotationPeriodLabelVi },
    { label: 'Độ nghiêng trục quay', value: `${body.axialTiltDeg}°` },
    { label: 'Gia tốc trọng trường (g)', value: `${body.gravityMs2}`, unit: 'm/s²' },
    { label: 'Vận tốc thoát ly', value: `${body.escapeVelocityKms}`, unit: 'km/s' },
    { label: 'Nhiệt độ bề mặt / tầng mây', value: body.tempRangeLabelVi },
    { label: 'Số vệ tinh tự nhiên', value: `${body.moonsCount}`, unit: body.moonsCount > 0 ? `(${body.notableMoons.slice(0, 3).join(', ')})` : '' },
  ];

  return (
    <aside
      aria-label={`Thông tin chi tiết về ${body.nameVi}`}
      className="fixed top-16 right-0 bottom-0 z-30 w-full sm:w-[440px] lg:w-[480px] bg-[#080d1c]/96 border-l border-slate-800 flex flex-col shadow-2xl"
    >
      {/* Header */}
      <div className="px-5 py-4 border-b border-slate-800 flex items-start justify-between gap-4 shrink-0">
        <div>
          <div className="text-xs text-slate-400 flex items-center gap-2">
            <span>{body.order === 0 ? 'Trung tâm Hệ Mặt Trời' : `Hành tinh thứ ${body.order}`}</span>
            <span aria-hidden="true">·</span>
            <span>{body.typeLabelVi}</span>
          </div>
          <h2 className="font-display text-2xl font-bold text-white mt-0.5 flex items-center gap-2.5">
            <span style={{ color: body.accentColor }} aria-hidden="true">
              {body.symbol}
            </span>
            <span>{body.nameVi}</span>
            <span className="text-slate-400 font-normal text-lg">/ {body.nameEn}</span>
          </h2>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleCopyPlanetLink}
            title="Sao chép đường dẫn trực tiếp tới hành tinh này"
            className="inline-flex items-center gap-1.5 px-2.5 h-10 rounded-lg border border-slate-700/80 text-xs font-medium text-slate-200 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
          >
            {copiedLink ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-400" />
                <span className="text-emerald-300">Đã chép link</span>
              </>
            ) : (
              <>
                <Link2 className="w-3.5 h-3.5 text-cyan-300" />
                <span className="hidden sm:inline">Chép link</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng bảng thông tin"
            className="w-10 h-10 rounded-lg border border-slate-700/80 text-slate-300 hover:text-white hover:bg-slate-800 flex items-center justify-center shrink-0 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 overflow-y-auto px-5 py-5 space-y-6">
        <p className="text-sm text-slate-200 leading-relaxed">{body.summaryVi}</p>

        {/* 3D Cross-Section & Astronaut EVA Launch Controls */}
        {(onToggleCutaway || onEnterAstronautView) && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {onToggleCutaway && (
              <button
                type="button"
                onClick={onToggleCutaway}
                className={`inline-flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
                  showCutaway
                    ? 'bg-amber-500/20 border-amber-400/60 text-amber-200'
                    : 'bg-[#0e162b] border-slate-700 text-slate-200 hover:border-slate-500'
                }`}
              >
                <Layers className="w-4 h-4 shrink-0" />
                <span>{showCutaway ? 'Đang mở Mặt cắt 3D' : 'Xem Mặt cắt cấu trúc 3D'}</span>
              </button>
            )}

            {onEnterAstronautView && (
              <button
                type="button"
                onClick={() => onEnterAstronautView(body.id)}
                className="inline-flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-semibold transition-colors cursor-pointer"
              >
                <User className="w-4 h-4 shrink-0" />
                <span>Hạ cánh (Góc nhìn Phi hành gia)</span>
              </button>
            )}
          </div>
        )}

        {/* Interactive THCS/THPT Weight & Age Physics Lab */}
        <section className="rounded-xl bg-[#0e162b] border border-slate-800 p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-white">
              Trải nghiệm Vật lý: Bạn trên {body.nameVi}
            </h3>
            <span className="font-mono-tabular text-xs text-cyan-300">
              g = {body.gravityMs2} m/s²
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="text-xs text-slate-400 block mb-1">Cân nặng trên Trái Đất (kg)</span>
              <input
                type="number"
                min={10}
                max={300}
                value={earthWeightKg}
                onChange={(e) => setEarthWeightKg(Math.max(1, Number(e.target.value) || 0))}
                className="w-full px-3 py-2 rounded-lg bg-[#070b17] border border-slate-700 text-sm text-white font-mono-tabular focus:outline-none focus:border-cyan-400"
              />
            </label>
            <label className="block">
              <span className="text-xs text-slate-400 block mb-1">Tuổi của bạn (năm)</span>
              <input
                type="number"
                min={1}
                max={120}
                value={earthAgeYears}
                onChange={(e) => setEarthAgeYears(Math.max(1, Number(e.target.value) || 0))}
                className="w-full px-3 py-2 rounded-lg bg-[#070b17] border border-slate-700 text-sm text-white font-mono-tabular focus:outline-none focus:border-cyan-400"
              />
            </label>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-1">
            <div className="rounded-lg bg-[#070b17] border border-slate-800/80 px-3 py-2.5">
              <div className="text-xs text-slate-400">Trọng lượng tương đương</div>
              <div className="text-xl font-bold text-cyan-300 font-mono-tabular mt-0.5">
                {weightOnBody} <span className="text-xs font-normal text-slate-400">kg-lực</span>
              </div>
            </div>
            <div className="rounded-lg bg-[#070b17] border border-slate-800/80 px-3 py-2.5">
              <div className="text-xs text-slate-400">Số năm tuổi tại đây</div>
              <div className="text-xl font-bold text-amber-300 font-mono-tabular mt-0.5">
                {ageOnBody}{' '}
                <span className="text-xs font-normal text-slate-400">
                  {body.orbitalPeriodDays > 0 ? 'vòng quỹ đạo' : ''}
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* NASA Telemetry Specifications */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-white">Thông số Khoa học Chính xác</h3>
            <button
              type="button"
              onClick={() => onCompareBody(body.id)}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-cyan-300 hover:text-cyan-200 cursor-pointer"
            >
              <Scale className="w-3.5 h-3.5" />
              <span>So sánh với hành tinh khác</span>
            </button>
          </div>

          <div className="divide-y divide-slate-800/80 border border-slate-800 rounded-xl bg-[#0b1122]">
            {metrics.map((m) => (
              <div key={m.label} className="px-3.5 py-2.5 flex items-baseline justify-between gap-4">
                <span className="text-xs text-slate-400 shrink-0">{m.label}</span>
                <div className="text-right">
                  <span className="text-sm font-medium text-slate-100 font-mono-tabular">
                    {m.value}
                  </span>
                  {m.unit && (
                    <span className="text-xs text-slate-400 ml-1.5">{m.unit}</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Atmospheric Composition */}
        <section className="space-y-2.5">
          <h3 className="text-sm font-semibold text-white">Thành phần Khí quyển</h3>
          <div className="h-2.5 w-full rounded-full overflow-hidden flex bg-slate-900 border border-slate-800">
            {body.atmosphere.map((gas) => (
              <div
                key={gas.formula}
                style={{ width: `${Math.max(gas.percent, 2)}%`, backgroundColor: gas.color }}
                title={`${gas.nameVi} (${gas.formula}): ${gas.percent}%`}
              />
            ))}
          </div>
          <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-slate-300">
            {body.atmosphere.map((gas) => (
              <div key={gas.formula} className="flex items-center gap-1.5">
                <span
                  className="w-2.5 h-2.5 rounded-sm inline-block"
                  style={{ backgroundColor: gas.color }}
                />
                <span>
                  {gas.nameVi} ({gas.formula})
                </span>
                <span className="font-mono-tabular text-slate-400">{gas.percent}%</span>
              </div>
            ))}
          </div>
        </section>

        {/* Internal Cross-Section Structure Breakdown */}
        {interiorLayers.length > 0 && (
          <section className="rounded-xl bg-[#0b1224] border border-slate-800 p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                <Layers className="w-4 h-4 text-amber-400" />
                <span>Cấu trúc Bên trong (Mặt cắt từ tâm ra vỏ)</span>
              </h3>
              {onToggleCutaway && (
                <button
                  type="button"
                  onClick={onToggleCutaway}
                  className="text-xs font-medium text-cyan-300 hover:text-cyan-200 shrink-0 cursor-pointer"
                >
                  {showCutaway ? 'Đóng mặt cắt' : 'Bật mặt cắt 3D'}
                </button>
              )}
            </div>

            <div className="space-y-2.5">
              {interiorLayers.map((layer) => (
                <div
                  key={layer.nameEn}
                  className="rounded-lg bg-[#070c1a] border border-slate-800/90 px-3 py-2.5 flex items-start gap-2.5"
                >
                  <span
                    className="w-3 h-3 rounded-sm mt-1 shrink-0 border border-white/20"
                    style={{ backgroundColor: layer.color }}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-2 flex-wrap">
                      <span className="text-xs font-semibold text-slate-100">
                        {layer.nameVi}{' '}
                        <span className="font-normal text-slate-400">({layer.nameEn})</span>
                      </span>
                      <span className="text-[11px] font-mono-tabular text-amber-300">
                        {layer.tempLabel}
                      </span>
                    </div>
                    <p className="text-xs text-slate-400 leading-relaxed mt-0.5">
                      {layer.compositionVi}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Fun Facts */}
        <section className="space-y-2.5">
          <h3 className="text-sm font-semibold text-white flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-amber-400" />
            <span>Sự thật thú vị cho học sinh</span>
          </h3>
          <ul className="space-y-2.5">
            {body.funFacts.map((fact, idx) => (
              <li
                key={idx}
                className="text-sm text-slate-300 leading-relaxed bg-[#0c1428] border border-slate-800/80 rounded-xl px-3.5 py-3"
              >
                <span className="font-mono-tabular text-xs text-cyan-400 mr-2">0{idx + 1}.</span>
                {fact}
              </li>
            ))}
          </ul>
        </section>

        {/* Formation Origin & Cosmic Impacts */}
        <section className="rounded-xl bg-[#0c1428] border border-slate-800 p-4 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-white">Quá trình Hình thành & Tác động Vũ trụ</h3>
            <button
              type="button"
              onClick={onOpenPhenomena}
              className="text-xs font-medium text-cyan-300 hover:text-cyan-200 shrink-0 cursor-pointer"
            >
              Xem chi tiết →
            </button>
          </div>
          <p className="text-xs text-slate-300 leading-relaxed">
            {PLANET_FORMATION_ORIGINS[body.id]}
          </p>
        </section>

        {/* Exploration Highlight & Official NASA Source Citation */}
        <section className="rounded-xl bg-[#0b1224] border border-slate-800 p-4 space-y-2">
          <div className="text-xs font-semibold text-slate-200">Hoạt động Thám hiểm Tiêu biểu</div>
          <p className="text-xs text-slate-300 leading-relaxed">{body.explorationHighlightVi}</p>
          <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between gap-2 text-[11px] text-slate-400">
            <span>Nguồn: {body.sourceCitation}</span>
            <ExternalLink className="w-3.5 h-3.5 shrink-0 text-slate-500" />
          </div>
        </section>
      </div>

      {/* Footer Prev / Next Planet Navigation */}
      <div className="px-5 py-3 border-t border-slate-800 bg-[#070b17] flex items-center justify-between gap-3 shrink-0">
        <button
          type="button"
          onClick={() => onSelectBody(prevBody.id)}
          className="inline-flex items-center gap-1.5 px-3 min-h-[40px] rounded-lg border border-slate-700 text-xs font-medium text-slate-200 hover:bg-slate-800 transition-colors cursor-pointer"
        >
          <ChevronLeft className="w-4 h-4" />
          <span>{prevBody.nameVi}</span>
        </button>

        <span className="text-xs text-slate-400 font-mono-tabular">
          {currentIdx + 1} / {CELESTIAL_BODIES.length}
        </span>

        <button
          type="button"
          onClick={() => onSelectBody(nextBody.id)}
          className="inline-flex items-center gap-1.5 px-3 min-h-[40px] rounded-lg border border-slate-700 text-xs font-medium text-slate-200 hover:bg-slate-800 transition-colors cursor-pointer"
        >
          <span>{nextBody.nameVi}</span>
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>
    </aside>
  );
};
