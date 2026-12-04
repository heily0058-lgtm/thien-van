import React, { useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { CELESTIAL_BODIES, CelestialBodyData } from '../data/solarSystemData';

interface ComparisonLabProps {
  initialBodyId?: string | null;
  onInspectIn3D: (id: string) => void;
}

type MetricKey =
  | 'diameterKm'
  | 'gravityMs2'
  | 'distanceAU'
  | 'orbitalVelocityKms'
  | 'meanTempC'
  | 'moonsCount';

const METRICS: { key: MetricKey; label: string; unit: string; description: string }[] = [
  {
    key: 'diameterKm',
    label: 'Đường kính xích đạo',
    unit: 'km',
    description: 'Kích thước từ Đông sang Tây tại xích đạo của mỗi hành tinh.',
  },
  {
    key: 'gravityMs2',
    label: 'Gia tốc trọng trường (g)',
    unit: 'm/s²',
    description: 'Quyết định trọng lượng của bạn: P = m · g (Trái Đất = 9,81 m/s²).',
  },
  {
    key: 'distanceAU',
    label: 'Khoảng cách tới Mặt Trời',
    unit: 'AU',
    description: '1 AU = 149,6 triệu km (khoảng cách trung bình Trái Đất – Mặt Trời).',
  },
  {
    key: 'orbitalVelocityKms',
    label: 'Vận tốc quay quanh Mặt Trời',
    unit: 'km/s',
    description: 'Hành tinh càng gần Mặt Trời thì chuyển động quỹ đạo càng nhanh (Định luật Kepler).',
  },
  {
    key: 'meanTempC',
    label: 'Nhiệt độ trung bình',
    unit: '°C',
    description: 'Phụ thuộc khoảng cách tới Mặt Trời và hiệu ứng nhà kính của khí quyển.',
  },
  {
    key: 'moonsCount',
    label: 'Số vệ tinh tự nhiên',
    unit: 'vệ tinh',
    description: 'Tổng số mặt trăng đã được NASA & IAU xác nhận chính thức.',
  },
];

export const ComparisonLab: React.FC<ComparisonLabProps> = ({ initialBodyId, onInspectIn3D }) => {
  const planets = CELESTIAL_BODIES.filter((b) => b.order > 0);
  const [bodyAId, setBodyAId] = useState<string>(
    initialBodyId && initialBodyId !== 'sun' ? initialBodyId : 'earth',
  );
  const [bodyBId, setBodyBId] = useState<string>('jupiter');
  const [activeMetric, setActiveMetric] = useState<MetricKey>('diameterKm');

  const bodyA = CELESTIAL_BODIES.find((b) => b.id === bodyAId) || planets[2];
  const bodyB = CELESTIAL_BODIES.find((b) => b.id === bodyBId) || planets[4];
  const currentMetricInfo = METRICS.find((m) => m.key === activeMetric)!;

  const getMetricValue = (b: CelestialBodyData, key: MetricKey) => b[key];

  // Max value across all 8 planets for proportional chart bar
  const maxVal = Math.max(
    ...planets.map((p) => Math.abs(getMetricValue(p, activeMetric))),
    1,
  );

  // Proportional circle display diameters for A vs B
  const maxAB = Math.max(bodyA.diameterKm, bodyB.diameterKm);
  const sizeA = Math.max(24, Math.round((bodyA.diameterKm / maxAB) * 140));
  const sizeB = Math.max(24, Math.round((bodyB.diameterKm / maxAB) * 140));

  return (
    <div className="relative z-10 min-h-screen pt-20 pb-16 px-4 sm:px-6 bg-transparent text-slate-100">
      <div className="max-w-[1200px] mx-auto space-y-8">
        {/* Header */}
        <div className="space-y-2 max-w-3xl">
          <div className="text-xs text-cyan-400 font-medium">
            Phòng thí nghiệm So sánh · Dữ liệu NASA JPL Fact Sheet
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-white tracking-tight text-balance">
            Đối chiếu Kích thước & Vật lý 8 Hành tinh
          </h1>
          <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
            Chọn hai thiên thể để so sánh trực tiếp theo tỉ lệ chuẩn, hoặc xem biểu đồ xếp hạng toàn Hệ Mặt Trời theo từng đại lượng vật lý.
          </p>
        </div>

        {/* Side-by-Side Duel Card */}
        <section className="rounded-2xl bg-[#0b1122] border border-slate-800 p-5 sm:p-6 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
            {/* Selector A */}
            <div className="space-y-4">
              <label className="block">
                <span className="text-xs text-slate-400 block mb-1.5">Thiên thể thứ nhất</span>
                <select
                  value={bodyA.id}
                  onChange={(e) => setBodyAId(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#070b17] border border-slate-700 text-sm text-white focus:outline-none focus:border-cyan-400"
                >
                  {CELESTIAL_BODIES.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.order === 0 ? '★ ' : `0${b.order}. `}
                      {b.nameVi} ({b.nameEn})
                    </option>
                  ))}
                </select>
              </label>

              <div className="flex items-center gap-5 bg-[#070b17] border border-slate-800/80 rounded-xl p-4 min-h-[168px]">
                <div className="w-36 h-36 flex items-center justify-center shrink-0">
                  <div
                    className="rounded-full transition-all duration-300 shadow-inner"
                    style={{
                      width: `${sizeA}px`,
                      height: `${sizeA}px`,
                      background: `radial-gradient(circle at 32% 30%, ${bodyA.accentColor}, #0f172a 88%)`,
                      boxShadow: `0 0 24px ${bodyA.accentColor}33`,
                    }}
                  />
                </div>
                <div className="space-y-1.5 min-w-0">
                  <div className="text-lg font-bold text-white truncate">
                    {bodyA.nameVi} · {bodyA.nameEn}
                  </div>
                  <div className="text-xs text-slate-400">{bodyA.typeLabelVi}</div>
                  <div className="text-sm font-mono-tabular text-cyan-300">
                    Ø {bodyA.diameterKm.toLocaleString('vi-VN')} km
                  </div>
                  <div className="text-xs font-mono-tabular text-slate-300">
                    g = {bodyA.gravityMs2} m/s² · {bodyA.meanTempC}°C
                  </div>
                  <button
                    type="button"
                    onClick={() => onInspectIn3D(bodyA.id)}
                    className="inline-flex items-center gap-1 text-xs font-medium text-cyan-400 hover:text-cyan-300 pt-1 cursor-pointer"
                  >
                    <span>Mở trong 3D</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>

            {/* Selector B */}
            <div className="space-y-4">
              <label className="block">
                <span className="text-xs text-slate-400 block mb-1.5">Thiên thể thứ hai</span>
                <select
                  value={bodyB.id}
                  onChange={(e) => setBodyBId(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#070b17] border border-slate-700 text-sm text-white focus:outline-none focus:border-cyan-400"
                >
                  {CELESTIAL_BODIES.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.order === 0 ? '★ ' : `0${b.order}. `}
                      {b.nameVi} ({b.nameEn})
                    </option>
                  ))}
                </select>
              </label>

              <div className="flex items-center gap-5 bg-[#070b17] border border-slate-800/80 rounded-xl p-4 min-h-[168px]">
                <div className="w-36 h-36 flex items-center justify-center shrink-0">
                  <div
                    className="rounded-full transition-all duration-300 shadow-inner"
                    style={{
                      width: `${sizeB}px`,
                      height: `${sizeB}px`,
                      background: `radial-gradient(circle at 32% 30%, ${bodyB.accentColor}, #0f172a 88%)`,
                      boxShadow: `0 0 24px ${bodyB.accentColor}33`,
                    }}
                  />
                </div>
                <div className="space-y-1.5 min-w-0">
                  <div className="text-lg font-bold text-white truncate">
                    {bodyB.nameVi} · {bodyB.nameEn}
                  </div>
                  <div className="text-xs text-slate-400">{bodyB.typeLabelVi}</div>
                  <div className="text-sm font-mono-tabular text-amber-300">
                    Ø {bodyB.diameterKm.toLocaleString('vi-VN')} km
                  </div>
                  <div className="text-xs font-mono-tabular text-slate-300">
                    g = {bodyB.gravityMs2} m/s² · {bodyB.meanTempC}°C
                  </div>
                  <button
                    type="button"
                    onClick={() => onInspectIn3D(bodyB.id)}
                    className="inline-flex items-center gap-1 text-xs font-medium text-cyan-400 hover:text-cyan-300 pt-1 cursor-pointer"
                  >
                    <span>Mở trong 3D</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Ratio Summary Row */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-slate-800">
            <div className="rounded-xl bg-[#070b17] border border-slate-800/80 px-4 py-3">
              <div className="text-xs text-slate-400">Tỉ lệ Đường kính ({bodyB.nameVi} / {bodyA.nameVi})</div>
              <div className="text-xl font-bold text-white font-mono-tabular mt-1">
                {(bodyB.diameterKm / bodyA.diameterKm).toFixed(2)}×
              </div>
            </div>
            <div className="rounded-xl bg-[#070b17] border border-slate-800/80 px-4 py-3">
              <div className="text-xs text-slate-400">Tỉ lệ Trọng lực ({bodyB.nameVi} / {bodyA.nameVi})</div>
              <div className="text-xl font-bold text-white font-mono-tabular mt-1">
                {(bodyB.gravityMs2 / bodyA.gravityMs2).toFixed(2)}×
              </div>
            </div>
            <div className="rounded-xl bg-[#070b17] border border-slate-800/80 px-4 py-3">
              <div className="text-xs text-slate-400">Tỉ lệ Khối lượng</div>
              <div className="text-xl font-bold text-white font-mono-tabular mt-1">
                {bodyA.earthMassRatio > 0
                  ? (bodyB.earthMassRatio / bodyA.earthMassRatio).toFixed(2)
                  : '—'}
                ×
              </div>
            </div>
          </div>
        </section>

        {/* All 8 Planets Metric Ranking Chart */}
        <section className="rounded-2xl bg-[#0b1122] border border-slate-800 p-5 sm:p-6 space-y-5">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-xl font-semibold text-white">
                Biểu đồ Xếp hạng 8 Hành tinh theo Thứ tự Quỹ đạo
              </h2>
              <p className="text-xs text-slate-400 mt-1">{currentMetricInfo.description}</p>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {METRICS.map((m) => (
                <button
                  key={m.key}
                  type="button"
                  onClick={() => setActiveMetric(m.key)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                    activeMetric === m.key
                      ? 'bg-cyan-500 text-slate-950 font-semibold'
                      : 'bg-[#070b17] text-slate-300 border border-slate-800 hover:border-slate-600'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-3 pt-2">
            {planets.map((p) => {
              const val = getMetricValue(p, activeMetric);
              const pct = Math.max(2, (Math.abs(val) / maxVal) * 100);
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => onInspectIn3D(p.id)}
                  className="w-full text-left group grid grid-cols-12 items-center gap-3 py-1.5 rounded-lg hover:bg-slate-800/35 px-2 transition-colors cursor-pointer"
                >
                  <div className="col-span-4 sm:col-span-3 flex items-center gap-2 min-w-0">
                    <span className="font-mono-tabular text-xs text-slate-500">0{p.order}</span>
                    <span className="text-sm font-medium text-slate-100 group-hover:text-cyan-300 truncate">
                      {p.nameVi}
                    </span>
                    <span className="text-xs text-slate-500 hidden md:inline truncate">
                      {p.nameEn}
                    </span>
                  </div>
                  <div className="col-span-5 sm:col-span-7">
                    <div className="h-3 w-full rounded-full bg-[#070b17] border border-slate-800 overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{
                          width: `${pct}%`,
                          backgroundColor: p.accentColor,
                        }}
                      />
                    </div>
                  </div>
                  <div className="col-span-3 sm:col-span-2 text-right font-mono-tabular text-xs sm:text-sm text-slate-200">
                    {val.toLocaleString('vi-VN')} <span className="text-slate-400 text-xs">{currentMetricInfo.unit}</span>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
};
