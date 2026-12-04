import React, { useState } from 'react';
import { ArrowUpRight, Compass, Flame, Orbit, ShieldAlert, Sparkles, Waves } from 'lucide-react';
import {
  CELESTIAL_BODIES,
  COSMIC_PHENOMENA,
  PLANET_FORMATION_ORIGINS,
  SOLAR_SYSTEM_FORMATION_STAGES,
} from '../data/solarSystemData';

interface CosmicPhenomenaViewProps {
  onInspectIn3D: (bodyId: string) => void;
}

export const CosmicPhenomenaView: React.FC<CosmicPhenomenaViewProps> = ({ onInspectIn3D }) => {
  const [activeStageIdx, setActiveStageIdx] = useState(0);
  const [selectedPhenomenonId, setSelectedPhenomenonId] = useState(COSMIC_PHENOMENA[0].id);

  const activeStage = SOLAR_SYSTEM_FORMATION_STAGES[activeStageIdx];
  const stageBody = CELESTIAL_BODIES.find((b) => b.id === activeStage.highlightBodyId);

  const activePhenomenon =
    COSMIC_PHENOMENA.find((p) => p.id === selectedPhenomenonId) || COSMIC_PHENOMENA[0];
  const phenomBody = CELESTIAL_BODIES.find((b) => b.id === activePhenomenon.relatedBodyId);

  const getPhenomIcon = (id: string) => {
    switch (id) {
      case 'meteors-impacts':
        return <Sparkles className="w-4 h-4 text-cyan-400" />;
      case 'solar-wind':
        return <ShieldAlert className="w-4 h-4 text-amber-400" />;
      case 'tidal-heating':
        return <Waves className="w-4 h-4 text-orange-400" />;
      case 'greenhouse-evolution':
        return <Flame className="w-4 h-4 text-yellow-400" />;
      default:
        return <Orbit className="w-4 h-4 text-amber-300" />;
    }
  };

  return (
    <div className="relative z-10 min-h-screen pt-20 pb-16 px-4 sm:px-6 bg-transparent text-slate-100">
      <div className="max-w-[1200px] mx-auto space-y-12">
        {/* Page Header */}
        <header className="space-y-2 max-w-3xl">
          <div className="text-xs text-cyan-400 font-medium">
            Tiến hóa Thiên văn & Vật lý Vũ trụ · THCS & THPT
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-white tracking-tight text-balance">
            Hiện Tượng Vũ Trụ & Cách Hành Tinh Hình Thành
          </h1>
          <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
            Từ một đám mây khí bụi tinh vân cách đây 4,6 tỷ năm đến trật tự 8 hành tinh ngày nay: khám phá các lực vật lý, vụ va chạm khổng lồ và hiện tượng ngoài không gian đang tiếp tục định hình Hệ Mặt Trời.
          </p>
        </header>

        {/* Section 1: 4-Stage Interactive Timeline of Planetary Formation */}
        <section className="rounded-2xl bg-[#0b1122] border border-slate-800 p-5 sm:p-6 space-y-6">
          <div className="space-y-1">
            <h2 className="font-display text-xl sm:text-2xl font-semibold text-white">
              4 Giai đoạn Hình thành Hệ Mặt Trời Hiện Tại
            </h2>
            <p className="text-xs sm:text-sm text-slate-400">
              Chọn từng giai đoạn lịch sử để xem cơ chế vật lý và kết quả quan sát được ngày nay.
            </p>
          </div>

          {/* Interactive Stage Selector Tabs */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {SOLAR_SYSTEM_FORMATION_STAGES.map((st, idx) => {
              const isSelected = idx === activeStageIdx;
              return (
                <button
                  key={st.step}
                  type="button"
                  onClick={() => setActiveStageIdx(idx)}
                  className={`text-left p-4 rounded-xl border transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-[#101a34] border-cyan-400/70 text-white'
                      : 'bg-[#070b17] border-slate-800 text-slate-300 hover:border-slate-600'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-xs mb-1.5">
                    <span className="font-mono-tabular font-semibold" style={{ color: st.accentColor }}>
                      Giai đoạn {st.step}
                    </span>
                    <span className="text-slate-400">{st.eraLabel}</span>
                  </div>
                  <div className="text-sm font-semibold leading-snug">{st.titleVi}</div>
                </button>
              );
            })}
          </div>

          {/* Active Stage Deep Dive */}
          <div className="rounded-xl bg-[#070b17] border border-slate-800/90 p-5 sm:p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-4">
              <div>
                <div className="text-xs text-slate-400">
                  {activeStage.eraLabel} · {activeStage.titleEn}
                </div>
                <h3 className="font-display text-xl font-bold text-white mt-0.5">
                  {activeStage.step}. {activeStage.titleVi}
                </h3>
              </div>

              {stageBody && (
                <button
                  type="button"
                  onClick={() => onInspectIn3D(stageBody.id)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-cyan-500/15 border border-cyan-500/40 text-xs font-semibold text-cyan-300 hover:bg-cyan-500/25 transition-colors self-start sm:self-auto cursor-pointer"
                >
                  <Compass className="w-3.5 h-3.5" />
                  <span>Xem {stageBody.nameVi} trong 3D</span>
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              <div className="rounded-xl bg-[#0b1122] border border-slate-800/80 p-4 space-y-1.5">
                <div className="text-xs font-semibold text-amber-300">Quá trình diễn ra</div>
                <p className="text-sm text-slate-300 leading-relaxed">{activeStage.mechanismVi}</p>
              </div>
              <div className="rounded-xl bg-[#0b1122] border border-slate-800/80 p-4 space-y-1.5">
                <div className="text-xs font-semibold text-cyan-300">Nguyên lý Vật lý cốt lõi</div>
                <p className="text-sm text-slate-300 leading-relaxed">{activeStage.keyPhysicsVi}</p>
              </div>
              <div className="rounded-xl bg-[#0b1122] border border-slate-800/80 p-4 space-y-1.5">
                <div className="text-xs font-semibold text-emerald-300">Kết quả hình thành ngày nay</div>
                <p className="text-sm text-slate-300 leading-relaxed">{activeStage.resultingTodayVi}</p>
              </div>
            </div>
          </div>
        </section>

        {/* Section 2: Cosmic Phenomena & Forces in Space */}
        <section className="space-y-5">
          <div className="space-y-1">
            <h2 className="font-display text-xl sm:text-2xl font-semibold text-white">
              Các Hiện tượng & Tác động Ngoài Vũ trụ
            </h2>
            <p className="text-xs sm:text-sm text-slate-400">
              Những lực vô hình và hiện tượng thiên văn kỳ thú đang diễn ra từng giây trong không gian.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* Left Phenomenon List */}
            <div className="lg:col-span-5 space-y-2.5">
              {COSMIC_PHENOMENA.map((phenom) => {
                const active = phenom.id === activePhenomenon.id;
                return (
                  <button
                    key={phenom.id}
                    type="button"
                    onClick={() => setSelectedPhenomenonId(phenom.id)}
                    className={`w-full text-left p-4 rounded-xl border transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#101a34] border-cyan-400/70'
                        : 'bg-[#0b1122] border-slate-800 hover:border-slate-600'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-xs text-slate-400 mb-1">
                      <span className="flex items-center gap-1.5">
                        {getPhenomIcon(phenom.id)}
                        <span>{phenom.categoryVi}</span>
                      </span>
                    </div>
                    <div className="text-base font-semibold text-white">{phenom.titleVi}</div>
                    <div className="text-xs text-slate-400 mt-0.5">{phenom.titleEn}</div>
                  </button>
                );
              })}
            </div>

            {/* Right Active Phenomenon Detail */}
            <div className="lg:col-span-7 rounded-2xl bg-[#0b1122] border border-slate-800 p-5 sm:p-6 space-y-5">
              <div className="border-b border-slate-800 pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="text-xs text-cyan-400">{activePhenomenon.categoryVi}</div>
                  <h3 className="font-display text-2xl font-bold text-white mt-0.5">
                    {activePhenomenon.titleVi}
                  </h3>
                  <div className="text-xs text-slate-400 mt-0.5">{activePhenomenon.titleEn}</div>
                </div>

                {phenomBody && (
                  <button
                    type="button"
                    onClick={() => onInspectIn3D(phenomBody.id)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-cyan-500 text-slate-950 font-semibold text-xs hover:bg-cyan-400 transition-colors self-start sm:self-auto cursor-pointer"
                  >
                    <span>Quan sát {phenomBody.nameVi} 3D</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <div className="space-y-4">
                <div className="rounded-xl bg-[#070b17] border border-slate-800/80 p-4 space-y-1.5">
                  <div className="text-xs font-semibold text-cyan-300">Cơ chế Khoa học</div>
                  <p className="text-sm text-slate-200 leading-relaxed">
                    {activePhenomenon.mechanismVi}
                  </p>
                </div>

                <div className="rounded-xl bg-[#070b17] border border-slate-800/80 p-4 space-y-1.5">
                  <div className="text-xs font-semibold text-amber-300">
                    Tác động lên sự hình thành & diện mạo hành tinh
                  </div>
                  <p className="text-sm text-slate-200 leading-relaxed">
                    {activePhenomenon.impactOnPlanetsVi}
                  </p>
                </div>

                <div className="rounded-xl bg-[#070b17] border border-slate-800/80 p-4 space-y-1.5">
                  <div className="text-xs font-semibold text-emerald-300">Ví dụ quan sát thực tế</div>
                  <p className="text-sm text-slate-300 leading-relaxed">
                    {activePhenomenon.observableExampleVi}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Section 3: How Each Planet Got Its Current Form */}
        <section className="space-y-4">
          <div className="space-y-1">
            <h2 className="font-display text-xl sm:text-2xl font-semibold text-white">
              Dấu ấn Tiến hóa trên Từng Hành tinh Hiện tại
            </h2>
            <p className="text-xs sm:text-sm text-slate-400">
              Tóm tắt lịch sử hình thành riêng biệt của Mặt Trời và 8 hành tinh — nhấp vào thẻ để bay tới hành tinh trong mô hình 3D.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {CELESTIAL_BODIES.map((body) => (
              <button
                key={body.id}
                type="button"
                onClick={() => onInspectIn3D(body.id)}
                className="text-left rounded-2xl bg-[#0b1122] border border-slate-800 hover:border-cyan-400/70 p-4 space-y-2 transition-colors group cursor-pointer"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span
                      className="w-3 h-3 rounded-full shrink-0"
                      style={{ backgroundColor: body.accentColor }}
                    />
                    <span className="font-semibold text-white group-hover:text-cyan-300 transition-colors">
                      {body.nameVi} · {body.nameEn}
                    </span>
                  </div>
                  <span className="font-mono-tabular text-xs text-slate-500">
                    {body.order === 0 ? '★' : `0${body.order}`}
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                  {PLANET_FORMATION_ORIGINS[body.id]}
                </p>
              </button>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
};
