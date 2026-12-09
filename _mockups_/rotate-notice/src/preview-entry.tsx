/*
 * 橫向提示頁 preview：左邊用 app 真正嘅零件（Platter、Disc、HubCap、Tonearm、Screws、紙底、紋理），
 * 右邊係 HTML 訊息。由 build.mjs 用 esbuild 打包入 index.html；唔入 app，只係設計確認用。
 */
import { StrictMode, useEffect, useState, type CSSProperties } from 'react';
import { createRoot } from 'react-dom/client';
import { Disc } from '../../../apps/player/src/components/disc/Disc';
import { Platter } from '../../../apps/player/src/components/platter/Platter';
import { HubCap } from '../../../apps/player/src/components/spindle/HubCap';
import { useArmLeadIn } from '../../../apps/player/src/components/tonearm/useArmLeadIn';
import type { ArmPose } from '../../../apps/player/src/components/tonearm/armPose';
import { MOTION } from '../../../apps/player/src/config/motion';
import { Screws } from '../../../apps/player/src/components/metal/Screws';
import { SvgDefs } from '../../../apps/player/src/components/metal/SvgDefs';
import { PAPER } from '../../../apps/player/src/components/metal/paper';
import { Tonearm } from '../../../apps/player/src/components/tonearm/Tonearm';
import { StageGrain } from '../../../apps/player/src/components/textures/StageGrain';
import {
    SHARED_TEXTURES,
    screenDpr,
    warmTextures,
} from '../../../apps/player/src/components/textures/textureCache';
import { PHONE_LAYOUT } from '../../../apps/player/src/stage/layouts';
import '../../../apps/player/src/styles/tokens.css';

const layout = PHONE_LAYOUT;
const FRAME = { w: 844, h: 390 };
const K = 0.212; // 整部機（design 單位）縮落橫向畫面嘅比例
const CENTRE = { x: 184, y: 224 };
const MACHINE_RIGHT = 392; // 機嘅右邊界（右邊訊息由呢度起）：碟滑入滑出喺呢度裁走 // 碟心喺畫面嘅位置
const SCREW_INSET = 15;
/* 唱臂（J 位反向）：軸心喺碟嘅右上、碟外面；成隻臂左右反轉，再轉 ARM_TURN_DEG 令唱針落喺碟嘅右上 */
const ARM_PIVOT = { x: 1608, y: 512 };
const ARM_TURN_DEG = 40;
/* 泊位：成隻臂喺碟右邊垂直偏右少少（app 原本 176° 喺橫向會伸入右邊訊息） */
const ARM_PARK_DEG = 154;
const ARM_AT_ORIGIN = { ...layout.arm, x: 0, y: 0, parkDeg: ARM_PARK_DEG };
type Left = 'turntable' | 'cover';
type InfoStyle = 'home' | 'before';
const SCREW_SCALE = 0.17;
type Mode = 'play' | 'pause' | 'idle';
interface Track { album: string; year: string; title: string; no: number; of: number; dur: number; accent: string; glow: string; }
const TRACKS: Track[] = [
    { album: 'Komorebi', year: '2026', title: '我永遠記得', no: 7, of: 12, dur: 271, accent: '#3a8f5c', glow: 'hsl(146 95% 52%)' },
    { album: 'Komorebi', year: '2026', title: '預想的下年', no: 8, of: 12, dur: 238, accent: '#3a8f5c', glow: 'hsl(146 95% 52%)' },
    { album: 'Lights Out', year: '2019', title: '挨咪話', no: 3, of: 10, dur: 305, accent: '#c8553d', glow: 'hsl(14 95% 55%)' },
];
const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const LABEL: Record<Exclude<Mode, 'idle'>, string> = { play: '播放中', pause: '已暫停' };

