import React from "react";
import {
  AbsoluteFill,
  Audio,
  staticFile,
  Sequence,
  interpolate,
  interpolateColors,
  random,
  spring,
  useCurrentFrame,
  useVideoConfig,
  Easing,
} from "remotion";
import { loadFont as loadNastaliq } from "@remotion/google-fonts/NotoNastaliqUrdu";
import { loadFont as loadNaskh } from "@remotion/google-fonts/NotoNaskhArabic";

const { fontFamily: NASTALIQ } = loadNastaliq("normal", {
  weights: ["400", "700"],
  subsets: ["arabic", "latin"],
});
const { fontFamily: NASKH } = loadNaskh("normal", {
  weights: ["400", "700"],
  subsets: ["arabic", "latin"],
});

// ---------------------------------------------------------------------------
// Timeline (30 fps, 1080x1920)
// ---------------------------------------------------------------------------
export const AASMAN_FPS = 30;
const S = {
  hook: [0, 200],
  white: [200, 500],
  waves: [500, 830],
  scatter: [830, 1280],
  aha: [1280, 1590],
  sunset: [1590, 1980],
} as const;
export const AASMAN_DURATION = S.sunset[1];

const BLUE = "#5EC8FF";
const RED = "#FF5A4E";
const GOLD = "#FFC861";

// ---------------------------------------------------------------------------
// Shared pieces
// ---------------------------------------------------------------------------

