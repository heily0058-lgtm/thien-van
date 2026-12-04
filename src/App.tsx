import React, { useCallback, useEffect, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Eye,
  EyeOff,
  Layers,
  Navigation,
  Orbit,
  Pause,
  Play,
  Rocket,
  RotateCcw,
  Rows3,
  User,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { CELESTIAL_BODIES, SPACE_MISSIONS } from './data/solarSystemData';
import { LayoutMode, MissionTelemetry, SolarSystemCanvas } from './components/SolarSystemCanvas';
import { AppView, TopBar } from './components/TopBar';
import { PlanetDetailDrawer } from './components/PlanetDetailDrawer';
import { ComparisonLab } from './components/ComparisonLab';
import { CosmicPhenomenaView } from './components/CosmicPhenomenaView';
import { SpaceMissionGame } from './components/SpaceMissionGame';
import { PortalDirectory } from './components/PortalDirectory';
import { CosmicBackdrop } from './components/CosmicBackdrop';
import { AstronautSurfaceView } from './components/AstronautSurfaceView';
import { cosmicAudio } from './utils/soundEffects';
import { parseLocationRoute, toHashRoute } from './utils/appRouting';

export default function App() {
  const initialRoute = parseLocationRoute();
  const [activeView, setActiveView] = useState<AppView>(initialRoute.view);
  const [selectedBodyId, setSelectedBodyId] = useState<string | null>(
    initialRoute.view === 'explore' ? initialRoute.bodyId : null,
  );
  const [compareSeedId, setCompareSeedId] = useState<string | null>(
    initialRoute.view === 'compare' ? initialRoute.bodyId : null,
  );
  const [astronautBodyId, setAstronautBodyId] = useState<string>(
    initialRoute.view === 'astronaut' && initialRoute.bodyId ? initialRoute.bodyId : 'mars',
  );

  // 3D Simulation controls
  const [layoutMode, setLayoutMode] = useState<LayoutMode>('orbit');
  const [timeScale, setTimeScale] = useState<number>(1);
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const [showOrbits, setShowOrbits] = useState<boolean>(true);
  const [showLabels, setShowLabels] = useState<boolean>(true);
  const [showCutaway, setShowCutaway] = useState<boolean>(false);
  const [activeMissionId, setActiveMissionId] = useState<string | null>(null);
  const [followMission, setFollowMission] = useState<boolean>(false);
  const [missionTelemetry, setMissionTelemetry] = useState<MissionTelemetry | null>(null);
  const [dockCollapsed, setDockCollapsed] = useState<boolean>(false);
  const [audioEnabled, setAudioEnabled] = useState<boolean>(false);
  const [cameraResetTrigger, setCameraResetTrigger] = useState<number>(0);

  // Sync URL hash whenever activeView or active body changes
  useEffect(() => {
    const hashBodyId =
      activeView === 'explore'
        ? selectedBodyId
        : activeView === 'compare'
          ? compareSeedId
          : activeView === 'astronaut'
            ? astronautBodyId
            : null;
    const nextHash = toHashRoute(activeView, hashBodyId);
    if (window.location.hash !== nextHash) {
      window.history.replaceState(null, '', nextHash);
    }
  }, [activeView, selectedBodyId, compareSeedId, astronautBodyId]);

  // Listen to browser hash changes (Back/Forward or direct hash clicks)
  useEffect(() => {
    const onHashChange = () => {
      const parsed = parseLocationRoute();
      setActiveView(parsed.view);
      if (parsed.view === 'explore') {
        setSelectedBodyId(parsed.bodyId);
      } else if (parsed.view === 'compare') {
        setCompareSeedId(parsed.bodyId);
        setSelectedBodyId(null);
      } else if (parsed.view === 'astronaut') {
        if (parsed.bodyId) setAstronautBodyId(parsed.bodyId);
        setSelectedBodyId(null);
      } else {
        setSelectedBodyId(null);
      }
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const selectedBody = selectedBodyId
    ? CELESTIAL_BODIES.find((b) => b.id === selectedBodyId) || null
    : null;
  const activeMission = activeMissionId
    ? SPACE_MISSIONS.find((m) => m.id === activeMissionId) || null
    : null;

  const handleSelectBody = useCallback((id: string) => {
    setSelectedBodyId(id);
    setFollowMission(false);
    const body = CELESTIAL_BODIES.find((b) => b.id === id);
    if (body) {
      cosmicAudio.playSelectPlanet(body.order);
    }
  }, []);

  const handleInspectIn3D = useCallback((id: string) => {
    setActiveView('explore');
    setSelectedBodyId(id);
    setFollowMission(false);
    const body = CELESTIAL_BODIES.find((b) => b.id === id);
    if (body) {
      cosmicAudio.playSelectPlanet(body.order);
    }
  }, []);

  const handleEnterAstronautView = useCallback((id: string) => {
    setAstronautBodyId(id);
    setSelectedBodyId(null);
    setFollowMission(false);
    setActiveView('astronaut');
    const body = CELESTIAL_BODIES.find((b) => b.id === id);
    if (body) {
      cosmicAudio.playSelectPlanet(body.order);
    }
  }, []);

  const handleToggleCutaway = useCallback(() => {
    setShowCutaway((prev) => {
      const next = !prev;
      if (next && !selectedBodyId) {
        setSelectedBodyId('earth');
        setFollowMission(false);
      }
      return next;
    });
  }, [selectedBodyId]);

  const handleSelectMission = useCallback((missionId: string | null) => {
    setActiveMissionId(missionId);
    if (missionId) {
      setLayoutMode('orbit');
      setIsPaused(false);
      setSelectedBodyId(null);
      setFollowMission(true);
    } else {
      setFollowMission(false);
      setMissionTelemetry(null);
    }
  }, []);

  const handleCompareBody = useCallback((id: string) => {
    setCompareSeedId(id);
    setSelectedBodyId(null);
    setActiveView('compare');
  }, []);

  const handleResetView = useCallback(() => {
    setSelectedBodyId(null);
    setFollowMission(false);
    setCameraResetTrigger((c) => c + 1);
  }, []);

  const handleToggleAudio = () => {
    const next = cosmicAudio.toggle();
    setAudioEnabled(next);
  };

  return (
    <div className="min-h-screen bg-[#04060d] text-slate-100">
      <TopBar activeView={activeView} onChangeView={setActiveView} />
      {activeView !== 'explore' && activeView !== 'astronaut' && <CosmicBackdrop />}

      {/* Main 3D Solar System Explorer View */}
      {activeView === 'explore' && (
        <main className="relative w-screen h-screen pt-16 overflow-hidden">
          <SolarSystemCanvas
            selectedId={selectedBodyId}
            layoutMode={layoutMode}
            timeScale={timeScale}
            isPaused={isPaused}
            showOrbits={showOrbits}
            showLabels={showLabels}
            showCutaway={showCutaway}
            activeMissionId={activeMissionId}
            followMission={followMission}
            cameraResetTrigger={cameraResetTrigger}
            onSelectBody={handleSelectBody}
            onHoverBody={() => {}}
            onMissionTelemetry={setMissionTelemetry}
          />

          {/* Compact Top-Left Instruction Title when no planet selected and no active mission */}
          {!selectedBody && !activeMission && (
            <div className="pointer-events-none absolute top-20 left-4 sm:left-6 z-20 max-w-md hidden sm:block">
              <div className="text-[11px] font-medium text-cyan-300">
                Mô phỏng Thiên văn 3D · Chuẩn dữ liệu NASA
              </div>
              <h1 className="font-display text-xl lg:text-2xl font-bold text-white mt-0.5 text-balance">
                Khám Phá Hệ Mặt Trời
              </h1>
              <p className="text-xs text-slate-300 mt-1">
                Kéo để xoay góc nhìn · Cuộn để thu phóng · Nhấp vào bất kỳ hành tinh nào để xem chi tiết &amp; mặt cắt.
              </p>
            </div>
          )}

          {/* Active Space Mission Trajectory Telemetry Card (Top-Left, no backdrop-filter) */}
          {!selectedBody && activeMission && (
            <div className="absolute top-20 left-4 sm:left-6 z-20 w-[min(360px,calc(100vw-2rem))] rounded-xl bg-[#090f1f]/95 border border-slate-700/80 p-3.5 shadow-2xl space-y-2.5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-[11px] font-medium text-cyan-300 flex items-center gap-1.5">
                    <Rocket className="w-3.5 h-3.5" />
                    <span>
                      {activeMission.agency} · Phóng năm {activeMission.launchYear}
                    </span>
                  </div>
                  <h2 className="font-display text-base font-bold text-white mt-0.5">
                    {activeMission.nameVi}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => handleSelectMission(null)}
                  aria-label="Tắt mô phỏng sứ mệnh"
                  className="w-7 h-7 rounded-lg border border-slate-700 text-slate-300 hover:text-white hover:bg-slate-800 flex items-center justify-center shrink-0 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              {missionTelemetry && missionTelemetry.missionId === activeMission.id && (
                <div className="grid grid-cols-3 gap-2 rounded-lg bg-[#050914] border border-slate-800 px-2.5 py-2 text-xs">
                  <div>
                    <div className="text-[10px] text-slate-400">Chặng bay</div>
                    <div className="font-semibold text-white truncate">
                      {missionTelemetry.legLabelVi}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-slate-400">Cự ly Mặt Trời</div>
                    <div className="font-mono-tabular font-semibold text-cyan-300">
                      {missionTelemetry.distAU.toFixed(2)} AU
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-slate-400">Vận tốc</div>
                    <div className="font-mono-tabular font-semibold text-amber-300">
                      {missionTelemetry.speedKms.toFixed(1)} km/s
                    </div>
                  </div>
                </div>
              )}

              <p className="text-xs text-slate-300 leading-relaxed">{activeMission.objectiveVi}</p>
              <p className="text-[11px] text-slate-400 leading-relaxed">
                {activeMission.trajectoryNoteVi}
              </p>

              <div className="flex items-center gap-2 pt-0.5">
                <button
                  type="button"
                  onClick={() => setFollowMission((f) => !f)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-medium cursor-pointer ${
                    followMission
                      ? 'bg-cyan-500/20 border-cyan-400/50 text-cyan-200'
                      : 'bg-[#0e172d] border-slate-700 text-slate-300 hover:text-white'
                  }`}
                >
                  <Navigation className="w-3.5 h-3.5" />
                  <span>{followMission ? 'Đang bám tàu' : 'Theo tàu vũ trụ'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleEnterAstronautView(activeMission.targetBodyId)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-semibold cursor-pointer"
                >
                  <User className="w-3.5 h-3.5" />
                  <span>Hạ cánh mục tiêu</span>
                </button>
              </div>
            </div>
          )}

          {/* Selected Planet Detail Drawer */}
          {selectedBody && (
            <PlanetDetailDrawer
              body={selectedBody}
              showCutaway={showCutaway}
              onToggleCutaway={() => setShowCutaway((v) => !v)}
              onEnterAstronautView={handleEnterAstronautView}
              onClose={() => setSelectedBodyId(null)}
              onSelectBody={handleSelectBody}
              onCompareBody={handleCompareBody}
              onOpenPhenomena={() => {
                setSelectedBodyId(null);
                setActiveView('phenomena');
              }}
            />
          )}

          {/* Collapsible Bottom Control Dock (Zero backdrop-filter over WebGL) */}
          <div
            className={`fixed bottom-4 left-1/2 -translate-x-1/2 z-20 w-[min(940px,95vw)] transition-transform duration-300 ${
              selectedBody ? 'hidden lg:block lg:left-[calc(50%-230px)] lg:w-[min(720px,calc(100vw-510px))]' : ''
            } ${dockCollapsed ? 'translate-y-[calc(100%+16px)]' : 'translate-y-0'}`}
          >
            {/* Collapse / Expand Toggle Handle */}
            <div className="flex justify-center mb-1.5">
              <button
                type="button"
                onClick={() => setDockCollapsed((c) => !c)}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-t-lg bg-[#090f1f]/95 border border-b-0 border-slate-700/80 text-[11px] font-medium text-slate-300 hover:text-white cursor-pointer"
              >
                {dockCollapsed ? (
                  <>
                    <ChevronUp className="w-3.5 h-3.5" />
                    <span>Mở bảng điều khiển</span>
                  </>
                ) : (
                  <>
                    <ChevronDown className="w-3.5 h-3.5" />
                    <span>Ẩn bảng điều khiển</span>
                  </>
                )}
              </button>
            </div>

            {/* Unified Control Surface */}
            <div className="rounded-2xl bg-[#090f1f]/96 border border-slate-700/80 px-3 py-2.5 shadow-2xl space-y-2.5">
              {/* Row 1: Quick Planet Order & Selection Strip */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                {CELESTIAL_BODIES.map((b) => {
                  const active = selectedBodyId === b.id;
                  return (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => handleSelectBody(b.id)}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 min-h-[36px] rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                        active
                          ? 'bg-cyan-500 text-slate-950 font-semibold'
                          : 'bg-[#0e172d] text-slate-200 hover:bg-slate-800 border border-slate-800'
                      }`}
                    >
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: b.accentColor }}
                      />
                      <span>{b.nameVi}</span>
                    </button>
                  );
                })}
              </div>

              {/* Row 2: Simulation Controls */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t border-slate-800/80">
                {/* Orbit vs Ordered Scale Lineup Mode */}
                <div className="inline-flex p-0.5 rounded-lg bg-[#060a14] border border-slate-800">
                  <button
                    type="button"
                    onClick={() => setLayoutMode('orbit')}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                      layoutMode === 'orbit'
                        ? 'bg-cyan-500/20 text-cyan-300'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    <Orbit className="w-3.5 h-3.5" />
                    <span>Quỹ đạo 3D</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setLayoutMode('lineup')}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                      layoutMode === 'lineup'
                        ? 'bg-cyan-500/20 text-cyan-300'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    <Rows3 className="w-3.5 h-3.5" />
                    <span>Thứ tự & Kích cỡ</span>
                  </button>
                </div>

                {/* Playback & Speed */}
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setIsPaused((p) => !p)}
                    aria-label={isPaused ? 'Tiếp tục' : 'Tạm dừng'}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#0e172d] border border-slate-800 text-xs text-slate-200 hover:border-slate-600 cursor-pointer"
                  >
                    {isPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
                    <span className="hidden sm:inline">{isPaused ? 'Chạy' : 'Dừng'}</span>
                  </button>

                  {[0.5, 1, 2, 4].map((spd) => (
                    <button
                      key={spd}
                      type="button"
                      onClick={() => {
                        setTimeScale(spd);
                        setIsPaused(false);
                      }}
                      className={`px-2 py-1.5 rounded-lg text-xs font-mono-tabular transition-colors cursor-pointer ${
                        timeScale === spd && !isPaused
                          ? 'bg-slate-700 text-white'
                          : 'bg-[#0e172d] text-slate-400 hover:text-white'
                      }`}
                    >
                      {spd}×
                    </button>
                  ))}
                </div>

                {/* Toggles, Cutaway, Missions, EVA & Reset */}
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setShowOrbits((v) => !v)}
                    className={`px-2.5 py-1.5 rounded-lg text-xs border transition-colors cursor-pointer ${
                      showOrbits
                        ? 'bg-[#0e172d] border-cyan-500/40 text-cyan-300'
                        : 'bg-[#0e172d] border-slate-800 text-slate-400'
                    }`}
                  >
                    Quỹ đạo
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowLabels((v) => !v)}
                    aria-label="Ẩn hoặc hiện tên hành tinh"
                    className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs border transition-colors cursor-pointer ${
                      showLabels
                        ? 'bg-[#0e172d] border-cyan-500/40 text-cyan-300'
                        : 'bg-[#0e172d] border-slate-800 text-slate-400'
                    }`}
                  >
                    {showLabels ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                    <span className="hidden sm:inline">Tên</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleToggleCutaway}
                    title="Xem mặt cắt cấu trúc bên trong hành tinh"
                    className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs border transition-colors cursor-pointer ${
                      showCutaway
                        ? 'bg-amber-500/20 border-amber-400/50 text-amber-200'
                        : 'bg-[#0e172d] border-slate-800 text-slate-300 hover:border-slate-600'
                    }`}
                  >
                    <Layers className="w-3.5 h-3.5" />
                    <span>Mặt cắt 3D</span>
                  </button>

                  <label className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[#0e172d] border border-slate-800 text-xs text-slate-200">
                    <Rocket className="w-3.5 h-3.5 text-cyan-300 shrink-0" />
                    <select
                      aria-label="Chọn sứ mệnh không gian"
                      value={activeMissionId || ''}
                      onChange={(e) => handleSelectMission(e.target.value || null)}
                      className="bg-transparent text-xs text-slate-200 focus:outline-none cursor-pointer max-w-[145px]"
                    >
                      <option value="" className="bg-[#090f1f]">
                        Sứ mệnh: Tắt
                      </option>
                      {SPACE_MISSIONS.map((m) => (
                        <option key={m.id} value={m.id} className="bg-[#090f1f]">
                          {m.nameVi}
                        </option>
                      ))}
                    </select>
                  </label>

                  <button
                    type="button"
                    onClick={() =>
                      handleEnterAstronautView(
                        selectedBodyId || activeMission?.targetBodyId || astronautBodyId,
                      )
                    }
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-semibold transition-colors cursor-pointer"
                  >
                    <User className="w-3.5 h-3.5" />
                    <span>Phi hành gia</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleToggleAudio}
                    aria-label={audioEnabled ? 'Tắt âm thanh vũ trụ' : 'Bật âm thanh vũ trụ'}
                    className={`inline-flex items-center justify-center w-8 h-8 rounded-lg border transition-colors cursor-pointer ${
                      audioEnabled
                        ? 'bg-cyan-500/15 border-cyan-500/50 text-cyan-300'
                        : 'bg-[#0e172d] border-slate-800 text-slate-400 hover:text-white'
                    }`}
                  >
                    {audioEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
                  </button>

                  <button
                    type="button"
                    onClick={handleResetView}
                    aria-label="Đặt lại góc nhìn toàn cảnh"
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#0e172d] border border-slate-800 text-xs text-slate-300 hover:text-white hover:border-slate-600 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Toàn cảnh</span>
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Floating Re-open Handle when dock is collapsed */}
          {dockCollapsed && (
            <button
              type="button"
              onClick={() => setDockCollapsed(false)}
              className="fixed bottom-4 left-1/2 -translate-x-1/2 z-20 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#090f1f]/95 border border-slate-700 text-xs font-medium text-slate-200 hover:text-white shadow-xl cursor-pointer"
            >
              <ChevronUp className="w-4 h-4" />
              <span>Hiện bảng điều khiển</span>
            </button>
          )}
        </main>
      )}

      {/* First-Person Astronaut Suit Planetary Exploration View */}
      {activeView === 'astronaut' && (
        <AstronautSurfaceView
          bodyId={astronautBodyId}
          onChangeBody={setAstronautBodyId}
          onBackToOrbit={handleInspectIn3D}
        />
      )}

      {/* Cosmic Phenomena & Planetary Formation View */}
      {activeView === 'phenomena' && <CosmicPhenomenaView onInspectIn3D={handleInspectIn3D} />}

      {/* Comparison View */}
      {activeView === 'compare' && (
        <ComparisonLab initialBodyId={compareSeedId} onInspectIn3D={handleInspectIn3D} />
      )}

      {/* Interactive Educational Space Game View */}
      {activeView === 'game' && <SpaceMissionGame onInspectIn3D={handleInspectIn3D} />}

      {/* Bilingual Glossary & Connected Portal Directory */}
      {activeView === 'portal' && (
        <PortalDirectory
          onNavigateView={setActiveView}
          onInspectIn3D={handleInspectIn3D}
        />
      )}
    </div>
  );
}
