
"use client";

import { useEffect, useState, useRef } from "react";
import {
  Sun,
  Moon,
  Volume2,
  VolumeX,
  Maximize,
  Minimize,
  Menu,
  X,
  Info,
  Image as ImageIcon,
  Play,
  Pause,
  RotateCcw,
  Check,
} from "lucide-react";

const presets = [
  { label: "15 min", minutes: 15 },
  { label: "25 min", minutes: 25 },
  { label: "45 min", minutes: 45 },
  { label: "60 min", minutes: 60 },
];

const backgrounds = [
  {
    id: "beach",
    label: "Beach",
    video: "/videos/beach/beach-optimized.mp4",
    audio: "/audio/beach/beach.mp3",
    thumbnail: "/images/backgrounds/beach.jpg",
    description: "A slower rhythm by the sea",
    preview: "from-sky-300 via-cyan-200 to-amber-100",
    volume: 1,
  },
  {
    id: "fireplace",
    label: "Fireplace",
    video: "/videos/fireplace/fireplace-optimized.mp4",
    audio: "/audio/fireplace/fireplace.mp3",
    thumbnail: "/images/backgrounds/fireplace.jpg",
    description: "Warmth for a quiet evening",
    preview: "from-orange-900 via-amber-700 to-yellow-500",
    volume: 1,
  },
  {
    id: "forest",
    label: "Forest",
    video: "/videos/forest/forest-optimized.mp4",
    audio: "/audio/forest/forest.mp3",
    thumbnail: "/images/backgrounds/forest.jpg",
    description: "A little stillness among the trees",
    preview: "from-emerald-950 via-green-700 to-lime-300",
    volume: 1,
  },
  {
    id: "river",
    label: "River",
    video: "/videos/river/river-optimized.mp4",
    audio: "/audio/river/river.mp3",
    thumbnail: "/images/backgrounds/river.jpg",
    description: "Let the noise drift away",
    preview: "from-blue-950 via-blue-600 to-sky-300",
    volume: 0.35,
  },
];

// Samsung-style scrolling time picker
function WheelPicker({
  label,
  value,
  max,
  onChange,
}: {
  label: string;
  value: string;
  max: number;
  onChange: (value: string) => void;
}) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const scrollTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const selected = Math.min(max, Math.max(0, Number(value) || 0));
  const rowHeight = 48;

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTo({
        top: selected * rowHeight,
        behavior: "smooth",
      });
    }
  }, [selected]);

  useEffect(() => {
    return () => {
      if (scrollTimer.current) {
        clearTimeout(scrollTimer.current);
      }
    };
  }, []);

  return (
    <div className="flex flex-col items-center gap-3">
      <span className="text-xs font-medium tracking-[0.16em] text-[var(--muted)]">
        {label}
      </span>

      <div className="wheel-container">
        <div
          ref={scrollRef}
          className="wheel-scroll"
          onScroll={(e) => {
            if (scrollTimer.current) {
              clearTimeout(scrollTimer.current);
            }

            const element = e.currentTarget;

            scrollTimer.current = setTimeout(() => {
              const next = Math.min(
                max,
                Math.max(0, Math.round(element.scrollTop / rowHeight))
              );

              onChange(String(next).padStart(2, "0"));
            }, 120);
          }}
        >
          <div className="wheel-spacer" />

          {Array.from({ length: max + 1 }, (_, i) => (
            <button
              type="button"
              key={i}
              onClick={() => onChange(String(i).padStart(2, "0"))}
              className={`wheel-option ${selected === i ? "wheel-selected" : ""
                }`}
            >
              {String(i).padStart(2, "0")}
            </button>
          ))}

          <div className="wheel-spacer" />
        </div>
      </div>
    </div>
  );
}