/** Continuous sky behind every scene: day -> night lab -> day -> sunset. */
const Sky: React.FC = () => {
  const f = useCurrentFrame();
  const stops = [0, 190, 235, 1290, 1510, 1600, 1760, 1980];
  const top = interpolateColors(f, stops, [
    "#2F8BE6", "#2F8BE6", "#070B1F", "#070B1F", "#2F8BE6", "#2F8BE6", "#3A2A73", "#241036",
  ]);
  const bottom = interpolateColors(f, stops, [
    "#BFE6FF", "#BFE6FF", "#151E46", "#151E46", "#BFE6FF", "#BFE6FF", "#FF8A3D", "#E0412E",
  ]);
  const night = interpolate(f, [190, 235, 1290, 1450], [0, 1, 1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  return (
    <AbsoluteFill style={{ background: `linear-gradient(180deg, ${top} 0%, ${bottom} 100%)` }}>
      <svg width={1080} height={1920} style={{ position: "absolute", opacity: night }}>
        {new Array(90).fill(0).map((_, i) => {
          const x = random(`sx${i}`) * 1080;
          const y = random(`sy${i}`) * 1920;
          const tw = 0.4 + 0.6 * Math.abs(Math.sin(f / 20 + i));
          return <circle key={i} cx={x} cy={y} r={1 + random(`sr${i}`) * 1.8} fill="#fff" opacity={0.5 * tw} />;
        })}
      </svg>
    </AbsoluteFill>
  );
};

/** Fades a whole scene in and out so cuts feel soft. */
const SceneFade: React.FC<{ duration: number; children: React.ReactNode }> = ({ duration, children }) => {
  const f = useCurrentFrame();
  const o = interpolate(f, [0, 12, duration - 12, duration], [0, 1, 1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  return <AbsoluteFill style={{ opacity: o }}>{children}</AbsoluteFill>;
};

/** Renders "*word*" segments in the accent colour. */
const Rich: React.FC<{ text: string; accent: string }> = ({ text, accent }) => (
  <>
    {text.split("*").map((seg, i) =>
      i % 2 === 1 ? (
        <span key={i} style={{ color: accent, textShadow: `0 0 24px ${accent}88` }}>
          {seg}
        </span>
      ) : (
        <span key={i}>{seg}</span>
      ),
    )}
  </>
);

/** Urdu headline at the top of the frame. */
const Headline: React.FC<{ text: string; accent: string; at?: number; size?: number }> = ({
  text,
  accent,
  at = 6,
  size = 92,
}) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = spring({ frame: f - at, fps, config: { damping: 14, stiffness: 120 } });
  return (
    <div
      style={{
        position: "absolute",
        top: 150,
        left: 60,
        right: 60,
        direction: "rtl",
        textAlign: "center",
        fontFamily: NASTALIQ,
        fontWeight: 700,
        fontSize: size,
        lineHeight: 2.0,
        color: "#fff",
        opacity: s,
        transform: `translateY(${(1 - s) * -40}px) scale(${0.9 + 0.1 * s})`,
        textShadow: "0 6px 30px rgba(0,0,0,0.45)",
      }}
    >
      <Rich text={text} accent={accent} />
    </div>
  );
};

/** The narration, shown as captions that appear line by line (the video is silent). */
const Captions: React.FC<{ lines: { t: number; text: string }[]; accent: string }> = ({ lines, accent }) => {
  const f = useCurrentFrame();
  return (
    <div
      style={{
        position: "absolute",
        left: 50,
        right: 50,
        bottom: 150,
        padding: "34px 40px 44px",
        borderRadius: 36,
        background: "rgba(6, 10, 30, 0.68)",
        border: "1px solid rgba(255,255,255,0.14)",
        direction: "rtl",
        textAlign: "center",
        fontFamily: NASTALIQ,
        fontSize: 54,
        lineHeight: 2.05,
        color: "#F4F7FF",
      }}
    >
      {lines.map((l, i) => {
        const o = interpolate(f, [l.t, l.t + 12], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
        const y = interpolate(f, [l.t, l.t + 14], [24, 0], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
          easing: Easing.out(Easing.cubic),
        });
        return (
          <div key={i} style={{ opacity: o, transform: `translateY(${y}px)` }}>
            <Rich text={l.text} accent={accent} />
          </div>
        );
      })}
    </div>
  );
};

const Label: React.FC<{ x: number; y: number; color: string; text: string; o: number; size?: number }> = ({
  x,
  y,
  color,
  text,
  o,
  size = 40,
}) => (
  <div
    style={{
      position: "absolute",
      left: x,
      top: y,
      transform: "translate(-50%, -50%)",
      direction: "rtl",
      whiteSpace: "nowrap",
      fontFamily: NASKH,
      fontWeight: 700,
      fontSize: size,
      color,
      opacity: o,
      textShadow: "0 2px 14px rgba(0,0,0,0.6)",
    }}
  >
    {text}
  </div>
);

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

// ---------------------------------------------------------------------------
// Scene 1 — Hook
// ---------------------------------------------------------------------------
const Hook: React.FC = () => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const q = spring({ frame: f - 4, fps, config: { damping: 7, stiffness: 90 } });
  const wobble = Math.sin(f / 9) * 4 * q;
  return (
    <SceneFade duration={200}>
      {/* drifting clouds */}
      <svg width={1080} height={1920} style={{ position: "absolute" }}>
        <defs>
          <filter id="cloudBlur">
            <feGaussianBlur stdDeviation="18" />
          </filter>
        </defs>
        {[0, 1, 2, 3].map((i) => {
          const x = ((random(`c${i}`) * 1400 + f * (0.8 + i * 0.3)) % 1500) - 250;
          const y = 380 + i * 330;
          return (
            <g key={i} filter="url(#cloudBlur)" opacity={0.75}>
              <ellipse cx={x} cy={y} rx={190} ry={60} fill="#fff" />
              <ellipse cx={x + 90} cy={y - 40} rx={120} ry={70} fill="#fff" />
              <ellipse cx={x - 80} cy={y - 25} rx={100} ry={55} fill="#fff" />
            </g>
          );
        })}
      </svg>
      <div
        style={{
          position: "absolute",
          top: 520,
          width: "100%",
          textAlign: "center",
          fontFamily: NASKH,
          fontWeight: 700,
          fontSize: 520,
          lineHeight: 1,
          color: "#fff",
          opacity: q,
          transform: `scale(${q}) rotate(${wobble}deg)`,
          textShadow: "0 20px 80px rgba(10,40,120,0.45)",
        }}
      >
        ؟
      </div>
      <Headline text="آسمان *نیلا* کیوں ہے؟" accent="#0B3D91" at={20} size={104} />
      <Captions
        accent="#7FD6FF"
        lines={[
          { t: 10, text: "آپ نے ہزار بار آسمان دیکھا ہوگا…" },
          { t: 98, text: "لیکن کبھی سوچا، یہ *نیلا* ہی کیوں ہے؟" },
        ]}
      />
    </SceneFade>
  );
};

// ---------------------------------------------------------------------------
// Scene 2 — White light holds every colour
// ---------------------------------------------------------------------------
const RAINBOW = ["#FF3B30", "#FF8A00", "#FFD60A", "#34C759", "#2AA8FF", "#3D5AFE", "#8E44EC"];

const WhiteLight: React.FC = () => {
  const f = useCurrentFrame();
  const beam = interpolate(f, [15, 55], [0, 1], { ...clamp, easing: Easing.out(Easing.quad) });
  const beamLen = 330;
  return (
    <SceneFade duration={300}>
      <Headline text="*سفید* روشنی = سارے رنگ" accent="#FFFFFF" size={78} />
      <svg width={1080} height={1920} style={{ position: "absolute" }}>
        <defs>
          <radialGradient id="sunGlow">
            <stop offset="0%" stopColor="#FFF6C8" />
            <stop offset="45%" stopColor="#FFD24A" />
            <stop offset="100%" stopColor="#FFB300" stopOpacity={0} />
          </radialGradient>
          <linearGradient id="prismFill" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#ffffff" stopOpacity={0.35} />
            <stop offset="100%" stopColor="#9fd8ff" stopOpacity={0.12} />
          </linearGradient>
        </defs>
        {/* sun */}
        <g transform={`translate(190 760) rotate(${f * 0.6})`}>
          {new Array(12).fill(0).map((_, i) => (
            <rect key={i} x={-6} y={-150} width={12} height={40} rx={6} fill="#FFD24A" opacity={0.8}
              transform={`rotate(${i * 30})`} />
          ))}
        </g>
        <circle cx={190} cy={760} r={150} fill="url(#sunGlow)" />
        <circle cx={190} cy={760} r={78} fill="#FFE27A" />
        {/* white beam into prism */}
        <line x1={260} y1={800} x2={260 + 0.8 * beamLen * beam} y2={800 + 0.6 * beamLen * beam}
          stroke="#fff" strokeWidth={22} strokeLinecap="round" style={{ filter: "drop-shadow(0 0 16px #fff)" }} />
        {/* rainbow fan out of the prism */}
        {RAINBOW.map((c, i) => {
          const p = interpolate(f, [150 + i * 6, 200 + i * 6], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
          const x0 = 640, y0 = 1020;
          const x1 = 1040, y1 = 1000 + i * 48;
          return (
            <line key={c} x1={x0} y1={y0} x2={x0 + (x1 - x0) * p} y2={y0 + (y1 - y0) * p}
              stroke={c} strokeWidth={16} strokeLinecap="round" opacity={0.95} />
          );
        })}
        {/* prism */}
        <polygon points="560,830 420,1100 700,1100" fill="url(#prismFill)" stroke="#E8F6FF" strokeWidth={6}
          strokeLinejoin="round" />
      </svg>
      <Label x={190} y={560} color={GOLD} text="سورج" o={interpolate(f, [10, 25], [0, 1], clamp)} />
      <Label x={560} y={1170} color="#E8F6FF" text="منشور (prism)" size={34} o={interpolate(f, [40, 55], [0, 1], clamp)} />
      <Captions
        accent="#FFFFFF"
        lines={[
          { t: 12, text: "سورج کی روشنی نیلی نہیں، *سفید* ہوتی ہے۔" },
          { t: 178, text: "اور اس میں *سارے رنگ* چھپے ہوتے ہیں۔" },
        ]}
      />
    </SceneFade>
  );
};

// ---------------------------------------------------------------------------
// Scene 3 — Red waves are long, blue waves are short
// ---------------------------------------------------------------------------
const wavePath = (cy: number, amp: number, lambda: number, phase: number) => {
  let d = "";
  for (let x = 70; x <= 1010; x += 4) {
    const y = cy + amp * Math.sin((2 * Math.PI * x) / lambda - phase);
    d += `${x === 70 ? "M" : "L"}${x},${y.toFixed(1)} `;
  }
  return d;
};

const Waves: React.FC = () => {
  const f = useCurrentFrame();
  const redReveal = interpolate(f, [70, 130], [0, 1], { ...clamp, easing: Easing.inOut(Easing.cubic) });
  const blueReveal = interpolate(f, [170, 230], [0, 1], { ...clamp, easing: Easing.inOut(Easing.cubic) });
  return (
    <SceneFade duration={330}>
      <Headline text="ہر رنگ = ایک *لہر*" accent={BLUE} />
      <svg width={1080} height={1920} style={{ position: "absolute" }}>
        <defs>
          <clipPath id="redClip">
            <rect x={0} y={0} width={70 + 940 * redReveal} height={1920} />
          </clipPath>
          <clipPath id="blueClip">
            <rect x={0} y={0} width={70 + 940 * blueReveal} height={1920} />
          </clipPath>
        </defs>
        <path d={wavePath(720, 95, 420, f * 0.07)} stroke={RED} strokeWidth={12} fill="none"
          strokeLinecap="round" clipPath="url(#redClip)" style={{ filter: `drop-shadow(0 0 14px ${RED})` }} />
        <path d={wavePath(1060, 60, 150, f * 0.2)} stroke={BLUE} strokeWidth={10} fill="none"
          strokeLinecap="round" clipPath="url(#blueClip)" style={{ filter: `drop-shadow(0 0 14px ${BLUE})` }} />
      </svg>
      <Label x={540} y={570} color={RED} text={"سرخ · لمبی لہر · \u2066~700 nm\u2069"} o={redReveal} />
      <Label x={540} y={950} color={BLUE} text={"نیلا · چھوٹی لہر · \u2066~450 nm\u2069"} o={blueReveal} />
      <Captions
        accent={BLUE}
        lines={[
          { t: 15, text: "ہر رنگ ایک لہر کی طرح چلتا ہے۔" },
          { t: 80, text: "*سرخ* کی لہریں لمبی اور سست…" },
          { t: 180, text: "جبکہ *نیلی* لہریں چھوٹی اور تیز۔" },
        ]}
      />
    </SceneFade>
  );
};

// ---------------------------------------------------------------------------
// Scene 4 — Air molecules scatter blue light
// ---------------------------------------------------------------------------
const Molecule: React.FC<{ x: number; y: number; r?: number; glow?: number }> = ({ x, y, r = 13, glow = 0 }) => (
  <g transform={`translate(${x} ${y})`}>
    <circle cx={-r * 0.7} cy={0} r={r} fill="#C9D6FF" opacity={0.55 + glow * 0.45} />
    <circle cx={r * 0.7} cy={0} r={r} fill="#C9D6FF" opacity={0.55 + glow * 0.45} />
    {glow > 0 && <circle r={r * 3.2} fill={BLUE} opacity={glow * 0.35} />}
  </g>
);

const PHOTONS = [
  { y: 760, hitX: 300, t0: 40 },
  { y: 860, hitX: 700, t0: 60 },
  { y: 960, hitX: 460, t0: 85 },
  { y: 1060, hitX: 820, t0: 105 },
  { y: 1160, hitX: 250, t0: 130 },
  { y: 820, hitX: 900, t0: 150 },
  { y: 1110, hitX: 580, t0: 175 },
];
const PHOTON_SPEED = 16;

const Scatter: React.FC = () => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const redX = interpolate(f, [25, 95], [-40, 1120], clamp);
  const counter = spring({ frame: f - 290, fps, config: { damping: 9, stiffness: 110 } });

  const background = new Array(26).fill(0).map((_, i) => ({
    x: 60 + random(`mx${i}`) * 960,
    y: 680 + random(`my${i}`) * 560,
    drift: random(`md${i}`) * Math.PI * 2,
  }));

  return (
    <SceneFade duration={450}>
      <Headline text="ہوا کے ذرّے *نیلا* بکھیرتے ہیں" accent={BLUE} size={84} />
      <svg width={1080} height={1920} style={{ position: "absolute" }}>
        {/* red light passes straight through */}
        <line x1={-40} y1={650} x2={redX} y2={650} stroke={RED} strokeWidth={10} strokeLinecap="round"
          style={{ filter: `drop-shadow(0 0 10px ${RED})` }} />
        {background.map((m, i) => (
          <Molecule key={i} x={m.x + Math.sin(f / 25 + m.drift) * 8} y={m.y + Math.cos(f / 30 + m.drift) * 8} r={9} />
        ))}
        {PHOTONS.map((p, i) => {
          const hitFrame = p.t0 + p.hitX / PHOTON_SPEED;
          const travelling = f >= p.t0 && f < hitFrame;
          const since = f - hitFrame;
          const glow = since >= 0 ? interpolate(since, [0, 6, 40], [0, 1, 0], clamp) : 0;
          return (
            <g key={i}>
              <Molecule x={p.hitX} y={p.y} glow={glow} />
              {travelling && (
                <circle cx={(f - p.t0) * PHOTON_SPEED} cy={p.y} r={11} fill={BLUE}
                  style={{ filter: `drop-shadow(0 0 12px ${BLUE})` }} />
              )}
              {since >= 0 &&
                new Array(12).fill(0).map((_, k) => {
                  const a = (k / 12) * Math.PI * 2 + i;
                  const dist = Math.min(since, 60) * 7;
                  const o = interpolate(since, [0, 10, 55], [0, 1, 0], clamp);
                  return (
                    <circle key={k} cx={p.hitX + Math.cos(a) * dist} cy={p.y + Math.sin(a) * dist} r={7}
                      fill={BLUE} opacity={o} />
                  );
                })}
            </g>
          );
        })}
      </svg>
      <Label x={540} y={600} color={RED} size={36} text="سرخ روشنی سیدھی گزر جاتی ہے" o={interpolate(f, [60, 80], [0, 1], clamp)} />
      {/* ×5 counter */}
      <div
        style={{
          position: "absolute",
          top: 1180,
          width: "100%",
          textAlign: "center",
          fontFamily: "Arial Black, Arial, sans-serif",
          fontWeight: 900,
          fontSize: 150,
          color: BLUE,
          opacity: counter,
          transform: `scale(${counter})`,
          textShadow: `0 0 40px ${BLUE}`,
        }}
      >
        ×5
      </div>
      <Captions
        accent={BLUE}
        lines={[
          { t: 12, text: "روشنی فضا سے ٹکراتی ہے، جہاں ہوا کے ننھے ذرّے ہیں۔" },
          { t: 156, text: "یہ *نیلی روشنی* کو سرخ سے تقریباً *۵ گنا زیادہ*" },
          { t: 351, text: "ہر طرف بکھیر دیتے ہیں!" },
        ]}
      />
    </SceneFade>
  );
};

// ---------------------------------------------------------------------------
// Scene 5 — Aha: scattered blue reaches our eyes from everywhere
// ---------------------------------------------------------------------------
const EYE = { x: 540, y: 1180 };

const Aha: React.FC = () => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const check = spring({ frame: f - 200, fps, config: { damping: 10, stiffness: 120 } });
  const blink = f % 110 > 104 ? 0.15 : 1;
  return (
    <SceneFade duration={310}>
      <Headline text="بکھری نیلی روشنی = *نیلا آسمان*" accent="#082152" size={80} />
      <svg width={1080} height={1920} style={{ position: "absolute" }}>
        {/* stream of blue light arriving from every direction */}
        {new Array(46).fill(0).map((_, i) => {
          const period = 70;
          const offset = Math.floor(random(`po${i}`) * period);
          const local = (f + offset) % period;
          const angle = Math.PI + random(`pa${i}`) * Math.PI; // upper half
          const r0 = 520 + random(`pr${i}`) * 300;
          const progress = local / period;
          const r = r0 * (1 - progress);
          const o = interpolate(progress, [0, 0.15, 0.85, 1], [0, 1, 1, 0]) * interpolate(f, [0, 30], [0, 1], clamp);
          return (
            <circle key={i} cx={EYE.x + Math.cos(angle) * r} cy={EYE.y + Math.sin(angle) * r} r={7}
              fill={BLUE} opacity={o} style={{ filter: `drop-shadow(0 0 8px ${BLUE})` }} />
          );
        })}
        {/* eye */}
        <g transform={`translate(${EYE.x} ${EYE.y}) scale(1 ${blink})`}>
          <path d="M-150,0 Q0,-110 150,0 Q0,110 -150,0 Z" fill="#fff" stroke="#0B1A3A" strokeWidth={8} />
          <circle r={52} fill="#2A6FDB" />
          <circle r={24} fill="#0B1A3A" />
          <circle cx={16} cy={-16} r={10} fill="#fff" />
        </g>
        {/* ground */}
        <path d="M0,1330 Q270,1290 540,1320 T1080,1310 L1080,1920 L0,1920 Z" fill="#0E2A1E" opacity={0.85} />
        {/* check badge */}
        <g transform={`translate(860 960) scale(${check})`} opacity={check}>
          <circle r={70} fill="#22C55E" />
          <path d="M-32,2 L-8,26 L36,-24" stroke="#fff" strokeWidth={14} fill="none" strokeLinecap="round"
            strokeLinejoin="round" />
        </g>
      </svg>
      <Captions
        accent="#7FD6FF"
        lines={[
          { t: 10, text: "ہم جدھر بھی دیکھیں، بکھری نیلی روشنی" },
          { t: 117, text: "ہماری آنکھوں تک پہنچتی ہے…" },
          { t: 196, text: "اور پورا آسمان *نیلا* نظر آتا ہے!" },
        ]}
      />
    </SceneFade>
  );
};

// ---------------------------------------------------------------------------
// Scene 6 — Bonus: sunsets + call to action
// ---------------------------------------------------------------------------
const Sunset: React.FC = () => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const sunY = interpolate(f, [0, 300], [700, 1230], { ...clamp, easing: Easing.inOut(Easing.sin) });
  const sunColor = interpolateColors(f, [0, 300], ["#FFE27A", "#FF5A2E"]);
  const cta = spring({ frame: f - 288, fps, config: { damping: 13, stiffness: 110 } });
  const captionsOut = interpolate(f, [272, 286], [1, 0], clamp);
  return (
    <SceneFade duration={390}>
      <Headline text="اور *شام* کو؟" accent={GOLD} />
      <svg width={1080} height={1920} style={{ position: "absolute" }}>
        <defs>
          <radialGradient id="sunsetGlow">
            <stop offset="0%" stopColor={sunColor} stopOpacity={0.9} />
            <stop offset="100%" stopColor={sunColor} stopOpacity={0} />
          </radialGradient>
        </defs>
        <circle cx={540} cy={sunY} r={260} fill="url(#sunsetGlow)" />
        <circle cx={540} cy={sunY} r={120} fill={sunColor} />
        <path d="M0,1300 Q270,1260 540,1290 T1080,1280 L1080,1920 L0,1920 Z" fill="#1A0B1E" />
      </svg>
      <div style={{ opacity: captionsOut }}>
        <Captions
          accent={GOLD}
          lines={[
            { t: 44, text: "شام کو روشنی کا سفر لمبا ہو جاتا ہے،" },
            { t: 122, text: "نیلا راستے میں ہی بکھر جاتا ہے…" },
            { t: 207, text: "اور ہم تک پہنچتے ہیں *سرخ اور نارنجی*!" },
          ]}
        />
      </div>
      {/* CTA */}
      <div
        style={{
          position: "absolute",
          left: 90,
          right: 90,
          bottom: 260,
          padding: "40px 30px 56px",
          borderRadius: 40,
          background: "linear-gradient(135deg, #FFC861, #FF6A3D)",
          direction: "rtl",
          textAlign: "center",
          fontFamily: NASTALIQ,
          fontWeight: 700,
          fontSize: 66,
          lineHeight: 1.9,
          color: "#2A0E12",
          opacity: cta,
          transform: `translateY(${(1 - cta) * 220}px)`,
          boxShadow: "0 30px 80px rgba(0,0,0,0.45)",
        }}
      >
        ایسی مزید باتوں کے لیے
        <br />
        فالو کریں!
      </div>
    </SceneFade>
  );
};


