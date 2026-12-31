import { ReactNode, useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { Game, Hud } from "./game/engine";
import { SHIP_NAMES, SHIP_UNLOCK, makeShip } from "./game/models";

function CraftViewer({ idx }: { idx: number }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const host = ref.current!;
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    renderer.setSize(300, 220, false);
    renderer.domElement.style.cssText = "width:100%;height:100%;display:block";
    host.appendChild(renderer.domElement);
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, 300 / 220, 0.1, 100);
    camera.position.set(0, 2.2, 7);
    camera.lookAt(0, 0, 0);
    scene.add(new THREE.HemisphereLight(0xdfe8ff, 0x6a2a9a, 1.6));
    const sun = new THREE.DirectionalLight(0xfff4e0, 2.4);
    sun.position.set(3, 5, 4);
    scene.add(sun);
    const ship = makeShip(idx);
    ship.group.rotation.y = -0.5;
    scene.add(ship.group);
    let raf = 0;
    const loop = () => {
      raf = requestAnimationFrame(loop);
      ship.group.rotation.y += 0.02;
      ship.group.position.y = Math.sin(Date.now() * 0.002) * 0.15;
      renderer.render(scene, camera);
    };
    loop();
    return () => {
      cancelAnimationFrame(raf);
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [idx]);
  return <div ref={ref} className="h-[220px] w-[300px] max-w-full" />;
}

type BIPEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };

function Btn({ children, onClick, className = "", label }: { children: ReactNode; onClick: () => void; className?: string; label?: string }) {
  return (
    <button
      aria-label={label}
      onClick={(e) => {
        e.currentTarget.blur(); // so Space keeps firing instead of re-clicking
        onClick();
      }}
      className={`comic-btn pointer-events-auto ${className}`}
    >
      {children}
    </button>
  );
}

type FsDoc = Document & { webkitFullscreenElement?: Element; webkitExitFullscreen?: () => void };
type FsEl = HTMLElement & { webkitRequestFullscreen?: () => void };
const fsElement = () => document.fullscreenElement ?? (document as FsDoc).webkitFullscreenElement;