export default function Home() {
  const [dark, setDark] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [activeSection, setActiveSection] = useState("about");
  const [muted, setMuted] = useState(true);
  const [fullscreen, setFullscreen] = useState(false);

  const [selectedBackground, setSelectedBackground] = useState<string | null>(
    null
  );

  const [duration, setDuration] = useState(25 * 60);
  const [remaining, setRemaining] = useState(25 * 60);
  const [running, setRunning] = useState(false);

  const [hours, setHours] = useState("00");
  const [minutes, setMinutes] = useState("25");

  const [customOpen, setCustomOpen] = useState(false);

  // Audio elements
  const alarmRef = useRef<HTMLAudioElement>(null);
  const ambientARef = useRef<HTMLAudioElement>(null);
  const ambientBRef = useRef<HTMLAudioElement>(null);

  // The two ambient players alternate during crossfades.
  const activeAmbientRef = useRef<HTMLAudioElement | null>(null);
  const standbyAmbientRef = useRef<HTMLAudioElement | null>(null);
  const crossfadeFrameRef = useRef<number | null>(null);
  const crossfadeBusyRef = useRef(false);
  const ambientBaseVolumeRef = useRef(1);
  const mutedRef = useRef(true);
  const alarmTriggered = useRef(false);

  const activeBackground = backgrounds.find(
    (background) => background.id === selectedBackground
  );

  // Format countdown
  const formatTime = (seconds: number) => {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = seconds % 60;

    return [h, m, s]
      .map((value) => String(value).padStart(2, "0"))
      .join(" : ");
  };

  // Theme
  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
  }, [dark]);

  // Keep both ambient players in sync with the mute control.
  useEffect(() => {
    mutedRef.current = muted;

    [ambientARef.current, ambientBRef.current].forEach((audio) => {
      if (audio) {
        audio.muted = muted;
      }
    });
  }, [muted]);

  // Ambient audio crossfade loop.
  // When the active track reaches its final 10 seconds,
  // the standby player starts from the beginning and fades in.

  // Ambient audio crossfade loop.
  // Wait for the standby player to be ready before fading.
  useEffect(() => {
    const playerA = ambientARef.current;
    const playerB = ambientBRef.current;

    if (!playerA || !playerB) return;

    const CROSSFADE_SECONDS = 10;
    const FADE_DURATION_MS = CROSSFADE_SECONDS * 1000;

    const clamp = (value: number) =>
      Math.max(0, Math.min(1, value));

    const beginCrossfade = async (current: HTMLAudioElement) => {
      if (crossfadeBusyRef.current) return;

      const next = standbyAmbientRef.current;

      if (
        !next ||
        next === current ||
        !current.src ||
        !next.src ||
        next.readyState < HTMLMediaElement.HAVE_FUTURE_DATA
      ) {
        return;
      }

      crossfadeBusyRef.current = true;

      if (crossfadeFrameRef.current !== null) {
        cancelAnimationFrame(crossfadeFrameRef.current);
        crossfadeFrameRef.current = null;
      }

      next.pause();
      next.currentTime = 0;
      next.volume = 0;
      next.muted = mutedRef.current;

      try {
        await next.play();
      } catch (error) {
        console.warn("Ambient crossfade playback failed:", error);

        next.pause();
        next.volume = 0;
        current.volume = ambientBaseVolumeRef.current;

        crossfadeBusyRef.current = false;
        return;
      }

      const fadeDuration = Math.min(
        FADE_DURATION_MS,
        Math.max(1000, (current.duration || CROSSFADE_SECONDS) * 1000)
      );

      const startedAt = performance.now();

      const fade = (now: number) => {
        const progress = clamp((now - startedAt) / fadeDuration);
        const baseVolume = clamp(ambientBaseVolumeRef.current);

        current.volume = clamp(baseVolume * (1 - progress));
        next.volume = clamp(baseVolume * progress);

        if (progress < 1) {
          crossfadeFrameRef.current = requestAnimationFrame(fade);
          return;
        }

        current.pause();
        current.currentTime = 0;
        current.volume = 0;

        next.volume = baseVolume;

        activeAmbientRef.current = next;
        standbyAmbientRef.current = current;

        crossfadeBusyRef.current = false;
        crossfadeFrameRef.current = null;
      };

      crossfadeFrameRef.current = requestAnimationFrame(fade);
    };

    const handleTimeUpdate = (event: Event) => {
      const current = event.currentTarget as HTMLAudioElement;

      if (
        current !== activeAmbientRef.current ||
        crossfadeBusyRef.current ||
        !Number.isFinite(current.duration) ||
        current.duration <= 0
      ) {
        return;
      }

      const timeLeft = current.duration - current.currentTime;

      if (timeLeft <= CROSSFADE_SECONDS && timeLeft > 0) {
        void beginCrossfade(current);
      }
    };

    playerA.addEventListener("timeupdate", handleTimeUpdate);
    playerB.addEventListener("timeupdate", handleTimeUpdate);

    return () => {
      playerA.removeEventListener("timeupdate", handleTimeUpdate);
      playerB.removeEventListener("timeupdate", handleTimeUpdate);

      if (crossfadeFrameRef.current !== null) {
        cancelAnimationFrame(crossfadeFrameRef.current);
        crossfadeFrameRef.current = null;
      }
    };
  }, []);


  // Accurate countdown
  useEffect(() => {
    if (!running) return;

    const endTime = Date.now() + remaining * 1000;

    const interval = window.setInterval(() => {
      const secondsLeft = Math.max(
        0,
        Math.ceil((endTime - Date.now()) / 1000)
      );

      setRemaining(secondsLeft);

      if (secondsLeft === 0) {
        setRunning(false);
      }
    }, 200);

    return () => window.clearInterval(interval);
  }, [running]);

  // Update browser tab title
  useEffect(() => {
    if (remaining === 0) {
      document.title = "Session complete | still.";
    } else if (running) {
      const tabTime = formatTime(remaining).replaceAll(" : ", ":");
      document.title = `${tabTime} | still.`;
    } else {
      document.title = "still. — A little space to focus";
    }
  }, [remaining, running]);

  // Screen Wake Lock
  useEffect(() => {
    if (!running) return;

    let wakeLock: WakeLockSentinel | null = null;
    let cancelled = false;

    const requestWakeLock = async () => {
      if (
        cancelled ||
        document.visibilityState !== "visible" ||
        !("wakeLock" in navigator)
      ) {
        return;
      }

      try {
        const lock = await navigator.wakeLock.request("screen");

        if (cancelled) {
          await lock.release();
          return;
        }

        wakeLock = lock;

        lock.addEventListener("release", () => {
          if (wakeLock === lock) {
            wakeLock = null;
          }
        });
      } catch (error) {
        console.warn("Screen Wake Lock unavailable:", error);
      }
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        requestWakeLock();
      } else if (wakeLock) {
        wakeLock.release().catch(() => { });
        wakeLock = null;
      }
    };

    requestWakeLock();

    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      cancelled = true;

      document.removeEventListener("visibilitychange", handleVisibilityChange);

      if (wakeLock) {
        wakeLock.release().catch(() => { });
        wakeLock = null;
      }
    };
  }, [running]);

  // Play alarm when countdown finishes.
  // Alarm is independent of ambient mute and crossfade.
  useEffect(() => {
    if (remaining === 0 && !alarmTriggered.current) {
      alarmTriggered.current = true;

      if (alarmRef.current) {
        alarmRef.current.currentTime = 0;

        alarmRef.current.play().catch((error) => {
          console.error("Could not play alarm:", error);
        });
      }
    }
  }, [remaining]);

  // Fullscreen state
  useEffect(() => {
    const handleFullscreen = () => {
      setFullscreen(Boolean(document.fullscreenElement));
    };

    document.addEventListener("fullscreenchange", handleFullscreen);

    return () =>
      document.removeEventListener("fullscreenchange", handleFullscreen);
  }, []);

  // Change background and load its matching ambient audio.
  const selectBackground = (id: string | null) => {
    setSelectedBackground(id);

    const playerA = ambientARef.current;
    const playerB = ambientBRef.current;

    if (!playerA || !playerB) return;

    // Stop any crossfade already in progress.
    if (crossfadeFrameRef.current !== null) {
      cancelAnimationFrame(crossfadeFrameRef.current);
      crossfadeFrameRef.current = null;
    }

    crossfadeBusyRef.current = false;

    [playerA, playerB].forEach((audio) => {
      audio.pause();
      audio.currentTime = 0;
      audio.volume = 0;
      audio.removeAttribute("src");
      audio.load();
    });

    activeAmbientRef.current = null;
    standbyAmbientRef.current = null;

    const background = backgrounds.find((item) => item.id === id);

    if (!background) return;

    const baseVolume = background.volume;

    ambientBaseVolumeRef.current = baseVolume;

    playerA.src = background.audio;
    playerA.muted = muted;
    playerA.volume = baseVolume;
    playerA.load();

    playerB.src = background.audio;
    playerB.muted = muted;
    playerB.volume = 0;
    playerB.load();

    activeAmbientRef.current = playerA;
    standbyAmbientRef.current = playerB;

    // Background selection is a user click, allowing playback.
    playerA.play().catch((error) => {
      console.warn("Ambient audio could not start:", error);
    });
  };

  // Mute/unmute ambient sound only.
  const toggleMute = () => {
    const nextMuted = !mutedRef.current;

    mutedRef.current = nextMuted;
    setMuted(nextMuted);

    [ambientARef.current, ambientBRef.current].forEach((audio) => {
      if (audio) {
        audio.muted = nextMuted;
      }
    });

    if (!nextMuted && activeAmbientRef.current) {
      activeAmbientRef.current.play().catch((error) => {
        console.warn("Ambient audio could not start:", error);
      });
    }
  };

  // Preset duration
  const selectDuration = (mins: number) => {
    if (running) return;

    const seconds = mins * 60;

    alarmTriggered.current = false;

    if (alarmRef.current) {
      alarmRef.current.pause();
      alarmRef.current.currentTime = 0;
    }

    setDuration(seconds);
    setRemaining(seconds);
    setHours(String(Math.floor(mins / 60)).padStart(2, "0"));
    setMinutes(String(mins % 60).padStart(2, "0"));
    setCustomOpen(false);
  };

  // Apply custom duration
  const applyCustomDuration = () => {
    if (running) return;

    const h = Number(hours);
    const m = Number(minutes);

    if (
      !Number.isInteger(h) ||
      !Number.isInteger(m) ||
      h < 0 ||
      h > 999 ||
      m < 0 ||
      m > 59 ||
      h * 60 + m <= 0
    ) {
      return;
    }

    const seconds = (h * 60 + m) * 60;

    alarmTriggered.current = false;

    if (alarmRef.current) {
      alarmRef.current.pause();
      alarmRef.current.currentTime = 0;
    }

    setDuration(seconds);
    setRemaining(seconds);
    setCustomOpen(false);
  };

  // Reset
  const resetTimer = () => {
    setRunning(false);
    setRemaining(duration);

    alarmTriggered.current = false;

    if (alarmRef.current) {
      alarmRef.current.pause();
      alarmRef.current.currentTime = 0;
    }
  };

  // Fullscreen
  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Fullscreen may be unavailable or denied.
    }
  };

  // Start / Pause
  const startPause = () => {
    if (remaining === 0) return;
    setRunning((previous) => !previous);
  };

  return (
    <main
      className={`relative min-h-screen overflow-hidden bg-[var(--background)] text-[var(--foreground)] transition-colors duration-300 ${activeBackground ? "has-video-background" : ""
        }`}
    >
      {/* Background video and readability overlay */}
      {activeBackground && (
        <>
          <video
            key={activeBackground.id}
            className="still-background-video"
            src={activeBackground.video}
            poster={activeBackground.thumbnail}
            autoPlay
            muted
            loop
            playsInline
            preload="none"
            width={1920}
            height={1080}
            aria-hidden="true"
          />

          <div
            className={`still-background-overlay ${dark ? "still-overlay-dark" : "still-overlay-light"
              }`}
            aria-hidden="true"
          />
        </>
      )}

      {/* Alarm audio */}
      <audio
        ref={alarmRef}
        src="/audio/alarm/synthwave.mp3"
        preload="auto"
      />

      {/* Two ambient audio players for seamless crossfading */}
      <audio ref={ambientARef} preload="auto" />
      <audio ref={ambientBRef} preload="auto" />

      {/* Main screen */}
      <div className="relative z-10 flex min-h-screen flex-col px-6 py-6 sm:px-10 sm:py-8">
        {/* Header */}
        <header className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">
              still<span className="text-[var(--muted)]">.</span>
            </h1>

            <p className="mt-1 text-xs tracking-wide text-[var(--muted)]">
              A LITTLE SPACE TO FOCUS
            </p>
          </div>

          <div className="flex items-center gap-2 sm:gap-4">
            <button
              onClick={toggleMute}
              aria-label={muted ? "Unmute ambient sound" : "Mute ambient sound"}
              title={muted ? "Unmute ambient sound" : "Mute ambient sound"}
              className="icon-button"
            >
              {muted ? <VolumeX size={19} /> : <Volume2 size={19} />}
            </button>

            <button
              onClick={toggleFullscreen}
              aria-label="Toggle fullscreen"
              title="Fullscreen"
              className="icon-button"
            >
              {fullscreen ? <Minimize size={19} /> : <Maximize size={19} />}
            </button>

            <button
              onClick={() => setSidebarOpen(true)}
              aria-label="Open menu"
              title="Menu"
              className="icon-button"
            >
              <Menu size={21} />
            </button>
          </div>
        </header>

        {/* Timer */}
        <section className="flex flex-1 flex-col items-center justify-center">
          <p className="mb-7 text-xs font-medium tracking-[0.25em] text-[var(--muted)]">
            {remaining === 0
              ? "SESSION COMPLETE"
              : running
                ? "FOCUS IN PROGRESS"
                : "MAKE TIME FOR YOURSELF"}
          </p>

          <div
            aria-live="off"
            className="w-full text-center font-light tracking-[-0.055em] tabular-nums"
            style={{
              fontSize: "clamp(2.8rem, 10vw, 8rem)",
              lineHeight: 1.1,
            }}
          >
            {formatTime(remaining)}
          </div>

          {/* Completion message */}
          <div
            aria-live="polite"
            className="mt-6 text-sm text-[var(--muted)]"
          >
            {remaining === 0 ? (
              <div className="flex flex-col items-center gap-3">
                <div className="flex items-center gap-2">
                  <Check size={17} />
                  <span>You've made time for yourself. Well done.</span>
                </div>
                <span className="text-xs">
                  Take a moment before your next session.
                </span>
              </div>
            ) : running ? (
              "Stay present. One thing at a time."
            ) : (
              "A little progress is still progress."
            )}
          </div>

          {/* Timer controls */}
          <div className="mt-12 flex items-center gap-4">
            <button
              onClick={startPause}
              disabled={remaining === 0}
              className="primary-button flex items-center gap-2"
            >
              {running ? <Pause size={17} /> : <Play size={17} />}
              {running ? "Pause" : "Start"}
            </button>

            <button
              onClick={resetTimer}
              className="secondary-button flex items-center gap-2"
            >
              <RotateCcw size={16} />
              Reset
            </button>
          </div>

          {/* Duration selection */}
          <div className="mt-14 flex flex-col items-center gap-5">
            <p className="text-xs font-medium tracking-[0.22em] text-[var(--muted)]">
              CHOOSE YOUR DURATION
            </p>

            <div className="flex flex-wrap justify-center gap-3">
              {presets.map((preset) => (
                <button
                  key={preset.minutes}
                  disabled={running}
                  onClick={() => selectDuration(preset.minutes)}
                  className={`duration-button ${duration === preset.minutes * 60 ? "duration-active" : ""
                    }`}
                >
                  {preset.label}
                </button>
              ))}

              <button
                disabled={running}
                onClick={() => setCustomOpen(true)}
                className={`duration-button ${customOpen ? "duration-active" : ""
                  }`}
              >
                Custom +
              </button>
            </div>
          </div>
        </section>

        {/* Footer */}
        <footer className="flex items-center justify-between text-sm text-[var(--muted)]">
          <span>still. © 2026</span>

          <button
            onClick={() => setDark(!dark)}
            className="flex items-center gap-2 rounded-full px-3 py-2 transition hover:bg-[var(--border)]"
          >
            {dark ? <Sun size={17} /> : <Moon size={17} />}
            {dark ? "Light mode" : "Dark mode"}
          </button>
        </footer>
      </div>

      {/* Custom duration modal */}
      {customOpen && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/45 p-5 backdrop-blur-md"
          onClick={() => setCustomOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="custom-title"
            onClick={(e) => e.stopPropagation()}
            className="custom-modal-glow"
          >
            <div className="custom-modal-card">
              <div className="flex items-center justify-between">
                <h2 id="custom-title" className="text-xl font-medium">
                  Set your focus time
                </h2>

                <button
                  onClick={() => setCustomOpen(false)}
                  className="icon-button"
                  aria-label="Close"
                >
                  <X size={20} />
                </button>
              </div>

              <p className="mt-2 text-sm text-[var(--muted)]">
                Choose how long you'd like to focus.
              </p>

              <div className="mt-9 grid grid-cols-2 gap-6">
                <WheelPicker
                  label="HOURS"
                  value={hours}
                  max={999}
                  onChange={setHours}
                />

                <WheelPicker
                  label="MINUTES"
                  value={minutes}
                  max={59}
                  onChange={setMinutes}
                />
              </div>

              <div className="mt-9 flex justify-end gap-3">
                <button
                  onClick={() => setCustomOpen(false)}
                  className="secondary-button"
                >
                  Cancel
                </button>

                <button
                  onClick={applyCustomDuration}
                  className="primary-button"
                >
                  Set timer
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Sidebar backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/30 backdrop-blur-[2px]"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed right-0 top-0 z-50 flex h-full w-full max-w-sm flex-col border-l border-[var(--border)] bg-[var(--surface)] p-7 transition-transform duration-300 ${sidebarOpen ? "translate-x-0" : "translate-x-full"
          }`}
        aria-hidden={!sidebarOpen}
      >
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-medium">Explore still.</h2>

          <button
            onClick={() => setSidebarOpen(false)}
            className="icon-button"
            aria-label="Close menu"
          >
            <X size={20} />
          </button>
        </div>

        <div className="mt-10 flex flex-col gap-2">
          <button
            onClick={() => setActiveSection("about")}
            className={`sidebar-link ${activeSection === "about" ? "sidebar-active" : ""
              }`}
          >
            <Info size={18} />
            About
          </button>

          <button
            onClick={() => setActiveSection("background")}
            className={`sidebar-link ${activeSection === "background" ? "sidebar-active" : ""
              }`}
          >
            <ImageIcon size={18} />
            Background
          </button>
        </div>

        <div className="mt-10 min-h-0 flex-1 overflow-y-auto border-t border-[var(--border)] pt-7">
          {activeSection === "about" ? (
            <>
              <h3 className="text-lg font-medium">A little space to focus.</h3>

              <p className="mt-4 text-sm leading-7 text-[var(--muted)]">
                still. is a simple, distraction-free focus timer. No accounts,
                no productivity tracking and no unnecessary distractions.
              </p>

              <p className="mt-4 text-sm leading-7 text-[var(--muted)]">
                Your timer runs locally in your browser. We don't need a
                database or user profile to help you focus.
              </p>

              <p className="mt-4 text-sm leading-7 text-[var(--muted)]">
                Choose a duration, start your session and give yourself some
                uninterrupted time.
              </p>
              <p className="mt-6 border-t border-[var(--border)] pt-5 text-xs leading-6 text-[var(--muted)]">
                Background videos and visual assets sourced from{" "}
                <a
                  href="https://www.pexels.com/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline underline-offset-4 hover:text-[var(--foreground)]"
                >
                  Pexels
                </a>
                . Credits to the respective creators for their beautiful work.
              </p>
            </>
          ) : (
            <>
              <div className="mb-6">
                <h3 className="text-lg font-medium">Your surroundings.</h3>
                <p className="mt-2 text-sm leading-6 text-[var(--muted)]">
                  Choose a scene to bring a little atmosphere to your focus
                  time.
                </p>
              </div>

              <div className="flex flex-col gap-3">
                <button
                  onClick={() => selectBackground(null)}
                  className={`background-choice ${selectedBackground === null
                    ? "background-choice-active"
                    : ""
                    }`}
                  aria-pressed={selectedBackground === null}
                >
                  <span className="background-preview background-preview-none">
                    <span className="h-5 w-5 rounded-full border border-current opacity-50" />
                  </span>

                  <span className="min-w-0 flex-1 text-left">
                    <span className="block text-sm font-medium">None</span>
                    <span className="mt-1 block text-xs text-[var(--muted)]">
                      Keep it simple
                    </span>
                  </span>

                  {selectedBackground === null && (
                    <Check size={17} className="shrink-0" />
                  )}
                </button>

                {backgrounds.map((background) => (
                  <button
                    key={background.id}
                    onClick={() => selectBackground(background.id)}
                    className={`background-choice ${selectedBackground === background.id
                      ? "background-choice-active"
                      : ""
                      }`}
                    aria-pressed={selectedBackground === background.id}
                  >
                    <img
                      src={background.thumbnail}
                      alt={`${background.label} background preview`}
                      className="background-preview"
                    />

                    <span className="min-w-0 flex-1 text-left">
                      <span className="block text-sm font-medium">
                        {background.label}
                      </span>
                      <span className="mt-1 block text-xs text-[var(--muted)]">
                        {background.description}
                      </span>
                    </span>

                    {selectedBackground === background.id && (
                      <Check size={17} className="shrink-0" />
                    )}
                  </button>
                ))}
              </div>

              <p className="mt-5 text-xs leading-5 text-[var(--muted)]">
                Ambient sound is muted by default. Use the volume control in the
                top bar whenever you'd like to hear it.
              </p>
            </>
          )}
        </div>

        <div className="mt-6 border-t border-[var(--border)] pt-5">
          <p className="text-sm text-[var(--muted)]">
            Take your time. You're doing fine.
          </p>
        </div>
      </aside>
    </main>
  );
}