// ---------------------------------------------------------------------------
// Sound: voiceover (ElevenLabs), procedural SFX and music bed
// ---------------------------------------------------------------------------
const VO: [string, number][] = [
  ["vo1.mp3", 9],
  ["vo2.mp3", 212],
  ["vo4.mp3", 842],
  ["vo5.mp3", 1289],
  ["vo6.mp3", 1599],
];
const VO_LEN: Record<string, number> = { "vo1.mp3": 179, "vo2.mp3": 280, "vo4.mp3": 405, "vo5.mp3": 282, "vo6.mp3": 355 };

const PING_HITS = [58.75, 103.75, 113.75, 145.6, 156.25, 206.25, 211.25].map((h) => Math.round(830 + h));
const SFX: [string, number, number][] = [
  ["wind", 0, 0.25],
  ["pop_boing", 4, 0.55],
  ["whoosh", 20, 0.35],
  ["whoosh_deep", 188, 0.5],
  ["shimmer", 215, 0.35],
  ["chimes", 350, 0.45],
  ["whoosh", 492, 0.4],
  ["hum_low", 570, 0.3],
  ["hum_high", 670, 0.25],
  ["whoosh", 822, 0.4],
  ["laser", 855, 0.35],
  ...PING_HITS.map((f) => ["ping", f, 0.3] as [string, number, number]),
  ["impact_ding", 1120, 0.5],
  ["whoosh", 1272, 0.4],
  ["swell", 1280, 0.3],
  ["success", 1480, 0.45],
  ["whoosh_warm", 1582, 0.4],
  ["sunset_tone", 1590, 0.25],
  ["cta_bell", 1878, 0.55],
];