const StateIcon = ({ mode, colour }: { mode: Mode; colour: string }) =>
    mode === 'pause' ? (
        <svg viewBox="0 0 12 12" width="12" height="12"><rect x="2" y="1.5" width="2.8" height="9" rx=".6" fill={colour} /><rect x="7.2" y="1.5" width="2.8" height="9" rx=".6" fill={colour} /></svg>
    ) : (
        <svg viewBox="0 0 12 12" width="12" height="12"><path d="M2.5 1.2 10.5 6 2.5 10.8Z" fill={colour} /></svg>
    );

/** 碟嘅位置：centre 喺轉盤上；left 滑走咗（舊碟）；right 喺轉盤右邊等住（新碟，即時擺位、冇過場） */
type Slot = 'centre' | 'left' | 'right';
const SLIDE_UNITS = 1700; // 碟滑走嘅距離（設計單位）：夠碟出晒轉盤

const Machine = ({ t, pose, slot, bare }: { t: Track; pose: ArmPose; slot: Slot; bare: boolean }) => {
    const leadIn = useArmLeadIn(pose);
    const spinning = pose === 'playing' && leadIn === null && slot === 'centre';
    const look = { discStyle: 'vinyl-label' as const, identity: { category: 'album' as const, title: t.album, hasCover: false }, coverUrl: null, thumbUrl: null, accent: t.accent };
    const { disc } = layout;
    const at = `translate(${CENTRE.x - disc.x * K} ${CENTRE.y - disc.y * K}) scale(${K})`;
    const clipRight = (MACHINE_RIGHT - (CENTRE.x - disc.x * K)) / K; // 碟滑入滑出喺機嘅右邊界裁走（唱臂唔裁）
    const dx = slot === 'left' ? -SLIDE_UNITS : slot === 'right' ? SLIDE_UNITS : 0;
    const discStyle: CSSProperties = {
        transform: `translateX(${dx}px)`,
        opacity: slot === 'centre' ? 1 : 0,
        transition: slot === 'right' ? 'none' : `transform ${MOTION.scene.discChangeMs}ms cubic-bezier(.4,0,.2,1), opacity ${MOTION.scene.discChangeMs}ms ease`,
    };
    return (
        <svg className="machine" viewBox={`0 0 ${FRAME.w} ${FRAME.h}`} width={FRAME.w} height={FRAME.h}>
            <SvgDefs />
            <defs>
                <radialGradient id="rn-paper" cx={PAPER.at.x} cy={PAPER.at.y} r="1" gradientTransform={`translate(${PAPER.at.x} ${PAPER.at.y}) scale(${PAPER.size.x} ${PAPER.size.y * 2.1}) translate(${-PAPER.at.x} ${-PAPER.at.y})`}>
                    {PAPER.stops.map(([c, o]) => <stop key={o} offset={o} stopColor={c} />)}
                </radialGradient>
                <clipPath id="rn-clip" clipPathUnits="userSpaceOnUse"><rect x={-4000} y={-4000} width={clipRight + 4000} height={8000} /></clipPath>
            </defs>
            <rect width={FRAME.w} height={FRAME.h} fill="url(#rn-paper)" />
            <StageGrain y={0} height={FRAME.h} />
            {bare ? null : <g transform={at}>
                <g clipPath="url(#rn-clip)"><Platter layout={layout} />
                <g style={discStyle}>
                    <g transform={`translate(${disc.x} ${disc.y})`}>
                        <Disc r={disc.r} layout={layout} discStyle={look.discStyle} identity={look.identity} coverUrl={null} thumbUrl={null} accent={look.accent} favourites={false} spinning={spinning} />
                    </g>
                    <HubCap layout={layout} />
                </g></g>
                <g transform={`translate(${ARM_PIVOT.x} ${ARM_PIVOT.y}) rotate(${ARM_TURN_DEG}) scale(-1 1)`}>
                    <Tonearm arm={ARM_AT_ORIGIN} pose={pose} leadIn={leadIn} glow={t.glow} />
                </g>
            </g>}
            {[[SCREW_INSET, SCREW_INSET], [FRAME.w - SCREW_INSET, SCREW_INSET], [FRAME.w - SCREW_INSET, FRAME.h - SCREW_INSET]].map(([x, y]) => (
                <g key={`${x}-${y}`} transform={`translate(${x} ${y}) scale(${SCREW_SCALE})`}><Screws points={[{ x: 0, y: 0 }]} /></g>
            ))}
        </svg>
    );
};