export default function App() {
  const host = useRef<HTMLDivElement>(null);
  const fx = useRef<HTMLDivElement>(null);
  const game = useRef<Game | null>(null);
  const [hud, setHud] = useState<Hud | null>(null);
  const [error, setError] = useState(false);
  const [installEvt, setInstallEvt] = useState<BIPEvent | null>(null);
  const [standalone, setStandalone] = useState(false);
  const [isFs, setIsFs] = useState(false);
  const [notice, setNotice] = useState("");
  const [view, setView] = useState<"main" | "craft">("main");

  const toggleFullscreen = async () => {
    const doc = document as FsDoc;
    const el = document.documentElement as FsEl;
    try {
      if (fsElement()) {
        if (doc.exitFullscreen) await doc.exitFullscreen();
        else doc.webkitExitFullscreen?.();
      } else if (el.requestFullscreen) await el.requestFullscreen({ navigationUI: "hide" });
      else if (el.webkitRequestFullscreen) el.webkitRequestFullscreen();
      else setNotice("Add to Home Screen for fullscreen");
    } catch {
      setNotice("Fullscreen is blocked here. Open the game in its own tab.");
    }
  };

  useEffect(() => {
    if (!notice) return;
    const id = window.setTimeout(() => setNotice(""), 3000);
    return () => window.clearTimeout(id);
  }, [notice]);

  useEffect(() => {
    try {
      game.current = new Game(host.current!, fx.current!, setHud);
    } catch (e) {
      console.error(e);
      setError(true);
    }
    const nav = navigator as Navigator & { standalone?: boolean };
    setStandalone(window.matchMedia("(display-mode: standalone), (display-mode: fullscreen)").matches || nav.standalone === true);
    const onFs = () => setIsFs(!!fsElement());
    const onKey = (e: KeyboardEvent) => {
      if (e.code === "KeyF" && !e.repeat) toggleFullscreen();
    };
    document.addEventListener("fullscreenchange", onFs);
    document.addEventListener("webkitfullscreenchange", onFs);
    window.addEventListener("keydown", onKey);
    const onBip = (e: Event) => {
      e.preventDefault(); // keep the event so our own install button can use it
      setInstallEvt(e as BIPEvent);
    };
    window.addEventListener("beforeinstallprompt", onBip);
    return () => {
      window.removeEventListener("beforeinstallprompt", onBip);
      document.removeEventListener("fullscreenchange", onFs);
      document.removeEventListener("webkitfullscreenchange", onFs);
      window.removeEventListener("keydown", onKey);
      game.current?.dispose();
    };
  }, []);

  const g = () => game.current!;
  const doInstall = async () => {
    if (!installEvt) return;
    await installEvt.prompt();
    const choice = await installEvt.userChoice;
    if (choice.outcome === "accepted") setInstallEvt(null);
  };
  const inGame = hud?.phase === "playing" || hud?.phase === "paused";
  return (
    <div className="fixed inset-0 overflow-hidden bg-[#0b0626] text-white select-none touch-manipulation" onContextMenu={(e) => e.preventDefault()}>
      <div ref={host} className="absolute inset-0" />
      <div className="screen-fx pointer-events-none absolute inset-0" />
      <div ref={fx} className="pointer-events-none absolute inset-0 overflow-hidden" />

      {error && <div className="absolute inset-0 grid place-items-center p-8 text-center">Sorry, this game needs WebGL, which your browser could not start.</div>}

      {hud && inGame && (
        <div className="hud pointer-events-none absolute inset-0 flex flex-col justify-between p-3 sm:p-5">
          {/* top section: score left · wave/sector cleanly separated · controls right */}
          <div className="flex flex-col">
            <div className="grid grid-cols-[1fr_auto] items-start gap-2 sm:grid-cols-[1fr_auto_1fr] sm:gap-3">
              <div className="panel justify-self-start whitespace-nowrap">
                <div className="text-[8px] text-cyan-300 sm:text-[10px]">SCORE</div>
                <div className="text-sm leading-tight sm:text-xl">{hud.score.toString().padStart(7, "0")}</div>
              </div>
              <div className="panel col-span-2 row-start-2 justify-self-center whitespace-nowrap text-center sm:col-span-1 sm:col-start-2 sm:row-start-1">
                <div className="flex items-center justify-center gap-2 text-[10px] text-yellow-300 sm:flex-col sm:gap-0 sm:text-sm">
                  <span>LV {hud.level}</span>
                  <span className="text-[7px] tracking-widest text-fuchsia-300 sm:hidden">· {hud.theme}</span>
                </div>
                <div className="mx-auto mt-1 h-2 w-28 border-2 border-black bg-slate-700 sm:w-32">
                  <div className="h-full bg-yellow-300" style={{ width: `${hud.progress}%` }} />
                </div>
                <div className="mt-1 hidden text-[8px] tracking-widest text-fuchsia-300 sm:block">{hud.theme}</div>
              </div>
              <div className="col-start-2 row-start-1 flex gap-2 justify-self-end sm:col-start-3">
                {!standalone && (
                  <Btn label="Download app" onClick={() => (installEvt ? doInstall() : setNotice("Use your browser menu: Add to Home Screen to install"))} className="icon">📲</Btn>
                )}
                {!standalone && (
                  <Btn label={isFs ? "Exit fullscreen" : "Fullscreen"} onClick={toggleFullscreen} className="icon">{isFs ? "✕" : "⛶"}</Btn>
                )}
                <Btn label="Toggle music" onClick={() => g().toggleMute()} className="icon">{hud.muted ? "🔇" : "🔊"}</Btn>
                <Btn label={hud.phase === "paused" ? "Resume" : "Pause"} onClick={() => g().togglePause()} className="icon">
                  {hud.phase === "paused" ? "▶" : "❚❚"}
                </Btn>
              </div>
            </div>
            {hud.boss !== null && (
              <div className="mx-auto mt-2 w-full max-w-md">
                <div className="text-center text-[10px] text-pink-400">MOTHERSHIP</div>
                <div className="mt-1 h-4 border-[3px] border-black bg-slate-800">
                  <div className="h-full bg-pink-500" style={{ width: `${hud.boss}%` }} />
                </div>
              </div>
            )}
            {hud.banner && hud.phase === "playing" && (
              <div key={hud.banner} className="banner mt-2 text-center">{hud.banner}</div>
            )}
          </div>

          {/* bottom left: bomb above the shield — bottom right stays clean */}
          <div className="flex flex-col items-start gap-3">
            <Btn label="Drop bomb" onClick={() => {}} className="bomb">
              <span
                className="absolute inset-0 grid place-content-center"
                onPointerDown={(e) => {
                  e.preventDefault();
                  g().bomb();
                }}
              >
                <span className="text-2xl">💣</span>
                <span className="text-[10px]">x{hud.bombs}</span>
              </span>
            </Btn>
            <div className="panel">
              <div className="flex gap-1" aria-label={`Shield ${hud.hp} of 5`}>
                {Array.from({ length: 5 }, (_, i) => (
                  <span key={i} className={`h-4 w-4 -skew-x-12 border-2 border-black sm:h-5 sm:w-6 ${i < hud.hp ? (hud.hp <= 2 ? "animate-pulse bg-rose-500" : "bg-emerald-400") : "bg-slate-700"}`} />
                ))}
              </div>
              {hud.combo > 1 && <div className="mt-2 text-[10px] text-yellow-300">COMBO {hud.combo} · x{Math.min(8, 1 + Math.floor(hud.combo / 5))}</div>}
              {hud.triple > 0 && <div className="mt-2 text-[10px] text-sky-300">TRIPLE {hud.triple}s</div>}
              {hud.shield > 0 && <div className="mt-2 text-[10px] text-teal-300">AEGIS {hud.shield}s</div>}
              {hud.wing > 0 && <div className="mt-2 text-[10px] text-amber-300">WING {hud.wing}s</div>}
              {hud.rapid > 0 && <div className="mt-2 text-[10px] text-orange-300">RAPID {hud.rapid}s</div>}
              {hud.slow > 0 && <div className="mt-2 text-[10px] text-blue-300">SLOW-MO {hud.slow}s</div>}
              {hud.score2 > 0 && <div className="mt-2 text-[10px] text-fuchsia-300">2X SCORE {hud.score2}s</div>}
            </div>
          </div>
        </div>
      )}

      {hud && hud.phase !== "playing" && (
        <div className={`absolute inset-0 overflow-y-auto ${hud.phase === "menu" ? "" : "bg-black/55"}`}>
          <div className="flex min-h-full flex-col items-center justify-center gap-6 p-4 text-center">
            {hud.phase === "menu" && view === "main" && (
              <>
                <h1 className="title">STAR<br />PUNCH!</h1>
                <Btn onClick={() => g().start()} className="big">▶ PLAY</Btn>
                <Btn onClick={() => setView("craft")}>🚀 CHOOSE YOUR CRAFT</Btn>
                {!standalone && <Btn onClick={toggleFullscreen}>{isFs ? "✕ EXIT FULLSCREEN" : "⛶ FULLSCREEN"}</Btn>}
                {installEvt && !standalone && (
                  <Btn className="install" onClick={doInstall}>
                    📲 INSTALL APP
                  </Btn>
                )}
                {hud.best > 0 && <div className="panel text-[10px] text-yellow-300">BEST {hud.best}</div>}
              </>
            )}
            {hud.phase === "menu" && view === "craft" && (
              <>
                <h2 className="title small">CHOOSE<br />YOUR CRAFT</h2>
                <div className="panel p-2">
                  <CraftViewer idx={hud.ship} />
                </div>
                <div className="flex flex-wrap items-center justify-center gap-2">
                  {SHIP_NAMES.map((name, i) => {
                    const locked = hud.bosses < SHIP_UNLOCK[i];
                    const active = hud.ship === i;
                    return (
                      <button
                        key={name}
                        disabled={locked}
                        onClick={(e) => {
                          e.currentTarget.blur();
                          g().selectShip(i);
                        }}
                        className={`comic-btn ${active ? "big" : ""} ${locked ? "opacity-40" : ""}`}
                        style={{ fontSize: active ? "" : "0.85rem", padding: active ? "" : "0.2rem 0.7rem" }}
                      >
                        {locked ? `🔒 ${name}` : `${active ? "★ " : ""}${name}`}
                      </button>
                    );
                  })}
                </div>
                <div className="text-[8px] text-cyan-300">NEW SHIPS UNLOCK AFTER BOSSES</div>
                <Btn onClick={() => setView("main")}>← BACK</Btn>
              </>
            )}
            {hud.phase === "paused" && (
              <>
                <h2 className="title small">PAUSED</h2>
                <Btn onClick={() => g().togglePause()} className="big">RESUME</Btn>
                <Btn onClick={() => g().start()}>RESTART</Btn>
                <Btn onClick={() => { g().toMenu(); setView("main"); }}>EXIT TO MAIN MENU</Btn>
                {!standalone && <Btn onClick={toggleFullscreen}>{isFs ? "✕ EXIT FULLSCREEN" : "⛶ FULLSCREEN"}</Btn>}
              </>
            )}
            {hud.phase === "over" && (
              <>
                <h2 className="title small">GAME<br />OVER!</h2>
                <div className="panel space-y-3 text-xs">
                  <p>SCORE {hud.score}</p>
                  <p>REACHED WAVE {hud.level}</p>
                  <p className="text-yellow-300">{hud.score > 0 && hud.score >= hud.best ? "★ NEW BEST! ★" : `BEST ${hud.best}`}</p>
                </div>
                <Btn onClick={() => g().start()} className="big">PLAY AGAIN</Btn>
                {installEvt && !standalone && (
                  <Btn
                    className="install"
                    onClick={doInstall}
                  >
                    📲 INSTALL APP
                  </Btn>
                )}
              </>
            )}
          </div>
        </div>
      )}

      {notice && (
        <div role="status" className="panel pointer-events-none absolute inset-x-4 top-1/2 mx-auto max-w-sm text-center text-[10px] leading-relaxed text-yellow-300">
          {notice}
        </div>
      )}
    </div>
  );
}