/** True while any voiceover clip is speaking (used to duck the music). */
const voActive = (f: number) => VO.some(([n, at]) => f >= at - 6 && f <= at + VO_LEN[n] + 6);

const Soundtrack: React.FC = () => (
  <>
    <Audio
      src={staticFile("aasman/music.wav")}
      volume={(f) => {
        const base = voActive(f) ? 0.11 : 0.28;
        const fadeOut = interpolate(f, [AASMAN_DURATION - 60, AASMAN_DURATION], [1, 0], clamp);
        return base * fadeOut;
      }}
    />
    {VO.map(([name, at]) => (
      <Sequence key={name} from={at}>
        <Audio src={staticFile(`aasman/${name}`)} volume={1} />
      </Sequence>
    ))}
    {SFX.map(([name, at, vol], i) => (
      <Sequence key={`${name}-${i}`} from={at}>
        <Audio src={staticFile(`aasman/${name}.wav`)} volume={vol} />
      </Sequence>
    ))}
  </>
);

// ---------------------------------------------------------------------------
// Composition
// ---------------------------------------------------------------------------
export const AasmanNeela: React.FC = () => {
  const seq = (k: keyof typeof S) => ({ from: S[k][0], durationInFrames: S[k][1] - S[k][0] });
  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      <Sky />
      <Soundtrack />
      <Sequence {...seq("hook")}><Hook /></Sequence>
      <Sequence {...seq("white")}><WhiteLight /></Sequence>
      <Sequence {...seq("waves")}><Waves /></Sequence>
      <Sequence {...seq("scatter")}><Scatter /></Sequence>
      <Sequence {...seq("aha")}><Aha /></Sequence>
      <Sequence {...seq("sunset")}><Sunset /></Sequence>
    </AbsoluteFill>
  );
};