const BARS = [0.72, 1, 0.5]; // 同 app 嘅音量條（幾何表 info.bars.levels）

const EqIcon = ({ moving, colour }: { moving: boolean; colour: string }) => (
    <span className={`eqs ${moving ? 'on' : ''}`} aria-hidden="true">
        {BARS.map((level, k) => <i key={k} style={{ height: `${level * 100}%`, background: colour, animationDelay: `${-k * 0.3}s` }} />)}
    </span>
);

const Info = ({ t, mode, pos, home }: { t: Track; mode: Mode; pos: number; home: boolean }) => {
    const progress = pos / t.dur;
    const style = { '--glow': t.glow, '--accent': t.accent } as CSSProperties;
    const no = String(t.no).padStart(2, '0');
    if (mode === 'idle') return <div className="info idle" style={style}><img className="logo" alt="R Gram" src={ICON} /><p className="app">R Gram</p></div>;
    if (home) return (
        <div className="info home" style={style}>
            <div className={`state ${mode}`}><StateIcon mode={mode} colour={t.accent} /><span>{LABEL[mode]}</span></div>
            <div className="album">{t.album} <i>·</i> {t.year}</div>
            <div className="song"><EqIcon moving={mode === 'play'} colour={t.accent} /><span>{t.title}</span></div>
            <div className="meta">第 {no} 首 · {fmt(pos)} / {fmt(t.dur)}</div>
            <div className="track"><div className="fill" style={{ width: `${progress * 100}%` }} /></div>
        </div>
    );
    return (
        <div className="info" style={style}>
            <div className={`state ${mode}`}><StateIcon mode={mode} colour={t.accent} /><span>{LABEL[mode]}</span></div>
            <div className="album">{t.album} <i>·</i> {t.year}</div>
            <div className="song">{t.title}</div>
            <div className="meta">第 {no} 首，共 {t.of} 首</div>
            <div className="track"><div className="fill" style={{ width: `${progress * 100}%` }} /></div>
            <div className="times"><span>{fmt(pos)}</span><span>{fmt(t.dur)}</span></div>
        </div>
    );
};

/** 專輯圖（示意）：正方形，用專輯色模糊色塊代替真封面 */
const COVER_BLOBS: Record<string, string[]> = {
    Komorebi: ['#e9d417', '#2f9b5a', '#1f6b3d', '#c9b21a'],
    'Lights Out': ['#e0643a', '#b3243c', '#f0a23a', '#7a1f2e'],
};
const Cover = ({ t, out }: { t: Track; out: boolean }) => {
    const [a, b, c, d] = COVER_BLOBS[t.album]!;
    const bg = `radial-gradient(circle at 28% 30%, ${a} 0 22%, transparent 48%), radial-gradient(circle at 72% 36%, ${b} 0 24%, transparent 52%), radial-gradient(circle at 36% 78%, ${c} 0 26%, transparent 55%), radial-gradient(circle at 78% 80%, ${d} 0 20%, transparent 50%), #20301f`;
    return <div className={`cover ${out ? 'out' : ''}`} style={{ background: bg }} aria-hidden="true" />;
};

declare const ICON: string;
const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
const nextFrame = () => new Promise<void>((r) => requestAnimationFrame(() => requestAnimationFrame(() => r())));

const App = () => {
    const [mode, setMode] = useState<Mode>('play');
    const [i, setI] = useState(0);
    const [pos, setPos] = useState(41);
    const [pose, setPose] = useState<ArmPose>('playing');
    const [slot, setSlot] = useState<Slot>('centre');
    const [textOut, setTextOut] = useState(false);
    const [busy, setBusy] = useState(false);
    const [left, setLeft] = useState<Left>('turntable');
    const [infoStyle, setInfoStyle] = useState<InfoStyle>('home');
    useEffect(() => { void warmTextures(SHARED_TEXTURES, ['vinyl', 'grain'] as never, screenDpr()); }, []);

    /* 轉歌（同 app 一樣）：唱針升起 → 唱臂移返泊位 → 碟滑走、新碟滑入 → 唱臂轉入、放低唱針 → 碟轉、出聲 */
    const changeTrack = async () => {
        if (busy) return;
        setBusy(true); setTextOut(true);
        if (left === 'cover') { // 冇唱機：專輯圖同文字一齊淡出淡入
            await wait(MOTION.feedback.fadeMs + 100);
            setI((v) => (v + 1) % TRACKS.length); setPos(0); setTextOut(false); setMode('play'); setBusy(false);
            return;
        }
        setPose('lifted'); await wait(MOTION.scene.needleDropMs);
        setPose('parked'); await wait(MOTION.scene.tonearmMs);
        setSlot('left'); await wait(MOTION.scene.discChangeMs);
        setI((v) => (v + 1) % TRACKS.length); setPos(0); setSlot('right'); await nextFrame();
        setSlot('centre'); await wait(MOTION.scene.discChangeMs);
        setTextOut(false); setMode('play'); setPose('playing'); setBusy(false);
    };
    const pick = (m: Mode) => {
        if (busy) return;
        setMode(m);
        setPose(m === 'play' ? 'playing' : m === 'pause' ? 'lifted' : 'parked');
        setSlot(m === 'idle' ? 'left' : 'centre');
    };
    useEffect(() => {
        const id = setInterval(() => {
            if (mode !== 'play' || busy) return;
            if (pos + 1 >= TRACKS[i]!.dur) void changeTrack(); else setPos(pos + 1);
        }, 1000);
        return () => clearInterval(id);
    });
    const t = TRACKS[i]!;
    const shown: Mode = mode;
    return (
        <>
            <div className="bar"><div className="in">
                <span>狀態：</span>
                <span className="seg">{(['play', 'pause', 'idle'] as Mode[]).map((m) => <button key={m} aria-pressed={mode === m} onClick={() => pick(m)}>{m === 'play' ? '播放中' : m === 'pause' ? '暫停' : '冇播放'}</button>)}</span>
                <button className="act" onClick={() => { if (mode === 'idle') pick('play'); else void changeTrack(); }}>模擬轉歌 ▸▸</button>
                <button className="act" onClick={() => { if (mode === 'play') setPos(t.dur - 3); }}>跳去歌尾（睇自動轉歌）</button>
                <span className="seg">{(['turntable', 'cover'] as Left[]).map((v) => <button key={v} aria-pressed={left === v} onClick={() => setLeft(v)}>{v === 'turntable' ? '左：唱機' : '左：專輯圖'}</button>)}</span>
                <span className="seg">{(['home', 'before'] as InfoStyle[]).map((v) => <button key={v} aria-pressed={infoStyle === v} onClick={() => setInfoStyle(v)}>{v === 'home' ? '右：主畫面三行' : '右：之前'}</button>)}</span>
            </div></div>
            <div className="scale"><div className="frame" style={{ width: FRAME.w, height: FRAME.h }}>
                <Machine t={t} pose={pose} slot={slot} bare={left === 'cover'} />
                {left === 'cover' && mode !== 'idle' ? <Cover t={t} out={textOut} /> : null}
                <div className={`right ${textOut ? 'out' : ''}`}><Info t={t} mode={shown} pos={pos} home={infoStyle === 'home'} /></div>
                <div className="hint"><svg viewBox="0 0 96 96" aria-hidden="true"><g className="ph"><rect x="34" y="14" width="28" height="52" rx="5" /><path d="M44 21H52" /></g><path d="M18 52A30 30 0 0 1 30 26" /><path d="M22 26H30V34" /></svg><span>請將裝置轉為直向</span></div>
            </div></div>
        </>
    );
};
createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>);
