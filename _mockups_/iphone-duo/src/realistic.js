    /* ================================================================================================
     * 第 25 版：擬真材質（用戶 2026-12-03 確認 _mockups_/realistic-skin 兩個畫面；CR-019）。
     * 由 build.py 插入 template.html 嘅 script（同一個 scope，用得返 DISC、ARM、ui 等）。
     * Duo 版（_mockups_/iphone-duo）：由手機稿抄過嚟，只改咗兩處——唱臂用 ARM_RS（跟 MACHINE_K 縮放）；defs 同紋理幾個版面共用（SHARED_BLURS、initReal 只做一次）。
     *
     * 做法：
     *   ① CSS 漸變（拉絲鋁、髮絲紋、滾花、黑膠坑紋同反光）開頁時用 canvas 預先畫成點陣（REAL_TEX），
     *      SVG 用 <image> 貼上去（HANDOFF §11：紋理預先畫好，唔好每格重算；正式 app 照做）。
     *   ② 唱臂、唱頭、電視直接用預覽嘅 SVG 座標（px），外面包一層 transform 換算成設計單位：
     *      闊度同 x：px × RS（1080 / 393 = 2.748）；y 用相對位移（碟心、唱臂軸心、電視左上角做原點，HANDOFF §4）。
     *   ③ 光源統一右上方：高光偏右上，陰影落左下（R8）。
     * 位置同大細照第 23 版（R1），只換材質、光暗同機械細節。頁頂「材質」可以切返第 23 版對照。
     * ================================================================================================ */
    const RS = 1080 / 393; // 預覽 px → 設計單位
    const ARM_RS = RS * (L.ARM_SCALE ?? L.MACHINE_K); // Duo：唱臂跟唱片機一齊縮放（MACHINE_K）；打開・直跟 HomeView 用 ARM_SCALE（比碟長）
    const isReal = () => ui.skin === 'real';
    /** 底色（R2）：暖象牙色放射漸變，光心喺右上 (64%, 16%)；上面疊一層幼紋（feTurbulence，multiply） */
    const REAL_PAPER = { stops: [['#fefcf7', 0], ['#f7f3ea', 0.42], ['#ece6d9', 1]], at: [0.64, 0.16], size: [1.3, 0.85], grain: 0.36, veil: 0.8, veilBlur: 30 };
    /** 灰字加深（HANDOFF §9）：喺象牙底有 4.5:1 對比 */
    const REAL_INK = { soft: '#55524c', faint: '#6f6b63', icon: '#232426', tick: '#4a4740' };
    const REAL_TEX = {};
    const n3 = (v) => Math.round(v * 1000) / 1000;

    /* ---------- 紋理（canvas 預先畫好；layers 由底畫到面，同 CSS background 次序相反） ---------- */
    const TEX_ALU = [['#fafaf8', 0], ['#b4b6b8', 0.09], ['#ededeb', 0.18], ['#9a9c9e', 0.27], ['#e4e4e2', 0.37], ['#c4c6c8', 0.46], ['#fbfbf9', 0.54], ['#a6a8aa', 0.64], ['#e8e8e6', 0.73], ['#b0b2b4', 0.82], ['#f1f1ef', 0.91], ['#fafaf8', 1]];
    const TEX_HAIR = { period: 1.7, points: [['rgba(255,255,255,.14)', 0], ['rgba(255,255,255,.14)', 0.5], ['rgba(0,0,0,.06)', 0.5], ['rgba(0,0,0,.06)', 1.1], ['rgba(255,255,255,0)', 1.1], ['rgba(255,255,255,0)', 1.7]] };
    const TEX_KNURL = { period: 3, points: [['#f6f6f4', 0], ['#f6f6f4', 1], ['#6c6e71', 1.7], ['#6c6e71', 2.6], ['#f6f6f4', 3]] };
    const TEX_SHADE = [['rgba(255,255,255,.5)', 0], ['rgba(0,0,0,.38)', 0.25], ['rgba(255,255,255,.35)', 0.5], ['rgba(0,0,0,.42)', 0.75], ['rgba(255,255,255,.5)', 1]];
    const deg360 = (list) => list.map(([c, d]) => [c, d / 360]);
    const TEX_SHEEN = deg360([['rgba(255,255,255,.13)', 0], ['rgba(255,255,255,0)', 20], ['rgba(255,255,255,0)', 34], ['rgba(255,255,255,.22)', 50], ['rgba(255,255,255,.42)', 57], ['rgba(255,255,255,.2)', 65], ['rgba(255,255,255,0)', 86], ['rgba(255,255,255,0)', 126], ['rgba(255,255,255,.11)', 150], ['rgba(255,255,255,0)', 174], ['rgba(255,255,255,0)', 204], ['rgba(255,255,255,.2)', 222], ['rgba(255,255,255,.5)', 232], ['rgba(255,255,255,.58)', 237], ['rgba(255,255,255,.24)', 246], ['rgba(255,255,255,0)', 272], ['rgba(255,255,255,0)', 304], ['rgba(255,255,255,.13)', 330], ['rgba(255,255,255,.04)', 345], ['rgba(255,255,255,.13)', 360]]);
    const TEX_GLOSS = deg360([['rgba(255,255,255,.04)', 0], ['rgba(255,255,255,0)', 22], ['rgba(255,255,255,0)', 36], ['rgba(255,255,255,.12)', 57], ['rgba(255,255,255,0)', 82], ['rgba(255,255,255,0)', 208], ['rgba(255,255,255,.17)', 235], ['rgba(255,255,255,0)', 266], ['rgba(255,255,255,0)', 310], ['rgba(255,255,255,.04)', 332], ['rgba(255,255,255,.04)', 360]]);
    const TEX_PLATTER = [['#f6f6f4', 0], ['#a9abad', 0.09], ['#e9e9e7', 0.17], ['#8f9193', 0.27], ['#dcdcda', 0.36], ['#b5b7b9', 0.46], ['#f8f8f6', 0.55], ['#9c9ea0', 0.66], ['#e2e2e0', 0.76], ['#adafb1', 0.87], ['#f6f6f4', 1]];
    /** 唱盤邊幼紋：預覽週期 0.4°；點陣只得 1400px，用 0.8°（一樣睇到係拉絲，唔會起摩爾紋） */
    const TEX_PLATTER_FINE = { period: 0.8, points: [['rgba(255,255,255,.18)', 0], ['rgba(255,255,255,.18)', 0.24], ['rgba(0,0,0,.08)', 0.24], ['rgba(0,0,0,.08)', 0.52], ['rgba(255,255,255,0)', 0.52], ['rgba(255,255,255,0)', 0.8]] };
    const TRACK_GAPS = [119, 151, 178, 208, 232]; // 黑膠分軌（預覽 px，R5）
    const VINYL_PX = { r: 254.7, inner: 100.5, label: 84 }; // 黑膠、內圈光面、碟芯

    const repeatStops = (period, points, total) => {
        const out = [];
        for (let base = 0; base < total - 1e-9; base += period) {
            points.forEach(([color, at]) => {
                if (base + at <= total + 1e-9) out.push([color, Math.min(1, (base + at) / total)]);
            });
        }
        return out;
    };
    /*
     * canvas 漸變喺 non-premultiplied 色彩空間插值（CSS 係 premultiplied）：半透明黑 → 透明白之間會變灰。
     * 每兩個 stop 之間按 premultiplied 補 PREMUL_STEPS 個中間點；透明 stop 喺兩邊各借鄰居嘅顏色。
     */
    const PREMUL_STEPS = 4;
    const parseColor = (color) => {
        if (color.startsWith('#')) return [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16)).concat(1);
        const [r, g, b, a = 1] = color.replace(/rgba?\(|\)/g, '').split(',').map(Number);
        return [r, g, b, a];
    };
    const rgba = ([r, g, b, a]) => `rgba(${Math.round(r)},${Math.round(g)},${Math.round(b)},${n3(a)})`;
    const mixPremul = (p, q, t) => {
        const a = p[3] + (q[3] - p[3]) * t;
        if (a <= 0) return [0, 0, 0, 0];
        return [0, 1, 2].map((i) => (p[i] * p[3] + (q[i] * q[3] - p[i] * p[3]) * t) / a).concat(a);
    };
    const premulStops = (stops) => {
        const out = [];
        stops.forEach(([color, at], i) => {
            const c = parseColor(color);
            const prev = i > 0 ? parseColor(stops[i - 1][0]) : c;
            const next = i < stops.length - 1 ? parseColor(stops[i + 1][0]) : c;
            if (i > 0) {
                const [, from] = stops[i - 1];
                if (at > from) {
                    for (let s = 1; s < PREMUL_STEPS; s += 1) {
                        const t = s / PREMUL_STEPS;
                        out.push([rgba(mixPremul(prev, c, t)), from + (at - from) * t]);
                    }
                }
            }
            if (c[3] === 0) {
                out.push([rgba([...prev.slice(0, 3), 0]), at], [rgba([...next.slice(0, 3), 0]), at]);
            } else out.push([rgba(c), at]);
        });
        return out;
    };
    const texCanvas = (size, paint) => {
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        paint(ctx, size / 2);
        ctx.globalCompositeOperation = 'destination-in';
        ctx.fillStyle = '#000'; // 只用嚟裁圓：要實色，唔可以沿用最後一層漸變
        ctx.beginPath();
        ctx.arc(size / 2, size / 2, size / 2, 0, Math.PI * 2);
        ctx.fill();
        return canvas.toDataURL('image/png');
    };
    /** CSS conic-gradient(from X) → canvas：CSS 0° 喺 12 點，canvas 0 喺 3 點 */
    const texConic = (ctx, c, from, stops) => {
        const g = ctx.createConicGradient(rad(from - 90), c, c);
        premulStops(stops).forEach(([color, at]) => g.addColorStop(Math.max(0, Math.min(1, at)), color));
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, c * 2, c * 2);
    };
    const texRepeatConic = (ctx, c, { period, points }) => texConic(ctx, c, 0, repeatStops(period, points, 360));
    /** CSS radial-gradient(circle, … px) → canvas；k = canvas px / 預覽 px；clip = 只畫喺呢個半徑入面 */
    const texRadial = (ctx, c, k, stops, clip) => {
        const last = stops[stops.length - 1][1];
        const g = ctx.createRadialGradient(c, c, 0, c, c, last * k);
        premulStops(stops.map(([color, px]) => [color, px / last])).forEach(([color, at]) => g.addColorStop(Math.min(1, at), color));
        ctx.save();
        if (clip) {
            ctx.beginPath();
            ctx.arc(c, c, clip * k, 0, Math.PI * 2);
            ctx.clip();
        }
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, c * 2, c * 2);
        ctx.restore();
    };
    const texRepeatRadial = (ctx, c, k, period, points, until) =>
        texRadial(ctx, c, k, repeatStops(period, points, until).map(([color, at]) => [color, at * until]));

    const buildRealTextures = () => {
        if (REAL_TEX.alu) return;
        const SMALL = 512;
        const BIG = 1400;
        REAL_TEX.alu = texCanvas(SMALL, (ctx, c) => { texConic(ctx, c, 35, TEX_ALU); texRepeatConic(ctx, c, TEX_HAIR); });
        REAL_TEX.shadeAlu = texCanvas(SMALL, (ctx, c) => { texConic(ctx, c, 35, TEX_ALU); texConic(ctx, c, 20, TEX_SHADE); });
        REAL_TEX.knurl = texCanvas(SMALL, (ctx, c) => { texRepeatConic(ctx, c, TEX_KNURL); texConic(ctx, c, 20, TEX_SHADE); });
        // 唱臂底座（R 33.7）：拉絲鋁 + 髮絲紋 + 兩圈車紋
        REAL_TEX.armBase = texCanvas(SMALL, (ctx, c) => {
            texConic(ctx, c, 35, TEX_ALU);
            texRepeatConic(ctx, c, TEX_HAIR);
            texRadial(ctx, c, c / 33.7, [['rgba(0,0,0,0)', 13.4], ['rgba(0,0,0,.4)', 14], ['rgba(255,255,255,.7)', 14.9], ['rgba(0,0,0,0)', 15.6], ['rgba(0,0,0,0)', 30.4], ['rgba(255,255,255,.85)', 31.2], ['rgba(0,0,0,.18)', 32.2], ['rgba(0,0,0,.45)', 33.7]]);
        });
        // 唱盤邊（R 260.7）：拉絲錐形漸變 + 幼紋 + 邊唇
        REAL_TEX.platter = texCanvas(BIG, (ctx, c) => {
            texConic(ctx, c, 300, TEX_PLATTER);
            texRepeatConic(ctx, c, TEX_PLATTER_FINE);
            texRadial(ctx, c, c / 260.7, [['rgba(0,0,0,0)', 254.2], ['rgba(0,0,0,.6)', 254.9], ['rgba(0,0,0,0)', 256.4], ['rgba(255,255,255,0)', 258.3], ['rgba(255,255,255,.9)', 259.2], ['rgba(70,70,72,.75)', 260.2], ['rgba(40,40,42,.8)', 260.7]]);
        });
        // 黑膠（R 254.7）：底色 → --sheen → 粗坑紋 → 幼坑紋 → --gloss → 分軌 → 邊唇；內圈光面（R 100.5）另外蓋上
        REAL_TEX.vinyl = texCanvas(BIG, (ctx, c) => {
            const k = c / VINYL_PX.r;
            const corner = VINYL_PX.r * Math.SQRT2; // CSS circle 預設 farthest-corner
            texRadial(ctx, c, k, [['#1b1b1d', 0], ['#0c0c0d', corner * 0.55], ['#060607', corner]]);
            texConic(ctx, c, 0, TEX_SHEEN);
            texRepeatRadial(ctx, c, k, 7.1, [['rgba(0,0,0,0)', 0], ['rgba(0,0,0,.22)', 1.9], ['rgba(0,0,0,0)', 3.7], ['rgba(255,255,255,.03)', 5.3], ['rgba(0,0,0,0)', 7.1]], VINYL_PX.r);
            texRepeatRadial(ctx, c, k, 1.5, [['rgba(0,0,0,.34)', 0], ['rgba(0,0,0,.34)', 0.4], ['rgba(255,255,255,.06)', 0.75], ['rgba(255,255,255,0)', 1.1], ['rgba(255,255,255,0)', 1.5]], VINYL_PX.r);
            texConic(ctx, c, 0, TEX_GLOSS);
            texRadial(ctx, c, k, TRACK_GAPS.flatMap((r) => [['rgba(0,0,0,0)', r - 0.4], ['rgba(0,0,0,.8)', r], ['rgba(255,255,255,.08)', r + 0.9], ['rgba(0,0,0,0)', r + 1.4]]));
            texRadial(ctx, c, k, [['rgba(0,0,0,0)', 248.4], ['rgba(12,12,13,.96)', 249.1], ['rgba(26,26,28,.96)', 252.4], ['rgba(82,82,86,.9)', 253.7], ['#09090a', 254.7]]);
            texRadial(ctx, c, k, [['#0d0d0e', 0], ['#0d0d0e', VINYL_PX.inner]], VINYL_PX.inner);
            ctx.save();
            ctx.beginPath();
            ctx.arc(c, c, VINYL_PX.inner * k, 0, Math.PI * 2);
            ctx.clip();
            texConic(ctx, c, 0, TEX_SHEEN);
            ctx.restore();
            texRadial(ctx, c, k, [['rgba(0,0,0,0)', 94.9], ['rgba(0,0,0,.75)', 95.4], ['rgba(255,255,255,.12)', 96.2], ['rgba(0,0,0,0)', 96.8], ['rgba(0,0,0,0)', 99.2], ['rgba(255,255,255,.14)', 99.8], ['rgba(0,0,0,.7)', 100.5]], VINYL_PX.inner);
        });
    };

    /* ---------- defs：漸變、濾鏡、唱頭用嘅 pattern（預覽 rg-* / tv-* 原樣） ---------- */
    const REAL_DEFS = `
        <radialGradient id="rsHi" cx=".58" cy=".3" r=".56"><stop offset="0" stop-color="#fff" stop-opacity=".4"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
        <linearGradient id="rsRim" x1=".6" y1="0" x2=".4" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".95"/><stop offset=".35" stop-color="#fff" stop-opacity="0"/><stop offset=".65" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".25"/></linearGradient>
        <linearGradient id="rsSunk" x1=".6" y1="0" x2=".4" y2="1"><stop offset="0" stop-color="#000" stop-opacity=".38"/><stop offset=".4" stop-color="#000" stop-opacity="0"/><stop offset=".7" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#fff" stop-opacity=".9"/></linearGradient>
        <linearGradient id="rsBevel" x1=".67" y1=".03" x2=".33" y2=".97"><stop offset="0" stop-color="#fff"/><stop offset=".45" stop-color="#c2c4c6"/><stop offset="1" stop-color="#74767a"/></linearGradient>
        <linearGradient id="rsBevelKnob" x1=".67" y1=".03" x2=".33" y2=".97"><stop offset="0" stop-color="#fff"/><stop offset=".45" stop-color="#c6c8ca"/><stop offset="1" stop-color="#7d7f82"/></linearGradient>
        <linearGradient id="rsBevelWeight" x1=".71" y1=".05" x2=".29" y2=".95"><stop offset="0" stop-color="#fff"/><stop offset=".4" stop-color="#c9cbcd"/><stop offset="1" stop-color="#7b7d80"/></linearGradient>
        <radialGradient id="rsInlay" cx=".62" cy=".22" r="1"><stop offset="0" stop-color="#4c4d50"/><stop offset=".38" stop-color="#1b1c1e"/><stop offset=".78" stop-color="#050506"/></radialGradient>
        <radialGradient id="rsScrew" cx=".62" cy=".28" r=".95"><stop offset="0" stop-color="#fdfdfc"/><stop offset=".55" stop-color="#b9bbbc"/><stop offset="1" stop-color="#7b7d80"/></radialGradient>
        <filter id="rsGrain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="${n3(1.7 / RS)}" numOctaves="2" seed="11" stitchTiles="stitch"/><feColorMatrix type="matrix" values="0 0 0 0 0.42  0 0 0 0 0.36  0 0 0 0 0.26  0 0 0 1.3 -0.5"/></filter>
        <filter id="fBackdropR" x="0" y="0" width="100%" height="100%"><feGaussianBlur stdDeviation="${REAL_PAPER.veilBlur}"/></filter>
        <linearGradient id="rg-cw" gradientUnits="userSpaceOnUse" x1="-15.5" y1="0" x2="15.5" y2="0"><stop offset="0" stop-color="#2f3134"/><stop offset=".08" stop-color="#84878b"/><stop offset=".24" stop-color="#d4d6d8"/><stop offset=".62" stop-color="#ffffff"/><stop offset=".76" stop-color="#c2c4c7"/><stop offset=".92" stop-color="#6c6f73"/><stop offset="1" stop-color="#34363a"/></linearGradient>
        <linearGradient id="rg-ring" gradientUnits="userSpaceOnUse" x1="-5.2" y1="0" x2="5.2" y2="0"><stop offset="0" stop-color="#3a3c3f"/><stop offset=".2" stop-color="#b9bbbe"/><stop offset=".6" stop-color="#ffffff"/><stop offset=".85" stop-color="#909397"/><stop offset="1" stop-color="#3f4144"/></linearGradient>
        <linearGradient id="rg-dark" gradientUnits="userSpaceOnUse" x1="-4.7" y1="0" x2="4.7" y2="0"><stop offset="0" stop-color="#0e0f10"/><stop offset=".3" stop-color="#2a2b2e"/><stop offset=".62" stop-color="#6a6d71"/><stop offset=".8" stop-color="#2a2b2e"/><stop offset="1" stop-color="#0c0c0d"/></linearGradient>
        <linearGradient id="rg-head-silver" gradientUnits="userSpaceOnUse" x1="0" y1="-8" x2="0" y2="8"><stop offset="0" stop-color="#ffffff"/><stop offset=".15" stop-color="#e3e5e7"/><stop offset=".6" stop-color="#b9bcbf"/><stop offset="1" stop-color="#84878a"/></linearGradient>
        <linearGradient id="rg-collar-silver" gradientUnits="userSpaceOnUse" x1="0" y1="-5" x2="0" y2="5"><stop offset="0" stop-color="#55585b"/><stop offset=".25" stop-color="#ffffff"/><stop offset=".5" stop-color="#c3c6c9"/><stop offset=".8" stop-color="#7b7e82"/><stop offset="1" stop-color="#3a3c3f"/></linearGradient>
        <pattern id="rg-knurl-h" width="4" height="1.3" patternUnits="userSpaceOnUse"><rect width="4" height=".55" fill="#000" opacity=".3"/><rect y=".65" width="4" height=".3" fill="#fff" opacity=".4"/></pattern>
        <radialGradient id="rg-hub" cx=".62" cy=".28" r=".85"><stop offset="0" stop-color="#ffffff"/><stop offset=".35" stop-color="#d4d6d8"/><stop offset=".75" stop-color="#8a8d90"/><stop offset="1" stop-color="#505356"/></radialGradient>
        <radialGradient id="rg-screw" cx=".62" cy=".28" r=".85"><stop offset="0" stop-color="#a4a7aa"/><stop offset=".6" stop-color="#4c4e51"/><stop offset="1" stop-color="#1e1f21"/></radialGradient>
        <pattern id="rg-knurl" width="1.4" height="4" patternUnits="userSpaceOnUse"><rect width=".6" height="4" fill="#000" opacity=".3"/><rect x=".7" width=".3" height="4" fill="#fff" opacity=".45"/></pattern>
        <pattern id="rg-brush" width="6" height=".9" patternUnits="userSpaceOnUse"><rect width="6" height=".3" fill="#000" opacity=".09"/><rect y=".45" width="6" height=".2" fill="#fff" opacity=".3"/></pattern>
        <pattern id="rg-thread" width="4" height="1.2" patternUnits="userSpaceOnUse"><rect width="4" height=".5" fill="#000" opacity=".32"/></pattern>
        <pattern id="rg-scale" width="2.2" height="5" patternUnits="userSpaceOnUse"><rect width=".5" height="3" fill="#fff" opacity=".8"/></pattern>
        <linearGradient id="rsShell" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fdfcf9"/><stop offset=".05" stop-color="#e6e4de"/><stop offset=".5" stop-color="#d6d4ce"/><stop offset="1" stop-color="#bbb8b0"/></linearGradient>
        <pattern id="rsShellBrush" width="4" height="1.7" patternUnits="userSpaceOnUse"><rect width="4" height=".5" fill="#fff" opacity=".2"/><rect y=".5" width="4" height=".6" fill="#000" opacity=".045"/></pattern>
        <linearGradient id="rsTvFront" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#26272a"/><stop offset=".4" stop-color="#151617"/><stop offset="1" stop-color="#0c0c0d"/></linearGradient>
        <linearGradient id="rsTvPanel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#202124"/><stop offset="1" stop-color="#141516"/></linearGradient>
        <radialGradient id="rsTvDial" cx=".5" cy=".5" r=".707"><stop offset="0" stop-color="#232427"/><stop offset=".62" stop-color="#101011"/><stop offset="1" stop-color="#000"/></radialGradient>
        <linearGradient id="rsTvHandle" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset=".35" stop-color="#cfd1d3"/><stop offset="1" stop-color="#86888b"/></linearGradient>
        <linearGradient id="tv-bz" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fffdf6"/><stop offset=".28" stop-color="#f3eee1"/><stop offset=".74" stop-color="#ddd6c5"/><stop offset="1" stop-color="#bdb5a2"/></linearGradient>
        <linearGradient id="tv-bz-edge" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="1"/><stop offset=".4" stop-color="#fff" stop-opacity="0"/><stop offset=".62" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".4"/></linearGradient>
        <linearGradient id="tv-lip" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8f8776"/><stop offset=".12" stop-color="#bdb6a5"/><stop offset=".45" stop-color="#e6e1d4"/><stop offset=".85" stop-color="#fbf8ef"/><stop offset="1" stop-color="#fffef9"/></linearGradient>
        <radialGradient id="rsTube" cx=".46" cy=".4" r=".9"><stop offset="0" stop-color="#232427"/><stop offset=".6" stop-color="#0c0c0d"/><stop offset="1" stop-color="#020203"/></radialGradient>
        <radialGradient id="tv-vig" cx=".5" cy=".5" r=".72"><stop offset=".5" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".75"/></radialGradient>
        <radialGradient id="tv-spec" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fff" stop-opacity=".2"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
        <pattern id="rsScan" width="4" height="2" patternUnits="userSpaceOnUse"><rect width="4" height=".7" fill="#000" opacity=".2"/></pattern>
        <linearGradient id="tv-leg-metal" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#5f6265"/><stop offset=".2" stop-color="#a1a4a7"/><stop offset=".48" stop-color="#d9dbdc"/><stop offset=".64" stop-color="#f1f2f2"/><stop offset=".82" stop-color="#b2b5b8"/><stop offset="1" stop-color="#6a6d70"/></linearGradient>
        <linearGradient id="tv-leg-ring" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#5c5f62"/><stop offset=".3" stop-color="#eeeeed"/><stop offset=".62" stop-color="#ffffff"/><stop offset=".82" stop-color="#a7a9ac"/><stop offset="1" stop-color="#4f5255"/></linearGradient>
        <linearGradient id="tv-leg-foot" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#030304"/><stop offset=".34" stop-color="#1b1c1e"/><stop offset=".63" stop-color="#434447"/><stop offset=".8" stop-color="#17181a"/><stop offset="1" stop-color="#000000"/></linearGradient>
        <linearGradient id="tv-leg-occ" gradientUnits="userSpaceOnUse" x1="0" y1="4.5" x2="0" y2="11"><stop offset="0" stop-color="#000" stop-opacity=".8"/><stop offset="1" stop-color="#000" stop-opacity="0"/></linearGradient>
        <linearGradient id="tv-leg-low" gradientUnits="userSpaceOnUse" x1="0" y1="20.5" x2="0" y2="28"><stop offset="0" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".55"/></linearGradient>
        <linearGradient id="tv-base" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fafaf9"/><stop offset=".5" stop-color="#b9bbbd"/><stop offset="1" stop-color="#77797c"/></linearGradient>
        <radialGradient id="tv-ball" cx=".62" cy=".3" r=".8"><stop offset="0" stop-color="#ffffff"/><stop offset=".45" stop-color="#c2c4c6"/><stop offset="1" stop-color="#55585b"/></radialGradient>
        <clipPath id="tv-leg-clip"><path d="M-13.8 0H13.8L7.3 25.5Q0 28.1 -7.3 25.5z"/></clipPath>`;

    /** 模糊濾鏡（stdDeviation 用當地座標）：要用先加入 defs */
    const realBlurs = SHARED_BLURS; // Duo：幾個版面共用 defs，同一個濾鏡只加一次
    const realBlur = (std) => {
        const id = `rsb-${String(n(std)).replace('.', '_')}`;
        if (!realBlurs.has(id)) {
            realBlurs.add(id);
            document.getElementById('defs').insertAdjacentHTML('beforeend', `<filter id="${id}" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="${n(std)}"/></filter>`);
        }
        return `url(#${id})`;
    };
    /** 內陰影（CSS inset box-shadow）：只輸出陰影，疊喺形狀上面 */
    const realInsets = new Set();
    const realInset = (dx, dy, blur, color, opacity) => {
        const id = `rsi-${[dx, dy, blur, opacity].map((v) => String(n(v)).replace('.', '_').replace('-', 'm')).join('-')}-${color.replace('#', '')}`;
        if (!realInsets.has(id)) {
            realInsets.add(id);
            document.getElementById('defs').insertAdjacentHTML('beforeend',
                `<filter id="${id}" x="-10%" y="-10%" width="120%" height="120%"><feComponentTransfer in="SourceAlpha"><feFuncA type="table" tableValues="1 0"/></feComponentTransfer>` +
                `<feGaussianBlur stdDeviation="${n(blur / 2)}"/><feOffset dx="${dx}" dy="${dy}" result="shade"/><feFlood flood-color="${color}" flood-opacity="${opacity}"/>` +
                `<feComposite in2="shade" operator="in"/><feComposite in2="SourceAlpha" operator="in"/></filter>`);
        }
        return `url(#${id})`;
    };
    /** CSS box-shadow（圓形）：落左下 */
    const realDrop = (cx, cy, r, [dx, dy, blur, color]) =>
        `<circle cx="${n(cx + dx)}" cy="${n(cy + dy)}" r="${n(r)}" fill="${color}"${blur ? ` filter="${realBlur(blur / 2)}"` : ''}/>`;
    /** 紋理只喺共用 defs 放一次（<image id="rt-…">，單位圓），各處用 <use> 引用；唔好將 data URL 抄入每張卡 */
    const realTex = (name, cx, cy, r) => `<use href="#rt-${name}" transform="translate(${n(cx)} ${n(cy)}) scale(${n3(r)})"/>`;
    const ring = (cx, cy, r, stroke, width, extra = '') =>
        `<circle cx="${n(cx)}" cy="${n(cy)}" r="${n(r)}" fill="none" stroke="${stroke}" stroke-width="${n3(width)}"${extra}/>`;

    /** 拉絲鋁圓面（細掣、旋鈕面、電視掣）：--hair + --alu + 右上柔光 + 圓邊光暗；k = 每 px 幾多單位 */
    const realFace = (cx, cy, r, k, { sunk = false } = {}) =>
        realTex('alu', cx, cy, r) +
        `<circle cx="${n(cx)}" cy="${n(cy)}" r="${n(r)}" fill="url(#rsHi)"/>` +
        ring(cx, cy, r - 0.5 * k, `url(#${sunk ? 'rsSunk' : 'rsRim'})`, 1.1 * k) +
        ring(cx, cy, r, 'rgba(0,0,0,.42)', 0.6 * k);
    /** 通用金屬圓面（取代 metal()；第 25 版其他零件都有自己嘅畫法，呢個留畀未改嘅地方用） */
    const metalReal = (cx, cy, r, { withShadow = true } = {}) => {
        const k = r / 16.3;
        return (withShadow ? realDrop(cx, cy, r, [-2.5 * k, 4.5 * k, 7 * k, 'rgba(60,50,30,.3)']) : '') + realFace(cx, cy, r, k);
    };
    const shadowReal = (cx, cy, r, opts = {}) => shadowClassic(cx, cy, r, { ...opts, dx: -(opts.dx ?? 5) }); // R8：陰影落左下

    /* ---------- 底色 ---------- */
    const STAGE_CLASSIC = { cx: '30%', cy: '12%', r: '110%', transform: null, stops: [['#ffffff', 0], ['#eeefec', 1]] };
    const applySkinDefs = () => {
        const g = document.getElementById('gStage');
        const real = isReal();
        const [ax, ay] = REAL_PAPER.at;
        const [sx, sy] = REAL_PAPER.size;
        g.setAttribute('cx', real ? String(ax) : STAGE_CLASSIC.cx);
        g.setAttribute('cy', real ? String(ay) : STAGE_CLASSIC.cy);
        g.setAttribute('r', real ? '1' : STAGE_CLASSIC.r);
        if (real) g.setAttribute('gradientTransform', `translate(${ax} ${ay}) scale(${sx} ${sy}) translate(${-ax} ${-ay})`);
        else g.removeAttribute('gradientTransform');
        g.innerHTML = (real ? REAL_PAPER.stops : STAGE_CLASSIC.stops).map(([color, at]) => `<stop offset="${at}" stop-color="${color}"/>`).join('');
    };
    /** 舞台底：漸變 + 幼紋（第 25 版） */
    const stageBg = (w = W, h = H) =>
        `<rect width="${w}" height="${h}" fill="url(#gStage)"/>` +
        (isReal() ? `<rect width="${w}" height="${h}" filter="url(#rsGrain)" opacity="${REAL_PAPER.grain}" style="mix-blend-mode: multiply" pointer-events="none"/>` : '');

    /* ---------- 螺絲（左上、左下、右上）：圓頂 + 一字坑，光喺右上 ---------- */
    const SCREW_SLOT_DEG = [35, -28, -40];
    const screwsReal = () => SCREWS.map(([cx, cy], i) => {
        const r = 11;
        const k = r / 4.3;
        const a = SCREW_SLOT_DEG[i % SCREW_SLOT_DEG.length];
        return (
            `<circle cx="${cx}" cy="${cy}" r="${n(r + 1.6 * k)}" fill="rgba(120,105,80,.10)"/>` +
            realDrop(cx, cy, r, [-0.7 * k, 1.1 * k, 1.4 * k, 'rgba(0,0,0,.35)']) +
            `<circle cx="${cx}" cy="${cy}" r="${r}" fill="url(#rsScrew)" stroke="rgba(0,0,0,.38)" stroke-width="${n(0.6 * k)}"/>` +
            `<g transform="translate(${cx} ${cy}) rotate(${a})"><path d="M${n(-r * 0.86)} 0H${n(r * 0.86)}" stroke="#45474a" stroke-width="${n(0.95 * k)}"/>` +
            `<path d="M${n(-r * 0.8)} ${n(0.62 * k)}H${n(r * 0.8)}" stroke="#fff" stroke-opacity=".85" stroke-width="${n(0.35 * k)}"/></g>`
        );
    }).join('');

    /* ---------- 細掣（三粒）：倒角銀圈 + 拉絲鋁面 + 凸字 icon ---------- */
    const buttonReal = ([x, y, name], st) => {
        const { lit, disabled, glyph } = buttonState(name, st);
        const { glow } = ALBUMS[st.album];
        const k = BTN.r / 16.3;
        const ringR = BTN.r + BTN.ringGap + BTN.ringWidth / 2;
        const noLyrics = name === 'info' && st.song && !songHasLyrics(st);
        const label = name === 'mode' ? `${BUTTON_LABEL.mode}：${MODE_LABEL[ui.mode]}` : noLyrics ? `${BUTTON_LABEL.info}（${T.noLyrics}）` : BUTTON_LABEL[name];
        let out = `<g data-act="${name}" role="button" aria-label="${label}"${disabled ? ' aria-disabled="true"' : ''}>`;
        if (lit) {
            out += `<circle cx="${x}" cy="${y}" r="${ringR}" fill="none" stroke="${glow}" stroke-width="9" opacity=".7" filter="url(#fGlow)"/>`;
            out += `<circle cx="${x}" cy="${y}" r="${ringR}" fill="none" stroke="${glow}" stroke-width="${BTN.ringWidth}"/>`;
        }
        out += realDrop(x, y, BTN.r, [-2.5 * k, 4.5 * k, 7 * k, 'rgba(60,50,30,.3)']) + realDrop(x, y, BTN.r, [-0.6 * k, 1.2 * k, 1.6 * k, 'rgba(0,0,0,.38)']);
        out += `<circle cx="${x}" cy="${y}" r="${BTN.r}" fill="url(#rsBevel)" stroke="rgba(0,0,0,.28)" stroke-width="${n(0.5 * k)}"/>`;
        out += realFace(x, y, 14.1 * k, k);
        out += `<g opacity=".9">${icon(glyph, x + 0.35 * k, y + 0.5 * k, ICON_SIZE, '#fff')}</g>`; // 凹刻：白色錯位
        out += icon(glyph, x, y, ICON_SIZE, lit ? glow : REAL_INK.icon);
        if (disabled) out += `<circle cx="${x}" cy="${y}" r="${BTN.r + 1}" fill="${REAL_PAPER.stops[1][0]}" opacity=".62"/>`;
        return `${out}</g>`;
    };

    /* ---------- 唱盤邊 + 黑膠 ---------- */
    const platterReal = () => {
        const r = PLATTER.r;
        const k = r / 260.7;
        return (
            realDrop(DISC.x, DISC.y, r, [-12 * k, 18 * k, 34 * k, 'rgba(60,48,28,.30)']) +
            realDrop(DISC.x, DISC.y, r, [-3 * k, 6 * k, 9 * k, 'rgba(0,0,0,.24)']) +
            realTex('platter', DISC.x, DISC.y, r) +
            spindlePin(DISC.x, DISC.y)
        );
    };
    /** 黑膠 + 圓標（R5 坑紋、分軌、反光）：反光固定唔轉，碟芯跟碟轉 */
    const vinylLabelArtReal = (kind, id, spin, delayMs) => {
        const r = ART;
        const k = r / VINYL_PX.r;
        const S = DISC_STYLES['vinyl-label'];
        const labelR = r * S.label;
        let out = `<clipPath id="${id}"><path clip-rule="evenodd" d="${ringPath(r, r * S.hole)}"/></clipPath>`;
        out += `<clipPath id="${id}-label"><circle r="${n(labelR)}"/></clipPath>`;
        out += `<g clip-path="url(#${id})">${realTex('vinyl', 0, 0, r)}`;
        out += `<circle r="${n(labelR + 1.2 * k)}" fill="none" stroke="#000" stroke-opacity=".6" stroke-width="${n(2 * k)}" filter="${realBlur(1.5 * k)}"/>`;
        const label = `<g clip-path="url(#${id}-label)">${labelArt(kind, labelR)}</g>`;
        out += spinGroup(label, spin, delayMs);
        out += ring(0, 0, labelR - 0.3 * k, 'url(#rsSunk)', 1.6 * k, ' opacity=".5"');
        out += ring(0, 0, labelR, 'rgba(0,0,0,.85)', 0.7 * k);
        out += '</g>';
        out += ring(0, 0, r - 0.8 * k, 'rgba(255,255,255,.16)', 0.8 * k);
        out += ring(0, 0, r, '#000', 0.5 * k);
        return out + holeEdge(r * S.hole);
    };
    /** 碟嘅落影：碟貼住唱盤，影細而實（預覽 -1.2px 2.2px 3px） */
    const discShadeReal = (style) => {
        const k = ART / VINYL_PX.r;
        return `<path fill-rule="evenodd" d="${ringPath(ART, ART * discHole(style))}" fill="#000" opacity=".65" filter="${realBlur(1.5 * k)}" transform="translate(${n(-1.2 * k)} ${n(2.2 * k)})"/>`;
    };

    /* ---------- 唱片壓碟（中間嗰粒播放掣）：拉絲鋁 → 滾花 → 倒角 → 黑色嵌片 ---------- */
    const recordWeightReal = (r) => {
        const k = r / 28.5;
        let out = realDrop(0, 0, r, [-3 * k, 5 * k, 9 * k, 'rgba(0,0,0,.5)']);
        out += realTex('shadeAlu', 0, 0, r) + ring(0, 0, r - 0.4 * k, 'url(#rsRim)', 0.9 * k) + ring(0, 0, r, 'rgba(0,0,0,.55)', 0.6 * k);
        out += realTex('knurl', 0, 0, 25 * k) + ring(0, 0, 25 * k, 'rgba(0,0,0,.45)', 0.5 * k);
        out += realDrop(0, 0, 20 * k, [0, 0.8 * k, 1.5 * k, 'rgba(0,0,0,.4)']);
        out += `<circle r="${n(20 * k)}" fill="url(#rsBevelWeight)" stroke="rgba(0,0,0,.5)" stroke-width="${n(0.5 * k)}"/>`;
        out += `<circle r="${n(r * WEIGHT.inlay)}" fill="url(#rsInlay)" stroke="#000" stroke-width="${n(0.6 * k)}"/>`;
        out += ring(0, 0, r * WEIGHT.inlay - 0.6 * k, 'url(#rsSunk)', 1.2 * k, ' opacity=".6"');
        return out;
    };

    /* ---------- 唱臂（R3、R4）：J 位，主管直落、彎一下、直管入唱頭；銀色唱頭 ---------- */
    const ARM_REAL = {
        play: 99.2, // 主管方向（預覽 (327.5, 239.3) → (298.2, 419.77)）；泊位照用 ARM.park
        pivot: [327.5, 239.3], // 預覽 px
        path: 'M327.5 239.3 298.2 419.77Q296.12 432.6 298.31 441.33L301.48 453.94',
        shadow: [-11, 8], // 落影（預覽 px，畫面方向）
        lifted: [-18, 14], // 唱針升起：影移遠
    };
    const ARM_REAL_SCREWS = [[310.5, 222.3, 25], [344.5, 222.3, -50], [310.5, 256.3, 70], [344.5, 256.3, -15]];
    const ARM_REAL_TUBE = [['#3a3d40', 7.4], ['#7f8387', 6.4], ['#c3c6c9', 4.8], ['#f0f1f2', 2.6, 'translate(.8 -.1)'], ['#ffffff', 1, 'translate(1.2 -.15)'], ['#4d5054', 0.7, 'translate(-1.8 .25)', 0.75]];
    const ARM_REAL_CW = `<g transform="translate(327.5 239.3) rotate(9.2)"><rect x="-2.7" y="-21" width="5.4" height="14" fill="url(#rg-ring)"/><rect x="-2.7" y="-21" width="5.4" height="14" fill="url(#rg-thread)"/><rect x="-15.5" y="-58" width="31" height="39" rx="3.2" fill="url(#rg-cw)" stroke="#232527" stroke-width=".5"/><rect x="-15.2" y="-51" width="30.4" height="14" fill="url(#rg-knurl)"/><rect x="-15.2" y="-51.2" width="30.4" height=".5" fill="#000" opacity=".35"/><rect x="-15.2" y="-37" width="30.4" height=".5" fill="#000" opacity=".35"/><rect x="-15.2" y="-36.5" width="30.4" height=".4" fill="#fff" opacity=".6"/><rect x="-15.2" y="-31.6" width="30.4" height="8.4" fill="#17181a" opacity=".82"/><rect x="-14" y="-29.4" width="28" height="3" fill="url(#rg-scale)"/><rect x="-15.2" y="-22.9" width="30.4" height=".4" fill="#fff" opacity=".55"/><rect x="-14.6" y="-57.4" width="29.2" height="1.6" rx=".8" fill="#fff" opacity=".45"/><rect x="-5.2" y="12.6" width="10.4" height="5.6" rx="1.1" fill="url(#rg-ring)" stroke="#2c2e30" stroke-width=".4"/><rect x="-5" y="13.4" width="10" height="4" fill="url(#rg-knurl)"/><rect x="-4.7" y="99.8" width="9.4" height="4.8" rx="1" fill="url(#rg-dark)" stroke="#000" stroke-width=".3"/><rect x="-4.4" y="100.3" width="8.8" height=".5" fill="#fff" opacity=".28"/><rect x="-4.3" y="168" width="8.6" height="2.4" rx=".6" fill="url(#rg-ring)" stroke="#2c2e30" stroke-width=".3"/></g>`;
    const ARM_REAL_HUB = `<g transform="translate(327.5 239.3)"><circle r="12.4" cx="-.8" cy="1.2" fill="#000" opacity=".28"/><circle r="11.7" fill="url(#rg-hub)" stroke="#34363a" stroke-width=".5"/><circle r="9" fill="none" stroke="#000" stroke-opacity=".3" stroke-width=".5"/><circle r="8.4" fill="none" stroke="#fff" stroke-opacity=".75" stroke-width=".5"/><circle r="5.6" fill="url(#rg-ring)" stroke="#2c2e30" stroke-width=".4"/><circle r="3.4" fill="#151617"/><path d="M0 -1.9 1.65 -.95 1.65 .95 0 1.9 -1.65 .95 -1.65 -.95z" fill="#000" stroke="#55585b" stroke-width=".35"/></g>`;
    /** 銀色唱頭（turntable_parts.head_group('silver') 嘅輸出）：唱頭小燈冇咗（HANDOFF §9，Q2） */
    const ARM_REAL_HEAD = `<g transform="translate(301.48 453.94) rotate(75.9)"><ellipse cx="29" cy="3" rx="3" ry="1.8" fill="#000" opacity=".5"/><path d="M24 -4.6 31.2 -3.2V3.2L24 4.6z" fill="#18191b" stroke="#000" stroke-width=".3"/><path d="M29 -2.9 30.8 -2.6V-.8z" fill="#fff" opacity=".3"/><path d="M31.2 -1.6V1.6" fill="none" stroke="#fff" stroke-opacity=".28" stroke-width=".4"/><path d="M20.5 6C21.2 10.5 19.8 13.4 17 15.6" fill="none" stroke="#3f4245" stroke-width="2.2" stroke-linecap="round"/><path d="M20.5 6C21.2 10.5 19.8 13.4 17 15.6" fill="none" stroke="#e3e5e7" stroke-width="1.1" stroke-linecap="round"/><circle cx="17" cy="15.6" r="1.35" fill="#e3e5e7" stroke="#3f4245" stroke-width=".5"/><rect x="-6.4" y="-5" width="5.6" height="10" rx="1" fill="url(#rg-collar-silver)" stroke="#000" stroke-width=".4"/><rect x="-5.8" y="-4.6" width="4.4" height="9.2" fill="url(#rg-knurl-h)"/><rect x="-.9" y="-4.2" width="1.7" height="8.4" fill="url(#rg-collar-silver)" stroke="#000" stroke-width=".3"/><path d="M1.6 -8 26.2 -7Q28 -6.9 28 -5.2V5.2Q28 6.9 26.2 7L1.6 8Q0 8.05 0 6.4V-6.4Q0 -8.05 1.6 -8z" fill="url(#rg-head-silver)" stroke="#3f4245" stroke-width=".45"/><path d="M1.6 -8 26.2 -7Q28 -6.9 28 -5.2V5.2Q28 6.9 26.2 7L1.6 8Q0 8.05 0 6.4V-6.4Q0 -8.05 1.6 -8z" fill="url(#rg-brush)"/><path d="M2 -6.8 26 -5.9V-3L2 -3.4z" fill="#fff" opacity=".28"/><path d="M1.8 -7.4 26 -6.4" fill="none" stroke="#fff" stroke-opacity=".95" stroke-width=".5" stroke-linecap="round"/><path d="M1.8 7.4 26 6.4" fill="none" stroke="#000" stroke-opacity=".28" stroke-width=".45" stroke-linecap="round"/><path d="M27.4 -5V5" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width=".4" stroke-linecap="round"/><path d="M5.2 -7.3V7.3" fill="none" stroke="#000" stroke-opacity=".5" stroke-width=".45" stroke-linecap="round"/><path d="M5.75 -7.2V7.2" fill="none" stroke="#fff" stroke-opacity=".75" stroke-width=".35" stroke-linecap="round"/><rect x="9.5" y="-4.6" width="13" height="2.2" rx="1.1" fill="#17181a" stroke="#000" stroke-opacity=".55" stroke-width=".3"/><rect x="9.5" y="2.4" width="13" height="2.2" rx="1.1" fill="#17181a" stroke="#000" stroke-opacity=".55" stroke-width=".3"/><path d="M7 .3H24.5" fill="none" stroke="#000" stroke-opacity=".4" stroke-width=".5" stroke-linecap="round"/><path d="M7 -.2H24.5" fill="none" stroke="#fff" stroke-opacity=".75" stroke-width=".35" stroke-linecap="round"/><circle cx="18.5" cy="-3.15" r="2.3" fill="#000" opacity=".35"/><circle cx="18.5" cy="-3.5" r="2.1" fill="url(#rg-screw)" stroke="#000" stroke-opacity=".6" stroke-width=".3"/><rect x="16.9" y="-3.82" width="3.2" height=".64" fill="#050506" transform="rotate(-25 18.5 -3.5)"/><circle cx="18.5" cy="3.85" r="2.3" fill="#000" opacity=".35"/><circle cx="18.5" cy="3.5" r="2.1" fill="url(#rg-screw)" stroke="#000" stroke-opacity=".6" stroke-width=".3"/><rect x="16.9" y="3.18" width="3.2" height=".64" fill="#050506" transform="rotate(40 18.5 3.5)"/><circle cx="2.6" cy="0" r="1" fill="#2a2b2e" stroke="#fff" stroke-opacity=".25" stroke-width=".3"/><path d="M25.2 -2.2H26.6M25.2 0H26.6M25.2 2.2H26.6" fill="none" stroke="#000" stroke-opacity=".45" stroke-width=".35" stroke-linecap="round"/></g>`;
    /** 唱頭小燈（用戶 2026-12-04 要保留）：唱頭座標（同 ARM_REAL_HEAD），兩條長槽中間；播緊著專輯色，停咗係凹入嘅深灰 */
    const ARM_REAL_HEAD_AT = 'translate(301.48 453.94) rotate(75.9)';
    const ARM_REAL_LED = { x: 14, y: 0, r: 1.6, halo: 3.6, off: '#2a2b2e', glint: 0.45 };
    const ledReal = (playing, glow) => {
        const { x, y, r, halo, off, glint } = ARM_REAL_LED;
        const lit = playing ? `<circle cx="${x}" cy="${y}" r="${halo}" fill="${glow}" opacity=".55" filter="${realBlur(1.2)}"/>` : '';
        const dot = `<circle cx="${x}" cy="${y}" r="${r + 0.35}" fill="#000" opacity=".45"/><circle cx="${x}" cy="${y}" r="${r}" fill="${playing ? glow : off}"/>`;
        const shine = `<circle cx="${x + r * 0.3}" cy="${y - r * 0.35}" r="${r * 0.35}" fill="#fff" opacity="${glint}"/>`;
        return `<g transform="${ARM_REAL_HEAD_AT}"><g data-swap="led">${lit}${dot}${shine}</g></g>`;
    };
    const ARM_REAL_HEAD_SHADOW = '<g transform="translate(301.48 453.94) rotate(75.9)"><rect x="-6.4" y="-8" width="37.6" height="16" rx="1.8"/><path d="M20.5 6C21.2 10.5 19.8 13.4 17 15.6" fill="none" stroke="#000" stroke-width="2.2"/></g>';

    /**
     * 第 27 版：唱臂外層有反轉（mirror）同轉角（turnDeg）時，將畫面方向嘅落影位移換算返唱臂入面嘅方向，
     * 令落影喺畫面上照舊向左下（光源右上）。冇外層 = 照用原本位移
     */
    const armShadowOffset = ([sx, sy], frame) => {
        if (!frame) return [sx, sy];
        const a = (-frame.turnDeg * Math.PI) / 180;
        const rx = sx * Math.cos(a) - sy * Math.sin(a);
        const ry = sx * Math.sin(a) + sy * Math.cos(a);
        return [frame.mirror ? -rx : rx, ry];
    };
    const tonearmReal = (st) => {
        const { x, y, park } = ARM;
        const { play, pivot: [px, py], path } = ARM_REAL;
        // 第 27 版：細唱片機嘅反向唱臂有自己嘅泊位（st.parkDeg）；落影要喺外層反轉、轉角之後仍然向左下（st.armFrame）
        const parkDeg = st.parkDeg ?? park;
        const deg = armOnDisc(st) ? play : parkDeg;
        const lifted = armLifted(st);
        // screen：預覽座標（唔跟唱臂轉）；local：預覽座標 → 唱臂自己（成組跟住轉 deg）
        const screen = `translate(${x} ${y}) scale(${n3(ARM_RS)}) translate(${-px} ${-py})`;
        const local = `scale(${n3(ARM_RS)}) rotate(${-play}) translate(${-px} ${-py})`;
        const baseDrop = ([dx, dy, blur, color]) => realDrop(px, py, 33.7, [...armShadowOffset([dx, dy], st.armFrame), blur, color]);
        let base = baseDrop([-7, 10, 14, 'rgba(60,50,30,.30)']) + baseDrop([-1.5, 2.5, 3, 'rgba(0,0,0,.35)']);
        base += realTex('armBase', px, py, 33.7) + ring(px, py, 33.7, 'rgba(0,0,0,.4)', 0.5);
        ARM_REAL_SCREWS.forEach(([sx, sy, a]) => {
            base += `<g transform="translate(${sx} ${sy}) rotate(${a})"><circle r="2.5" cy=".4" fill="#000" opacity=".25"/><circle r="2.1" fill="url(#rg-screw)"/><rect x="-1.5" y="-.3" width="3" height=".6" fill="#0a0a0b"/><circle r="2.1" fill="none" stroke="#fff" stroke-opacity=".4" stroke-width=".3"/></g>`;
        });
        let out = `<g transform="${screen}">${base}</g>`;
        const [sx, sy] = armShadowOffset(lifted ? ARM_REAL.lifted : ARM_REAL.shadow, st.armFrame);
        // 落影要喺畫面方向（左下）：喺跟住轉嘅組入面先轉返 −deg 再移位
        const shadowAt = `rotate(${-deg}deg) translate(${n(sx * ARM_RS)}px, ${n(sy * ARM_RS)}px) rotate(${deg}deg)`;
        const shade =
            `<path d="${path}" fill="none" stroke="#000" stroke-width="7"/>` +
            '<g transform="translate(327.5 239.3) rotate(9.2)"><rect x="-15.5" y="-58" width="31" height="39" rx="3.2"/><rect x="-2.7" y="-20" width="5.4" height="20"/></g>' +
            ARM_REAL_HEAD_SHADOW;
        out += `<g data-anim="arm"${st.armFresh ? ' class="arm-in"' : ''} style="transform: translate(${x}px, ${y}px) rotate(${deg}deg); --arm-at: translate(${x}px, ${y}px); --arm-park: ${parkDeg}deg; --arm-play: ${play}deg"><g data-anim="armlift" style="transform: scale(${lifted ? ARM_LIFT.scale : 1})">`;
        out += `<g data-anim="armshadow-r" style="transform: ${shadowAt}"><g transform="${local}" filter="${realBlur(2.7)}" opacity=".5">${shade}</g></g>`;
        out += `<g transform="${local}"><g fill="none" stroke-linejoin="round">`;
        ARM_REAL_TUBE.forEach(([color, width, move, opacity]) => {
            out += `<path d="${path}" stroke="${color}" stroke-width="${width}"${move ? ` transform="${move}"` : ''}${opacity ? ` opacity="${opacity}"` : ''}/>`;
        });
        out += `</g>${ARM_REAL_CW}${ARM_REAL_HUB}${ARM_REAL_HEAD}${ledReal(isPlaying(st), ALBUMS[st.album].glow)}</g>`;
        return `${out}</g></g>`;
    };

    /* ---------- 大旋鈕：滾花外圈 + 倒角 + 拉絲鋁面 + 刻坑指針 ---------- */
    const knobReal = (st) => {
        const { x, y, r } = KNOB;
        const { accent, glow } = ALBUMS[st.album];
        const k = r / 28;
        let out = `<g pointer-events="none">${knobScale(st)}</g>`;
        out += `<circle data-anim="knobglow" cx="${x}" cy="${y}" r="${r + 9}" fill="none" stroke="${glow}" stroke-width="5" filter="url(#fGlow)" style="opacity: ${n(clamp01(st.wheel * 1.5))}" pointer-events="none"/>`;
        let body = ring(x, y, r + 2.3 * k, 'rgba(255,255,255,.75)', 0.6 * k) + ring(x, y, r + 1.3 * k, 'rgba(120,105,80,.10)', 1.4 * k);
        body += realDrop(x, y, r, [-7 * k, 11 * k, 15 * k, 'rgba(60,48,28,.34)']) + realDrop(x, y, r, [-2 * k, 3.5 * k, 4 * k, 'rgba(0,0,0,.34)']);
        body += realTex('knurl', x, y, r) + ring(x, y, r, 'rgba(0,0,0,.5)', 0.6 * k);
        body += realDrop(x, y, 24.3 * k, [0, 0.8 * k, 1.6 * k, 'rgba(0,0,0,.45)']);
        body += `<circle cx="${x}" cy="${y}" r="${n(24.3 * k)}" fill="url(#rsBevelKnob)" stroke="rgba(0,0,0,.45)" stroke-width="${n(0.5 * k)}"/>`;
        body += realFace(x, y, 22.7 * k, k);
        const pointerDeg = st.pointerDeg ?? stAngle(st, currentPos(st));
        // 指針：刻坑（預覽係深色），專輯色照舊做指示（Q1 預設：專輯色規則不變）
        const from = 9.3 * k;
        const to = 20.7 * k;
        const pointer =
            `<path d="M${n(from)} ${n(0.6 * k)}H${n(to)}" stroke="#fff" stroke-opacity=".9" stroke-width="${n(2.2 * k)}" stroke-linecap="round"/>` +
            `<path d="M${n(from)} 0H${n(to)}" stroke="${accent}" stroke-width="${n(2.2 * k)}" stroke-linecap="round"/>`;
        body += `<g data-anim="pointer" style="transform: translate(${x}px, ${y}px) rotate(${n(pointerDeg)}deg)"><g data-swap="pointer">${pointer}</g></g>`;
        out += `<g data-act="wheel" role="button" aria-label="${st.wheel > 0.5 ? T.changeDiscDone : T.changeDisc}">${body}</g>`;
        return out;
    };
    /** 刻度線：深色 + 右下白色錯位（凹刻）；錯位要喺畫面方向，所以先轉返 −角度 */
    const tickReal = (on, long, angle, accent) => {
        const to = on || long ? SCALE.long : SCALE.outer;
        const width = on ? 5 : long ? 2.6 : 1.6;
        const emboss = `<g transform="rotate(${n(-angle)}) translate(1 1.4) rotate(${n(angle)})"><path d="M${SCALE.inner} 0H${to}" stroke="#fff" stroke-opacity=".9" stroke-width="${width}" stroke-linecap="round"/></g>`;
        return emboss + `<path d="M${SCALE.inner} 0H${to}" stroke="${on ? accent : REAL_INK.tick}" stroke-width="${width}" stroke-linecap="round"/>`;
    };

    /* ---------- MV 電視（R5–R7）：預覽座標（px，機身左上角做原點）× tvK ---------- */
    const TV_PX = { w: 366.2, h: 326.7, corner: 14 };
    const tvK = () => TV.w / TV_PX.w;
    /** 顯像管弧面（tv_parts.barrel）：四邊向外拱嘅圓角長方形 */
    const BARREL_K = 0.55;
    const barrel = ([w, h, bx, by, c, cv]) => {
        const span = (w - 2 * c) * 0.3;
        const vspan = (h - 2 * by - 2 * cv) * 0.3;
        const [top, bottom, left, right] = [by, h - by, bx, w - bx];
        const [y1, y2] = [by + cv, h - by - cv];
        const f = (v) => n3(v);
        const seg = (...pts) => `C${pts.map(f).join(' ')}`;
        const k = BARREL_K;
        return [
            `M${f(c)} ${f(top)}`,
            seg(c + span, -by / 3, w - c - span, -by / 3, w - c, top),
            seg(w - c + k * (c - bx), top, right, y1 - k * cv, right, y1),
            seg(w + bx / 3, y1 + vspan, w + bx / 3, y2 - vspan, right, y2),
            seg(right, y2 + k * cv, w - c + k * (c - bx), bottom, w - c, bottom),
            seg(w - c - span, h + by / 3, c + span, h + by / 3, c, bottom),
            seg(c - k * (c - bx), bottom, left, y2 + k * cv, left, y2),
            seg(-bx / 3, y2 - vspan, -bx / 3, y1 + vspan, left, y1),
            seg(left, y1 - k * cv, c - k * (c - bx), top, c, top),
            'z',
        ].join('');
    };
    const TV_SHAPES = {
        glass: [249, 218.3, 2.4, 5.5, 26, 24], // R6：左右拱 2.4、上下拱 5.5
        bezel: [273, 237.7, 1.4, 3, 24, 23],
        bezelEdge: [271, 235.7, 1.4, 3, 23.5, 22.5],
        lip: [260.4, 227.7, 2, 4.5, 26, 24],
    };
    const TV_SCREEN = { x: 15.1, y: 14, glass: [27.1, 23.7], picture: { x: 4.7, y: 42.3, w: 239, h: 134.4 } };
    const TV_PANEL_PX = { x: 292.8, y: 15.7, w: 58.3, h: 234.7, knobs: [[29.15, 93.2, 45], [29.15, 173.2, 18]], icons: [[22, 120.2], [19.2, 202.2]], grilleRows: 8 };
    const TV_FRONT_PX = { x: 9.8, y: 9.4, w: 347, h: 247 }; // 黑色面板
    const TV_STRIP_PX = { lineX: 25.4, lineY: 265.2, lineW: 192.4, dashY: 308.1, dashW: 188.4, rowY: 288.5, buttonY: 290.7, buttonX: [254.6, 299, 343.4], buttonR: 14.5 };
    const TV_LEGS_PX = [[62, 324.7, -11], [304.3, 324.7, 11]]; // R7：頂中心、外撇 11°
    const TV_ANTENNA_BASE = [183.1, -4.3];
    const rr = (x, y, w, h, r, attrs = '') => `<rect x="${n3(x)}" y="${n3(y)}" width="${n3(w)}" height="${n3(h)}" rx="${n3(r)}"${attrs ? ` ${attrs}` : ''}/>`;

    const tvLegArt = () =>
        '<g clip-path="url(#tv-leg-clip)">' +
        '<path d="M-13.8 0H13.8L7.3 25.5Q0 28.1 -7.3 25.5z" fill="url(#tv-leg-metal)"/>' +
        `<path d="M-13.8 0H-9.9L-5.1 27H-7.4z" fill="#26282a" opacity=".5" filter="${realBlur(0.5)}"/>` +
        `<path d="M13.8 0H11.9L6.2 27H7.4z" fill="#26282a" opacity=".42" filter="${realBlur(0.5)}"/>` +
        `<path d="M2.1 0H7.5L4 27H1.1z" fill="#ffffff" opacity=".96" filter="${realBlur(0.5)}"/>` +
        '<path d="M-11.9 0H-10.7L-5.6 27H-6.2z" fill="#ffffff" opacity=".28"/>' +
        '<path d="M-9.31 17.6Q0 20.8 9.31 17.6L7.3 25.5Q0 28.1 -7.3 25.5z" fill="url(#tv-leg-foot)"/>' +
        '<path d="M-9.31 17.6Q0 20.8 9.31 17.6L8.95 19.2Q0 22.4 -8.95 19.2z" fill="#000" opacity=".5"/>' +
        '<path d="M-9.85 15.5Q0 18.8 9.85 15.5L9.31 17.6Q0 20.8 -9.31 17.6z" fill="url(#tv-leg-ring)" stroke="#2c2e30" stroke-width=".3"/>' +
        '<path d="M-9.8 15.75Q0 19.05 9.8 15.75" fill="none" stroke="#ffffff" stroke-opacity=".8" stroke-width=".35"/>' +
        '<path d="M-10.1 14.7Q0 18 10.1 14.7L9.85 15.6Q0 18.9 -9.85 15.6z" fill="#000" opacity=".28"/>' +
        '<rect x="-15" y="0" width="30" height="13" fill="url(#tv-leg-occ)"/><rect x="-15" y="20.5" width="30" height="8.5" fill="url(#tv-leg-low)"/></g>' +
        '<path d="M-13.8 0H13.8L7.3 25.5Q0 28.1 -7.3 25.5z" fill="none" stroke="#1c1d1f" stroke-width=".4"/>';

    /** 天線：以底座做原點（升起之後先彈出） */
    const tvAntennaReal = () => {
        const [bx, by] = TV_ANTENNA_BASE;
        const at = (x, y) => `${n3(x - 13.2 - bx)} ${n3(y - 457.3 - by)}`; // 預覽畫面座標 → 天線座標
        const rods = [['M192.6 453 120 350', 'translate(.5 -.2)'], ['M200 453 269.3 335.3', 'translate(.5 .2)']].map(([d, hi]) => [d.replace(/([\d.]+) ([\d.]+)/g, (m, x, y) => at(Number(x), Number(y))), hi]);
        let out = `<g filter="${realBlur(1.6)}" opacity=".28" transform="translate(-4 5)" fill="none" stroke="#000" stroke-width="2.4">${rods.map(([d]) => `<path d="${d}"/>`).join('')}</g>`;
        out += '<g fill="none" stroke-linecap="round">';
        rods.forEach(([d, hi]) => {
            out += `<path d="${d}" stroke="#45474b" stroke-width="2.8"/><path d="${d}" stroke="#b9bcbf" stroke-width="2"/><path d="${d}" stroke="#ffffff" stroke-width=".8" transform="${hi}"/>`;
        });
        out += '</g><g fill="none" stroke-linecap="butt">';
        const seg = (a, b, stroke, width) => `<path d="M${at(...a)} ${at(...b)}" stroke="${stroke}" stroke-width="${width}"/>`;
        out += seg([192.6, 453], [163.6, 411.8], '#3a3d40', 4) + seg([192.6, 453], [163.6, 411.8], '#c9cbcd', 3) + seg([193.2, 452.7], [164.2, 411.5], '#ffffff', 1);
        out += seg([165.3, 414.3], [163.6, 411.8], '#6a6d71', 4.4) + seg([142.5, 382], [141, 379.8], '#7b7e82', 3);
        out += seg([200, 453], [227.7, 406], '#3a3d40', 4) + seg([200, 453], [227.7, 406], '#c9cbcd', 3) + seg([200.6, 453.3], [228.3, 406.3], '#ffffff', 1);
        out += seg([226.2, 408.6], [227.7, 406], '#6a6d71', 4.4) + seg([247, 373.2], [248.4, 370.8], '#7b7e82', 3);
        out += '</g>';
        [[120, 350], [269.3, 335.3]].forEach(([x, y]) => {
            const [cx, cy] = at(x, y).split(' ');
            out += `<circle cx="${cx}" cy="${cy}" r="3.4" fill="url(#tv-ball)" stroke="#3a3d40" stroke-width=".4"/>`;
        });
        return out;
    };

    /** 電視旋鈕：黑色刻度盤 24 格 + 滾花銀帽 + 拉絲鋁面 + 凸起把手 */
    const tvKnobReal = (cx, cy, angle, label, k) => {
        let out = hitRect(cx, cy, HIT / k, HIT / k);
        out += realDrop(cx, cy, 25.8, [-2, 4, 6, 'rgba(0,0,0,.95)']);
        out += `<circle cx="${cx}" cy="${cy}" r="25.8" fill="url(#rsTvDial)" stroke="rgba(255,255,255,.32)" stroke-width=".7"/>`;
        out += ring(cx, cy, 25.1, 'url(#rsRim)', 1.4, ' opacity=".25"');
        let ticks = '';
        for (let i = 0; i < 24; i += 1) {
            const long = i % 6 === 0;
            const [r0, r1] = long ? [18.4, 23.2] : [19.6, 22.6];
            const [x1, y1] = polar(cx, cy, r0, i * 15);
            const [x2, y2] = polar(cx, cy, r1, i * 15);
            ticks += `<path d="M${n3(x1)} ${n3(y1)}L${n3(x2)} ${n3(y2)}" stroke-width="${long ? 1 : 0.6}"/>`;
        }
        out += `<g stroke="#e9e6dc" stroke-opacity=".9" stroke-linecap="round">${ticks}</g>`;
        out += realDrop(cx, cy, 16.8, [-2.4, 5, 6, 'rgba(0,0,0,.95)']) + realDrop(cx, cy, 16.8, [-0.6, 1.4, 1.6, '#000']);
        out += realTex('knurl', cx, cy, 16.8) + ring(cx, cy, 16.8, '#000', 0.6);
        out += realFace(cx, cy, 14, 1);
        out += `<g transform="translate(${n3(cx - 0.6)} ${n3(cy + 1.4)}) rotate(${angle})" filter="${realBlur(0.9)}" opacity=".6"><rect x="-12.5" y="-3.3" width="25" height="6.6" rx="3.3"/></g>`;
        out += `<g transform="translate(${cx} ${cy}) rotate(${angle})"><rect x="-12.5" y="-3.3" width="25" height="6.6" rx="3.3" fill="url(#rsTvHandle)" stroke="rgba(0,0,0,.5)" stroke-width=".5"/>`;
        out += '<path d="M-11 -2.7H11" stroke="#fff" stroke-width=".6" stroke-linecap="round"/>';
        out += '<rect x="3.9" y="-.8" width="6.4" height="1.6" rx=".8" fill="#1b1c1e"/><path d="M4.3 1.05H9.9" stroke="#fff" stroke-opacity=".8" stroke-width=".5"/></g>';
        return `<g role="slider" aria-label="${label}">${out}</g>`;
    };

    /** 電視播放掣：倒角銀圈 + 凹面拉絲鋁；生效中嘅掣專輯色光圈 */
    /** Duo：電視外層再縮咗 TV_FIT.scale，感應範圍補返（最多到掣與掣之間嘅距離，唔會重疊） */
    const tvHit = (k, pitchPx) => {
        const extra = (L.TV_FIT?.scale ?? 1) * (L.TV_STYLE === 'side' ? SIDE_TV_LAYOUT.buttonScale : 1); // 右邊直板嘅掣再縮一級
        return Math.min(HIT / k / extra, (pitchPx ?? Infinity) / (L.TV_STYLE === 'side' ? SIDE_TV_LAYOUT.buttonScale : 1));
    };
    const tvButtonReal = (name, i, active, glow, k) => {
        const S = TV_STRIP_PX;
        const [x, y, r] = [S.buttonX[i], S.buttonY, S.buttonR];
        const lit = name === active;
        const ICON = {
            tvplay: '<path d="M3.6 2 10 6 3.6 10z"/>',
            tvpause: '<path d="M3.2 2.2H5.2V9.8H3.2zM6.8 2.2H8.8V9.8H6.8z"/>',
            tvstop: '<rect x="2.8" y="2.8" width="6.4" height="6.4" rx=".9"/>',
        };
        const LABEL = { tvplay: T.tvPlay, tvpause: T.tvPause, tvstop: T.tvStop };
        const hit = tvHit(k, TV_STRIP_PX.buttonX[1] - TV_STRIP_PX.buttonX[0]);
        let out = hitRect(x, y, hit, hit);
        if (lit) {
            out += `<circle cx="${x}" cy="${y}" r="${r + 1.2}" fill="none" stroke="${glow}" stroke-width="4.8" opacity=".62" filter="${realBlur(2.4)}"/>`;
            out += realDrop(x, y, r, [-1.6, 3.4, 5, 'rgba(40,35,25,.3)']);
            out += ring(x, y, r + 0.75, glow, 1.5);
        } else {
            out += realDrop(x, y, r, [-2.4, 5, 7, 'rgba(40,35,25,.5)']) + realDrop(x, y, r, [-0.6, 1.4, 1.6, 'rgba(0,0,0,.5)']);
        }
        out += `<circle cx="${x}" cy="${y}" r="${r}" fill="url(#rsBevel)" stroke="rgba(0,0,0,.35)" stroke-width=".5"/>` + ring(x, y, r - 0.5, 'url(#rsRim)', 1);
        out += realFace(x, y, 12.3, 1, { sunk: true });
        out += `<g transform="translate(${n3(x - 6 + 0.35)} ${n3(y - 6 + 0.5)})" fill="#fff" opacity=".9">${ICON[name]}</g>`;
        out += `<g transform="translate(${x - 6} ${y - 6})" fill="${lit ? glow : REAL_INK.icon}">${ICON[name]}</g>`;
        return `<g data-act="${name}" role="button" aria-label="${LABEL[name]}" aria-pressed="${lit}">${out}</g>`;
    };

    /** 玻璃入面：MV 畫面（16:9）+ 掃描線 + 弧形遮罩 + 暗角 + 反光；開機／熄機喺畫面中心縮放 */
    const tvGlassReal = (st, glassPath) => {
        const P = TV_SCREEN.picture;
        const [gw, gh] = TV_SHAPES.glass;
        const crt = st.mvClosing ? ' class="crt-off"' : st.mvFresh ? ' class="crt-on"' : '';
        const id = `${st.album}-r`;
        let out = `<clipPath id="clip-glass-${id}"><path d="${glassPath}"/></clipPath>`;
        out += `<clipPath id="clip-tv-${id}"><rect x="${-P.w / 2}" y="${-P.h / 2}" width="${P.w}" height="${P.h}"/></clipPath>`;
        out += `<g clip-path="url(#clip-glass-${id})"><rect width="${gw}" height="${gh}" fill="url(#rsTube)"/>`;
        out += `<g transform="translate(${n3(P.x + P.w / 2)} ${n3(P.y + P.h / 2)})"><g${crt}>`;
        out += `<g clip-path="url(#clip-tv-${id})">${COVERS.komorebi(130)}</g>`;
        out += `<rect x="${n3(-P.w / 2 + 8.7)}" y="${n3(-P.h / 2 + 8.7)}" width="24" height="13" rx="3" fill="none" stroke="#fff" stroke-opacity=".9" stroke-width=".9"/>`;
        out += `<text x="${n3(-P.w / 2 + 20.7)}" y="${n3(-P.h / 2 + 18.2)}" text-anchor="middle" font-family="${SLAB}" font-size="8" fill="#fff">MV</text>`;
        out += `<text x="${n3(-P.w / 2 + 8.7)}" y="${n3(P.h / 2 - 10.9)}" font-family="${CJK}" font-weight="700" font-size="13" fill="#fff">${SONG.title}</text>`;
        out += `<rect x="${-P.w / 2}" y="${-P.h / 2}" width="${P.w}" height="${P.h}" fill="url(#rsScan)"/>`;
        out += `<rect class="crt-white" x="${-P.w / 2}" y="${-P.h / 2}" width="${P.w}" height="${P.h}" fill="#fff" opacity="0"/></g></g>`;
        // 四邊弧形遮罩（畫面邊微彎）、暗角、玻璃邊陰影、左上柔光、頂部跟弧度嘅反光線
        out += '<path d="M3 39H246V46.4Q124.5 39 3 46.4z" fill="#0c0c0d"/><path d="M3 180.2H246V172.6Q124.5 180 3 172.6z" fill="#0a0a0b"/>';
        out += '<path d="M3 39H7.2Q3.4 109.5 7.2 180H3z" fill="#0b0b0c"/><path d="M246 39H241.8Q245.6 109.5 241.8 180H246z" fill="#0b0b0c"/>';
        out += `<rect width="${gw}" height="${gh}" fill="url(#tv-vig)"/>`;
        out += `<path d="${glassPath}" fill="none" stroke="#000" stroke-width="20" opacity=".95" filter="${realBlur(6)}"/>`;
        out += '<ellipse cx="84" cy="36" rx="118" ry="54" fill="url(#tv-spec)"/>';
        out += `<path d="M30 18C92 10 157 10 219 18" fill="none" stroke="#fff" stroke-opacity=".14" stroke-width="10" stroke-linecap="round" filter="${realBlur(2.6)}"/>`;
        out += `<path d="M32 16.8C93 9 156 9 217 16.8" fill="none" stroke="#fff" stroke-opacity=".62" stroke-width="1.5" stroke-linecap="round" filter="${realBlur(0.6)}"/>`;
        out += `<path d="M42 203.6C97 210.4 152 210.4 207 203.6" fill="none" stroke="#fff" stroke-opacity=".09" stroke-width="5" stroke-linecap="round" filter="${realBlur(2.6)}"/>`;
        out += `<path d="M10.5 44C6.6 92 6.6 128 10.5 176" fill="none" stroke="#fff" stroke-opacity=".1" stroke-width="4" filter="${realBlur(2.6)}"/>`;
        return `${out}</g>`;
    };

    const tvSetRealPhone = (st) => {
        const { accent, glow } = ALBUMS[st.album];
        const k = tvK();
        const { w, h, corner } = TV_PX;
        const S = TV_STRIP_PX;
        const shell = (inset = 0, attrs = '') => rr(inset, inset, w - inset * 2, h - inset * 2, Math.max(0, corner - inset * 0.8), attrs);
        let out = '';
        if (!PHONE_FILL) { // Duo 打開・直：電視貼實機蓋，冇落地陰影、天線、機腳
        out += `<ellipse cx="172.8" cy="353.7" rx="170" ry="5" fill="#2a2117" opacity=".3" filter="${realBlur(6)}"/>`;
        // 天線（升起之後先彈出）+ 底座
        out += `<g transform="translate(${TV_ANTENNA_BASE.join(' ')})"><g class="tv-antenna">${tvAntennaReal()}</g></g>`;
        out += '<path d="M167.1 1.2V-2.3Q167.1 -5.5 170.3 -5.5H195.9Q199.1 -5.5 199.1 -2.3V1.2z" fill="url(#tv-base)" stroke="#3f4245" stroke-width=".5"/>';
        out += '<path d="M168.8 -4.3H197.4" stroke="#fff" stroke-opacity=".9" stroke-width=".5"/><circle cx="179.6" cy="-2.7" r="1.5" fill="#2c2e30"/><circle cx="186.6" cy="-2.7" r="1.5" fill="#2c2e30"/>';
        // 機腳（R7）：喺機身後面；腳底貼地陰影
        TV_LEGS_PX.forEach(([x, y, skew]) => {
            out += `<ellipse cx="${n3(x + (skew < 0 ? -8.8 : 1.1))}" cy="352.3" rx="13" ry="2.5" fill="#000" opacity=".6" filter="${realBlur(1.3)}"/>`;
            out += `<g transform="translate(${x} ${y}) skewX(${skew})">${tvLegArt()}</g>`;
        });
        }
        // 機身：橫向拉絲暖銀、圓邊、底部厚度、陰影落左下
        out += shell(0, `fill="rgba(50,40,25,.26)" filter="${realBlur(6.5)}" transform="translate(-8 18)"`);
        out += shell(0, `fill="rgba(0,0,0,.26)" filter="${realBlur(2)}" transform="translate(-2 5)"`);
        out += shell(0, 'fill="#645f56" transform="translate(0 3.6)"') + shell(0, 'fill="#8d897f" transform="translate(0 2.2)"');
        out += shell(0, 'fill="url(#rsShell)"') + shell(0, 'fill="url(#rsShellBrush)"');
        out += shell(0, `fill="#000" filter="${realInset(0, 2.4, 1.6, '#ffffff', 1)}"`) + shell(0, `fill="#000" filter="${realInset(2.2, 0, 2, '#ffffff', 0.7)}"`);
        out += shell(0, `fill="#000" filter="${realInset(-2.6, 0, 3, '#000000', 0.2)}"`) + shell(0, `fill="#000" filter="${realInset(0, -3.2, 3, '#000000', 0.32)}"`);
        out += shell(0, 'fill="none" stroke="rgba(0,0,0,.45)" stroke-width=".6"');
        out += rr(3.2, 3.2, w - 6.4, h - 6.4, Math.max(0, corner - 2.5), 'fill="none" stroke="rgba(255,255,255,.85)" stroke-width=".7"') + rr(3.55, 3.55, w - 7.1, h - 7.1, Math.max(0, corner - 2.8), 'fill="none" stroke="rgba(0,0,0,.2)" stroke-width=".6"');
        // 黑色面板：深凹
        const FP = TV_FRONT_PX;
        const front = (attrs) => rr(FP.x, FP.y, FP.w, FP.h, 10, attrs);
        out += rr(FP.x, FP.y + 1.6, FP.w, FP.h, 10, 'fill="rgba(255,255,255,.95)"') + rr(FP.x + 1.4, FP.y, FP.w, FP.h, 10, 'fill="rgba(255,255,255,.6)"');
        out += rr(FP.x, FP.y - 1.4, FP.w, FP.h, 10, `fill="rgba(0,0,0,.4)" filter="${realBlur(0.5)}"`);
        out += front('fill="url(#rsTvFront)" stroke="#000" stroke-width=".7"');
        out += front(`fill="#000" filter="${realInset(0, 3.4, 5, '#000000', 1)}"`) + front(`fill="#000" filter="${realInset(2.4, 0, 4, '#000000', 0.8)}"`);
        out += front(`fill="#000" filter="${realInset(-1.6, 0, 3, '#000000', 0.6)}"`) + front(`fill="#000" filter="${realInset(0, -1.2, 0, '#ffffff', 0.09)}"`);
        // 顯像管：米色邊框（上下向外拱）→ 內斜面 → 玻璃（R6）
        const glassPath = barrel(TV_SHAPES.glass);
        const bezel = barrel(TV_SHAPES.bezel);
        out += `<g transform="translate(${TV_SCREEN.x} ${TV_SCREEN.y})">`;
        out += `<path d="${bezel}" transform="translate(-2.2 4)" fill="#000" opacity=".9" filter="${realBlur(2.6)}"/>`;
        out += `<path d="${bezel}" fill="url(#tv-bz)" stroke="#141414" stroke-width=".6"/>`;
        out += `<path d="${barrel(TV_SHAPES.bezelEdge)}" transform="translate(1 1)" fill="none" stroke="url(#tv-bz-edge)" stroke-width="1.5"/>`;
        out += `<path d="${barrel(TV_SHAPES.lip)}" transform="translate(6.3 5)" fill="url(#tv-lip)" stroke="#000" stroke-opacity=".3" stroke-width=".5"/>`;
        out += `<path d="${glassPath}" transform="translate(12 9.7)" fill="#050506" stroke="#040404" stroke-width="2.4"/></g>`;
        out += `<g transform="translate(${TV_SCREEN.glass.join(' ')})">${PHONE_FILL ? tvGlassRealHv(st, glassPath) : tvGlassReal(st, glassPath)}</g>`;
        // 控制面板：喇叭柵 + 兩粒旋鈕（音量；快轉／倒轉）
        const P = TV_PANEL_PX;
        let panel = rr(-1.5, 3, P.w, P.h, 9, `fill="rgba(0,0,0,.85)" filter="${realBlur(2)}"`);
        panel += rr(-1.7, -1.7, P.w + 3.4, P.h + 3.4, 10.7, 'fill="#000"') + rr(-0.8, -0.8, P.w + 1.6, P.h + 1.6, 9.8, 'fill="rgba(255,255,255,.3)"');
        panel += rr(0, 0, P.w, P.h, 9, 'fill="url(#rsTvPanel)"');
        panel += rr(0, 0, P.w, P.h, 9, `fill="#000" filter="${realInset(0, 1.2, 0, '#ffffff', 0.16)}"`) + rr(0, 0, P.w, P.h, 9, `fill="#000" filter="${realInset(0, -2.4, 3, '#000000', 0.75)}"`);
        for (let gy = 8.7, row = 0; row < P.grilleRows; gy += 5.5, row += 1) {
            panel += `<rect x="8.7" y="${n3(gy)}" width="41.3" height="2.3" fill="#000"/><rect x="8.7" y="${n3(gy + 2.3)}" width="41.3" height=".45" fill="#fff" opacity=".16"/>`;
        }
        panel += tvKnobReal(P.knobs[0][0], P.knobs[0][1], P.knobs[0][2], T.tvVolume, k) + tvKnobReal(P.knobs[1][0], P.knobs[1][1], P.knobs[1][2], T.tvSeek, k);
        panel += `<g transform="translate(${P.icons[0].join(' ')})"><path d="M1 4.2H3.2L6.4 1.6V10.4L3.2 7.8H1z" fill="#d9d6cc"/><path d="M8.4 4.1Q9.6 6 8.4 7.9M10.2 2.6Q12.6 6 10.2 9.4" fill="none" stroke="#d9d6cc" stroke-width="1.1" stroke-linecap="round"/></g>`;
        panel += `<g transform="translate(${P.icons[1].join(' ')})"><path d="M4.4 .6V7.4L.4 4zM8.8 .6V7.4L4.8 4zM11.2 .6 15.2 4 11.2 7.4zM15.6 .6 19.6 4 15.6 7.4z" fill="#d9d6cc"/></g>`;
        out += `<g transform="translate(${P.x} ${P.y})">${panel}</g>`;
        // 底部一行：凹槽進度線（專輯色）、LED、MV + 歌名、時間、凹刻虛線
        out += rr(S.lineX, S.lineY + 0.7, S.lineW, 1.8, 1, 'fill="rgba(255,255,255,.95)"');
        out += rr(S.lineX, S.lineY, S.lineW, 1.8, 1, 'fill="#8f9193"') + rr(S.lineX, S.lineY, Math.max(1.6, S.lineW * MV.progress), 1.8, 1, `fill="${accent}"`);
        out += rr(S.lineX, S.lineY, S.lineW, 1.8, 1, `fill="#000" filter="${realInset(0, 0.6, 0.6, '#000000', 0.5)}"`);
        out += `<circle cx="31" cy="${S.rowY}" r="4.7" fill="${glow}" opacity=".6" filter="${realBlur(2.5)}"/><circle cx="31" cy="${S.rowY}" r="3.3" fill="${glow}" stroke="rgba(120,70,0,.55)" stroke-width=".6"/><circle cx="30.4" cy="${n3(S.rowY - 1)}" r="1.1" fill="#fff" opacity=".7"/>`;
        const text = (x, size, family, weight, fill, value, extra = '') =>
            `<text x="${x}" y="${n3(S.rowY + 4.9)}" font-family="${family}" font-weight="${weight}" font-size="${size}" fill="#fff" fill-opacity=".85" transform="translate(0 .7)"${extra}>${value}</text>` +
            `<text x="${x}" y="${n3(S.rowY + 4.9)}" font-family="${family}" font-weight="${weight}" font-size="${size}" fill="${fill}"${extra}>${value}</text>`;
        out += text(40.7, 12.6, SLAB, 400, '#26272a', 'MV') + text(64.5, 14, CJK, 700, '#111', SONG.title);
        out += text(218.8, 10.6, SLAB_LIGHT, 400, '#45474a', MV.time, ' text-anchor="end" letter-spacing="1.3"');
        out += `<path d="M${S.lineX} ${n3(S.dashY + 1.2)}h${S.dashW}" stroke="#fff" stroke-opacity=".7" stroke-dasharray="5.6 3.1"/><path d="M${S.lineX} ${n3(S.dashY + 0.5)}h${S.dashW}" stroke="#7d7f82" stroke-dasharray="5.6 3.1"/>`;
        const active = st.mvClosing ? 'tvstop' : st.mvPaused ? 'tvpause' : 'tvplay';
        ['tvplay', 'tvpause', 'tvstop'].forEach((name, i) => { out += tvButtonReal(name, i, active, glow, k); });
        return `<g data-swap="tv"><g transform="translate(${TV.x} ${TV.y}) scale(${n3(k)})">${out}</g></g>`;
    };

    /* ================================================================================================
     * Duo 打開・直 MV（用戶 2026-12-10）：機蓋入面嘅電視跟 HomeView 稿（_mockups_/home-view/src/realistic.js，
     * feature/T-092-homeview-mockup，已 merge 入 develop）：正方機身、冇天線同機腳、成闊顯像管、下面一塊深色控制板。
     * L.TV_STYLE === 'homeview' 先用（只有 LID_PANEL）；其他版面照舊手機電視（tvSetRealPhone）
     * ================================================================================================ */
    const HV_TV = L.TV_STYLE === 'homeview';
    /*
     * HomeView 第 6 稿（用戶 2026-12-10：「將右邊 control 同下面 control 合併」，參考紅色舊電視：成闊顯像管 + 下面一塊控制板）：
     * 機身正方形（366.2 × 366.2 預覽 px，× ≈ 2.95 = 1080）；冇右邊旋鈕板，顯像管闊到成個黑色面板；
     * 下面銀色部份：第一行進度線、第二行 LED + MV + 歌名 + 時間、第三行一塊深色凹板（同以前旋鈕板一樣嘅材質），
     * 板上面由左至右：音量旋鈕、快轉／倒轉旋鈕（旋鈕縮到 knobScale）、喇叭柵、▶ ❚❚ ■。
     */
    const HV_TV_LAYOUT = {
        size: 366.2,
        corner: 0, // 第 7 稿：四角貼實螢幕，冇圓角虛位
        front: { x: 9.8, y: 9.4, w: 347, h: 250.6 }, // 第 7 稿：黑色部份加高（236 → 250.6），銀色部份收窄
        screenGrow: [63.4, 3.6], // 顯像管（邊框、玻璃）闊高加幾多：闊到成個面板，高跟面板（手機面板高 247）
        strip: { lineX: 25.4, lineW: 316, lineY: 268, rowY: 285, timeX: 341 },
        plate: { x: 20, y: 300, w: 326, h: 54, r: 9 },
        knobs: [[46, 'tvVolume', 45, 'speaker'], [124, 'tvSeek', 18, 'seek']], // [x, 標籤, 把手角度, icon]
        knobScale: 0.8,
        iconDx: 27,
        grille: { x: 182, w: 30, slats: 6 },
        buttonX: [246, 285, 324],
    };
    const TV_GLASS_PHONE = [249, 218.3]; // 手機電視玻璃（預覽 px）
    const TV_PICTURE_PHONE_W = 239; // 手機電視畫面闊（預覽 px）
    const layoutTvHomeView = () => {
        const L = HV_TV_LAYOUT;
        TV_PX.h = L.size;
        TV_PX.corner = L.corner;
        Object.values(TV_SHAPES).forEach((shape) => { shape[0] += L.screenGrow[0]; shape[1] += L.screenGrow[1]; });
        const P = TV_SCREEN.picture;
        P.w += L.screenGrow[0];
        P.h = (P.w * 9) / 16;
        P.y = (TV_SHAPES.glass[1] - P.h) / 2;
        Object.assign(TV_STRIP_PX, L.strip, { buttonY: L.plate.y + L.plate.h / 2, buttonX: L.buttonX });
    };
    /*
     * Duo 打開・直（用戶 2026-12-10）：電視用盡機蓋闊度、貼實機蓋四角（L.TV_ASPECT = 高 ÷ 闊）。
     * HomeView 正方機身矮咗 dy：顯像管（連邊框、玻璃）同黑色面板一齊矮 dy，下面銀色部份（進度線、歌名、控制板）原封不動向上移；
     * MV 畫面保持 16:9，放唔落就按玻璃高度縮細、左右置中
     */
    const TV_PICTURE_PAD = 8; // 預覽 px：畫面同玻璃上下留位
    const fitHomeViewTv = () => {
        const layout = HV_TV_LAYOUT;
        const dy = layout.size - layout.size * L.TV_ASPECT;
        TV_PX.h = layout.size - dy;
        layout.front.h -= dy;
        layout.plate.y -= dy;
        ['lineY', 'rowY', 'buttonY'].forEach((key) => { TV_STRIP_PX[key] -= dy; });
        Object.values(TV_SHAPES).forEach((shape) => { shape[1] -= dy; });
        const P = TV_SCREEN.picture;
        const [gw, gh] = TV_SHAPES.glass;
        if (P.h > gh - TV_PICTURE_PAD * 2) {
            P.h = gh - TV_PICTURE_PAD * 2;
            P.w = (P.h * 16) / 9;
            P.x = (gw - P.w) / 2;
        }
        P.y = (gh - P.h) / 2;
    };
    /*
     * Duo 打開・直（用戶 2026-12-10）：電視用返手機款（右邊旋鈕板 + 下面一行），冇天線同機腳，用盡機蓋闊度、貼實四角（冇圓角）。
     * 機蓋比手機電視扁：顯像管、黑色面板、右邊旋鈕板一齊矮 dy（旋鈕同 icon 重新排），下面一行原封不動上移；MV 畫面 16:9 按玻璃高度縮
     */
    const PHONE_FILL = L.TV_STYLE === 'phone-fill';
    const TV_PANEL_FILL = { grilleRows: 4, knobs: [63, 128], icons: [90, 155] }; // 預覽 px（手機：8 行喇叭柵、旋鈕 93.2 / 173.2、icon 120.2 / 202.2）
    const fitPhoneTv = () => {
        const dy = TV_PX.h - TV_PX.w * L.TV_ASPECT;
        TV_PX.h -= dy;
        TV_PX.corner = 0;
        TV_FRONT_PX.h -= dy;
        TV_PANEL_PX.h -= dy;
        TV_PANEL_PX.grilleRows = TV_PANEL_FILL.grilleRows;
        TV_PANEL_PX.knobs.forEach((knob, i) => { knob[1] = TV_PANEL_FILL.knobs[i]; });
        TV_PANEL_PX.icons.forEach((icon, i) => { icon[1] = TV_PANEL_FILL.icons[i]; });
        ['lineY', 'rowY', 'dashY', 'buttonY'].forEach((key) => { TV_STRIP_PX[key] -= dy; });
        Object.values(TV_SHAPES).forEach((shape) => { shape[1] -= dy; });
        const P = TV_SCREEN.picture;
        const [gw, gh] = TV_SHAPES.glass;
        if (P.h > gh - TV_PICTURE_PAD * 2) {
            P.h = gh - TV_PICTURE_PAD * 2;
            P.w = (P.h * 16) / 9;
            P.x = (gw - P.w) / 2;
        }
        P.y = (gh - P.h) / 2;
    };
    if (PHONE_FILL) fitPhoneTv();
    if (HV_TV) layoutTvHomeView();
    if (HV_TV && L.TV_ASPECT) fitHomeViewTv();
    /** 玻璃入面：MV 畫面（16:9）+ 掃描線 + 弧形遮罩 + 暗角 + 反光；開機／熄機喺畫面中心縮放 */
    const tvGlassRealHv = (st, glassPath) => {
        const P = TV_SCREEN.picture;
        const [gw, gh] = TV_SHAPES.glass;
        const crt = st.mvClosing ? ' class="crt-off"' : st.mvFresh ? ' class="crt-on"' : '';
        const id = `${st.album}-r`;
        let out = `<clipPath id="clip-glass-${id}"><path d="${glassPath}"/></clipPath>`;
        out += `<clipPath id="clip-tv-${id}"><rect x="${-P.w / 2}" y="${-P.h / 2}" width="${P.w}" height="${P.h}"/></clipPath>`;
        out += `<g clip-path="url(#clip-glass-${id})"><rect width="${gw}" height="${gh}" fill="url(#rsTube)"/>`;
        out += `<g transform="translate(${n3(P.x + P.w / 2)} ${n3(P.y + P.h / 2)})"><g${crt}>`;
        out += `<g clip-path="url(#clip-tv-${id})"><g transform="scale(${n3(P.w / TV_PICTURE_PHONE_W)})">${COVERS.komorebi(130)}</g></g>`; // HomeView：畫面闊咗，示意 MV 跟住放大填滿
        if (!SIDE_TV) out += `<rect x="${n3(-P.w / 2 + 8.7)}" y="${n3(-P.h / 2 + 8.7)}" width="24" height="13" rx="3" fill="none" stroke="#fff" stroke-opacity=".9" stroke-width=".9"/>`; // 打開・直：MV 字搬咗去畫面下面（tvScreenInfo）
        if (!SIDE_TV) out += `<text x="${n3(-P.w / 2 + 20.7)}" y="${n3(-P.h / 2 + 18.2)}" text-anchor="middle" font-family="${SLAB}" font-size="8" fill="#fff">MV</text>`; // 打開・直：MV 字搬咗去畫面下面（tvScreenInfo）
        if (!SIDE_TV) out += `<text x="${n3(-P.w / 2 + 8.7)}" y="${n3(P.h / 2 - 10.9)}" font-family="${CJK}" font-weight="700" font-size="13" fill="#fff">${SONG.title}</text>`; // 打開・直：MV 字搬咗去畫面下面（tvScreenInfo）
        out += `<rect x="${-P.w / 2}" y="${-P.h / 2}" width="${P.w}" height="${P.h}" fill="url(#rsScan)"/>`;
        out += `<rect class="crt-white" x="${-P.w / 2}" y="${-P.h / 2}" width="${P.w}" height="${P.h}" fill="#fff" opacity="0"/></g></g>`;
        // 四邊弧形遮罩（畫面邊微彎）、暗角、玻璃邊陰影、左上柔光、頂部跟弧度嘅反光線
        // 畫面四邊嘅弧形遮罩（畫面邊微彎），跟畫面大細計
        const [x0, x1, y0, y1] = [P.x - 1.7, P.x + P.w + 1.3, P.y - 3.3, P.y + P.h + 3.5];
        const [cx, cy] = [(x0 + x1) / 2, (y0 + y1) / 2];
        out += `<path d="M${n3(x0)} ${n3(y0)}H${n3(x1)}V${n3(y0 + 7.4)}Q${n3(cx)} ${n3(y0)} ${n3(x0)} ${n3(y0 + 7.4)}z" fill="#0c0c0d"/>`;
        out += `<path d="M${n3(x0)} ${n3(y1)}H${n3(x1)}V${n3(y1 - 7.6)}Q${n3(cx)} ${n3(y1 - 0.2)} ${n3(x0)} ${n3(y1 - 7.6)}z" fill="#0a0a0b"/>`;
        out += `<path d="M${n3(x0)} ${n3(y0)}H${n3(x0 + 4.2)}Q${n3(x0 + 0.4)} ${n3(cy)} ${n3(x0 + 4.2)} ${n3(y1 - 0.2)}H${n3(x0)}z" fill="#0b0b0c"/>`;
        out += `<path d="M${n3(x1)} ${n3(y0)}H${n3(x1 - 4.2)}Q${n3(x1 - 0.4)} ${n3(cy)} ${n3(x1 - 4.2)} ${n3(y1 - 0.2)}H${n3(x1)}z" fill="#0b0b0c"/>`;
        out += `<rect width="${gw}" height="${gh}" fill="url(#tv-vig)"/>`;
        out += `<path d="${glassPath}" fill="none" stroke="#000" stroke-width="20" opacity=".95" filter="${realBlur(6)}"/>`;
        // HomeView：反光線同柔光跟玻璃闊高拉長（手機玻璃 249 × 218.3）
        const [gsx, gsy] = [gw / TV_GLASS_PHONE[0], gh / TV_GLASS_PHONE[1]];
        out += `<g transform="scale(${n3(gsx)} 1)">`;
        out += '<ellipse cx="84" cy="36" rx="118" ry="54" fill="url(#tv-spec)"/>';
        out += `<path d="M30 18C92 10 157 10 219 18" fill="none" stroke="#fff" stroke-opacity=".14" stroke-width="10" stroke-linecap="round" filter="${realBlur(2.6)}"/>`;
        out += `<path d="M32 16.8C93 9 156 9 217 16.8" fill="none" stroke="#fff" stroke-opacity=".62" stroke-width="1.5" stroke-linecap="round" filter="${realBlur(0.6)}"/></g>`;
        out += `<g transform="translate(0 ${n3(gh - TV_GLASS_PHONE[1])}) scale(${n3(gsx)} 1)">`;
        out += `<path d="M42 203.6C97 210.4 152 210.4 207 203.6" fill="none" stroke="#fff" stroke-opacity=".09" stroke-width="5" stroke-linecap="round" filter="${realBlur(2.6)}"/></g>`;
        out += `<g transform="scale(1 ${n3(gsy)})">`;
        out += `<path d="M10.5 44C6.6 92 6.6 128 10.5 176" fill="none" stroke="#fff" stroke-opacity=".1" stroke-width="4" filter="${realBlur(2.6)}"/></g>`;
        if (SIDE_TV) out += tvScreenInfo(st);
        return `${out}</g>`;
    };

    /** HomeView：下面嘅深色凹板：兩粒旋鈕（連 icon）、喇叭柵；▶ ❚❚ ■ 由 tvSetReal 照舊畫喺板上面 */
    const TV_ICONS = {
        speaker: '<path d="M1 4.2H3.2L6.4 1.6V10.4L3.2 7.8H1z" fill="#d9d6cc"/><path d="M8.4 4.1Q9.6 6 8.4 7.9M10.2 2.6Q12.6 6 10.2 9.4" fill="none" stroke="#d9d6cc" stroke-width="1.1" stroke-linecap="round"/>',
        seek: '<path d="M4.4 .6V7.4L.4 4zM8.8 .6V7.4L4.8 4zM11.2 .6 15.2 4 11.2 7.4zM15.6 .6 19.6 4 15.6 7.4z" fill="#d9d6cc"/>',
    };
    const tvControlPlate = (k) => {
        const L = HV_TV_LAYOUT;
        const { x, y, w, h, r } = L.plate;
        const cy = y + h / 2;
        let out = rr(x - 1.5, y + 3, w, h, r, `fill="rgba(0,0,0,.6)" filter="${realBlur(2)}"`);
        out += rr(x - 1.7, y - 1.7, w + 3.4, h + 3.4, r + 1.7, 'fill="#000"') + rr(x - 0.8, y - 0.8, w + 1.6, h + 1.6, r + 0.8, 'fill="rgba(255,255,255,.3)"');
        out += rr(x, y, w, h, r, 'fill="url(#rsTvPanel)"');
        out += rr(x, y, w, h, r, `fill="#000" filter="${realInset(0, 1.2, 0, '#ffffff', 0.16)}"`) + rr(x, y, w, h, r, `fill="#000" filter="${realInset(0, -2.4, 3, '#000000', 0.75)}"`);
        L.knobs.forEach(([kx, label, angle, icon]) => {
            out += `<g transform="translate(${kx} ${cy}) scale(${L.knobScale})">${tvKnobReal(0, 0, angle, T[label], k * L.knobScale)}</g>`;
            out += `<g transform="translate(${kx + L.iconDx} ${n3(cy - 4)})">${TV_ICONS[icon]}</g>`;
        });
        const G = L.grille;
        for (let i = 0; i < G.slats; i += 1) {
            const gx = G.x + (i * G.w) / (G.slats - 1);
            out += `<rect x="${n3(gx)}" y="${n3(y + 10)}" width="2.3" height="${n3(h - 20)}" fill="#000"/><rect x="${n3(gx + 2.3)}" y="${n3(y + 10)}" width=".45" height="${n3(h - 20)}" fill="#fff" opacity=".16"/>`;
        }
        return out;
    };
    const tvSetRealHv = (st) => {
        const { accent, glow } = ALBUMS[st.album];
        const k = tvK();
        const { w, h, corner } = TV_PX;
        const S = TV_STRIP_PX;
        const shell = (inset = 0, attrs = '') => rr(inset, inset, w - inset * 2, h - inset * 2, Math.max(0, corner - inset * 0.8), attrs);
        let out = ''; // HomeView：冇落地陰影、天線、機腳（機身填滿畫面）
        // 機身：橫向拉絲暖銀、圓邊、底部厚度、陰影落左下
        out += shell(0, `fill="rgba(50,40,25,.26)" filter="${realBlur(6.5)}" transform="translate(-8 18)"`);
        out += shell(0, `fill="rgba(0,0,0,.26)" filter="${realBlur(2)}" transform="translate(-2 5)"`);
        out += shell(0, 'fill="#645f56" transform="translate(0 3.6)"') + shell(0, 'fill="#8d897f" transform="translate(0 2.2)"');
        out += shell(0, 'fill="url(#rsShell)"') + shell(0, 'fill="url(#rsShellBrush)"');
        out += shell(0, `fill="#000" filter="${realInset(0, 2.4, 1.6, '#ffffff', 1)}"`) + shell(0, `fill="#000" filter="${realInset(2.2, 0, 2, '#ffffff', 0.7)}"`);
        out += shell(0, `fill="#000" filter="${realInset(-2.6, 0, 3, '#000000', 0.2)}"`) + shell(0, `fill="#000" filter="${realInset(0, -3.2, 3, '#000000', 0.32)}"`);
        out += shell(0, 'fill="none" stroke="rgba(0,0,0,.45)" stroke-width=".6"');
        out += rr(3.2, 3.2, w - 6.4, h - 6.4, Math.max(0, corner - 2.5), 'fill="none" stroke="rgba(255,255,255,.85)" stroke-width=".7"') + rr(3.55, 3.55, w - 7.1, h - 7.1, Math.max(0, corner - 2.8), 'fill="none" stroke="rgba(0,0,0,.2)" stroke-width=".6"');
        // 黑色面板：深凹
        const F = HV_TV_LAYOUT.front;
        const frontH = F.h;
        const front = (attrs) => rr(F.x, F.y, F.w, frontH, 10, attrs);
        out += rr(F.x, F.y + 1.6, F.w, frontH, 10, 'fill="rgba(255,255,255,.95)"') + rr(F.x + 1.4, F.y, F.w, frontH, 10, 'fill="rgba(255,255,255,.6)"');
        out += rr(F.x, F.y - 1.4, F.w, frontH, 10, `fill="rgba(0,0,0,.4)" filter="${realBlur(0.5)}"`);
        out += front('fill="url(#rsTvFront)" stroke="#000" stroke-width=".7"');
        out += front(`fill="#000" filter="${realInset(0, 3.4, 5, '#000000', 1)}"`) + front(`fill="#000" filter="${realInset(2.4, 0, 4, '#000000', 0.8)}"`);
        out += front(`fill="#000" filter="${realInset(-1.6, 0, 3, '#000000', 0.6)}"`) + front(`fill="#000" filter="${realInset(0, -1.2, 0, '#ffffff', 0.09)}"`);
        // 顯像管：米色邊框（上下向外拱）→ 內斜面 → 玻璃（R6）
        const glassPath = barrel(TV_SHAPES.glass);
        const bezel = barrel(TV_SHAPES.bezel);
        out += `<g transform="translate(${TV_SCREEN.x} ${TV_SCREEN.y})">`;
        out += `<path d="${bezel}" transform="translate(-2.2 4)" fill="#000" opacity=".9" filter="${realBlur(2.6)}"/>`;
        out += `<path d="${bezel}" fill="url(#tv-bz)" stroke="#141414" stroke-width=".6"/>`;
        out += `<path d="${barrel(TV_SHAPES.bezelEdge)}" transform="translate(1 1)" fill="none" stroke="url(#tv-bz-edge)" stroke-width="1.5"/>`;
        out += `<path d="${barrel(TV_SHAPES.lip)}" transform="translate(6.3 5)" fill="url(#tv-lip)" stroke="#000" stroke-opacity=".3" stroke-width=".5"/>`;
        out += `<path d="${glassPath}" transform="translate(12 9.7)" fill="#050506" stroke="#040404" stroke-width="2.4"/></g>`;
        out += `<g transform="translate(${TV_SCREEN.glass.join(' ')})">${tvGlassRealHv(st, glassPath)}</g>`;
        // HomeView：冇右邊旋鈕板；旋鈕、喇叭柵、▶ ❚❚ ■ 喺下面一塊深色凹板（tvControlPlate）
        // 底部一行：凹槽進度線（專輯色）、LED、MV + 歌名、時間、凹刻虛線
        out += rr(S.lineX, S.lineY + 0.7, S.lineW, 1.8, 1, 'fill="rgba(255,255,255,.95)"');
        out += rr(S.lineX, S.lineY, S.lineW, 1.8, 1, 'fill="#8f9193"') + rr(S.lineX, S.lineY, Math.max(1.6, S.lineW * MV.progress), 1.8, 1, `fill="${accent}"`);
        out += rr(S.lineX, S.lineY, S.lineW, 1.8, 1, `fill="#000" filter="${realInset(0, 0.6, 0.6, '#000000', 0.5)}"`);
        out += `<circle cx="31" cy="${S.rowY}" r="4.7" fill="${glow}" opacity=".6" filter="${realBlur(2.5)}"/><circle cx="31" cy="${S.rowY}" r="3.3" fill="${glow}" stroke="rgba(120,70,0,.55)" stroke-width=".6"/><circle cx="30.4" cy="${n3(S.rowY - 1)}" r="1.1" fill="#fff" opacity=".7"/>`;
        const text = (x, size, family, weight, fill, value, extra = '') =>
            `<text x="${x}" y="${n3(S.rowY + 4.9)}" font-family="${family}" font-weight="${weight}" font-size="${size}" fill="#fff" fill-opacity=".85" transform="translate(0 .7)"${extra}>${value}</text>` +
            `<text x="${x}" y="${n3(S.rowY + 4.9)}" font-family="${family}" font-weight="${weight}" font-size="${size}" fill="${fill}"${extra}>${value}</text>`;
        out += text(40.7, 12.6, SLAB, 400, '#26272a', 'MV') + text(64.5, 14, CJK, 700, '#111', SONG.title);
        out += text(S.timeX, 10.6, SLAB_LIGHT, 400, '#45474a', MV.time, ' text-anchor="end" letter-spacing="1.3"');
        out += tvControlPlate(k);
        const active = st.mvClosing ? 'tvstop' : st.mvPaused ? 'tvpause' : 'tvplay';
        ['tvplay', 'tvpause', 'tvstop'].forEach((name, i) => { out += tvButtonReal(name, i, active, glow, k); });
        return `<g data-swap="tv"><g transform="translate(${TV.x} ${TV.y}) scale(${n3(k)})">${out}</g></g>`;
    };
    /* ================================================================================================
     * Duo 打開・直（用戶 2026-12-10 第 3 次）：參考真舊電視（成部機貼實機蓋，四角圓角跟實機框）：
     * 屏幕用盡高度、米色框收窄；所有控件搬去右邊一條直身深色板：LED + MV + 時間、歌名、進度線，兩粒旋鈕（音量、快轉）並排，
     * ▶ ❚❚ ■ 一行，最底喇叭柵。L.TV_STYLE === 'side' 先用（只有打開・直機蓋）
     * ================================================================================================ */
    const SIDE_TV = L.TV_STYLE === 'side';
    const SIDE_TV_LAYOUT = {
        corner: 15.6, // 預覽 px：= 實機畫面圓角 26 px ÷（612 / 1080 × 1080 / 366.2）
        front: { inset: 8, r: 10 },
        screen: { x: 13, y: 13, right: 262 }, // 米色框外邊（左上）同右邊界
        bezel: 6.5, // 米色框闊（手機 12）
        panel: { x: 268, y: 13, right: 353, r: 8 },
        info: { pad: 9 },
        // MV 資訊：一層疊喺畫面底（畫面大細不變），字比之前細 25%（用戶 2026-12-10）；位置由畫面底向上量（預覽 px）
        screenInfo: { inset: 8, rowUp: 30, titleUp: 15, lineUp: 7, mv: 7.5, title: 11.25, time: 6.75, led: 2, shade: 46, shadeOpacity: 0.6 },
        // 直板三部分用唔同底色分開（參考真電視）：上面深色板 = 兩粒旋鈕；中間銀色板 = ▶ ❚❚ ■；下面 = 喇叭柵
        knobPlate: { y: 6, h: 60, r: 5 },
        knobs: { y: 30, x: [21.5, 63.5], scale: 0.66, iconDy: 22 },
        buttonPlate: { y: 82, h: 40, r: 5 },
        buttons: { y: 102, x: [15.5, 42.5, 69.5], r: 14.5 },
        buttonScale: 0.8,
        grille: { top: 138, bottomPad: 10, pitch: 5.5 },
    };
    const setupSideTv = () => {
        const S = SIDE_TV_LAYOUT;
        TV_PX.h = TV_PX.w * L.TV_ASPECT;
        TV_PX.corner = S.corner;
        const frontH = TV_PX.h - S.front.inset * 2;
        const sw = S.screen.right - S.screen.x;
        const sh = frontH - (S.screen.y - S.front.inset) * 2;
        const b = S.bezel;
        TV_SHAPES.bezel = [sw, sh, 1.4, 3, 22, 21];
        TV_SHAPES.bezelEdge = [sw - 2, sh - 2, 1.4, 3, 21.5, 20.5];
        TV_SHAPES.lip = [sw - b, sh - b, 2, 4.5, 23, 21];
        TV_SHAPES.glass = [sw - b * 2, sh - b * 2, 2.4, 5.5, 24, 22];
        Object.assign(TV_SCREEN, { x: S.screen.x, y: S.screen.y, glass: [S.screen.x + b, S.screen.y + b] });
        const P = TV_SCREEN.picture;
        const [gw, gh] = TV_SHAPES.glass;
        P.w = gw - TV_PICTURE_PAD * 2;
        P.h = (P.w * 9) / 16;
        P.x = TV_PICTURE_PAD;
        P.y = (gh - P.h) / 2; // 畫面置中（MV 資訊疊喺畫面上面）
        const pn = S.panel;
        Object.assign(TV_STRIP_PX, { buttonX: S.buttons.x.map((x) => pn.x + x), buttonY: pn.y + S.buttons.y, buttonR: S.buttons.r });
    };
    if (SIDE_TV) setupSideTv();
    /** 打開・直（用戶 2026-12-10）：MV 資訊一層疊喺 MV 畫面底（下面墊一條由透明變暗嘅漸變睇得清）：LED + MV + 時間、歌名、進度線；同畫面一齊開機／熄機 */
    const tvScreenInfo = (st) => {
        const S = SIDE_TV_LAYOUT.screenInfo;
        const P = TV_SCREEN.picture;
        const { accent, glow } = ALBUMS[st.album];
        const crt = st.mvClosing ? ' class="crt-off"' : st.mvFresh ? ' class="crt-on"' : '';
        const bottom = P.y + P.h;
        const x = P.x + S.inset;
        const room = P.w - S.inset * 2;
        const title = SONG.title;
        const shown = textWidth(title, S.title) > room ? `${breakAt(title, S.title, room - S.title)[0]}…` : title;
        let out = `<linearGradient id="tvInfoShade-${st.album}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="${S.shadeOpacity}"/></linearGradient>`;
        out += `<rect x="${n3(P.x)}" y="${n3(bottom - S.shade)}" width="${n3(P.w)}" height="${S.shade}" fill="url(#tvInfoShade-${st.album})"/>`;
        out += `<circle cx="${n3(x + S.led)}" cy="${n3(bottom - S.rowUp)}" r="${S.led + 1.2}" fill="${glow}" opacity=".6" filter="${realBlur(1.5)}"/><circle cx="${n3(x + S.led)}" cy="${n3(bottom - S.rowUp)}" r="${S.led}" fill="${glow}"/>`;
        out += `<text x="${n3(x + S.led * 2 + 4)}" y="${n3(bottom - S.rowUp + S.mv * 0.36)}" font-family="${SLAB}" font-size="${S.mv}" fill="#fff" fill-opacity=".9">MV</text>`;
        out += `<text x="${n3(x + room)}" y="${n3(bottom - S.rowUp + S.time * 0.36)}" text-anchor="end" font-family="${SLAB_LIGHT}" font-size="${S.time}" fill="#fff" fill-opacity=".8" letter-spacing=".8">${MV.time}</text>`;
        out += `<text x="${n3(x)}" y="${n3(bottom - S.titleUp)}" font-family="${CJK}" font-weight="700" font-size="${S.title}" fill="#fff">${esc(shown)}</text>`;
        out += rr(x, bottom - S.lineUp, room, 1.2, 0.6, 'fill="#ffffff" fill-opacity=".3"') + rr(x, bottom - S.lineUp, Math.max(1.2, room * MV.progress), 1.2, 0.6, `fill="${accent}"`);
        const cx = P.x + P.w / 2;
        const cy = P.y + P.h / 2;
        return `<g transform="translate(${n3(cx)} ${n3(cy)})"><g${crt}><g transform="translate(${n3(-cx)} ${n3(-cy)})">${out}</g></g></g>`;
    };
    const tvSidePanel = (st, k, accent, glow) => {
        const S = SIDE_TV_LAYOUT;
        const pn = S.panel;
        const pw = pn.right - pn.x;
        const ph = TV_PX.h - pn.y * 2;
        const I = S.info;
        let out = rr(-1.5, 3, pw, ph, pn.r, `fill="rgba(0,0,0,.85)" filter="${realBlur(2)}"`);
        out += rr(-1.7, -1.7, pw + 3.4, ph + 3.4, pn.r + 1.7, 'fill="#000"') + rr(-0.8, -0.8, pw + 1.6, ph + 1.6, pn.r + 0.8, 'fill="rgba(255,255,255,.3)"');
        out += rr(0, 0, pw, ph, pn.r, 'fill="url(#rsTvPanel)"');
        out += rr(0, 0, pw, ph, pn.r, `fill="#000" filter="${realInset(0, 1.2, 0, '#ffffff', 0.16)}"`) + rr(0, 0, pw, ph, pn.r, `fill="#000" filter="${realInset(0, -2.4, 3, '#000000', 0.75)}"`);
        const room = pw - I.pad * 2; // MV 資訊搬咗入屏幕（tvScreenInfo），直板淨係控件
        // 三部分唔同底色：旋鈕 = 更深嘅凹板；▶ ❚❚ ■ = 銀色拉絲板（同機身）
        const plate = (P2, fill) => rr(I.pad - 4, P2.y, room + 8, P2.h, P2.r, fill) + rr(I.pad - 4, P2.y, room + 8, P2.h, P2.r, `fill="#000" filter="${realInset(0, 1.6, 2, '#000000', 0.7)}"`) + rr(I.pad - 4, P2.y, room + 8, P2.h, P2.r, 'fill="none" stroke="rgba(255,255,255,.18)" stroke-width=".6"');
        out += plate(S.knobPlate, 'fill="#121315"');
        out += plate(S.buttonPlate, 'fill="url(#rsShell)"') + rr(I.pad - 4, S.buttonPlate.y, room + 8, S.buttonPlate.h, S.buttonPlate.r, 'fill="url(#rsShellBrush)"');
        // 兩粒旋鈕（並排）+ icon
        const K = S.knobs;
        ['tvVolume', 'tvSeek'].forEach((label, i) => {
            const kx = K.x[i];
            out += `<g transform="translate(${kx} ${K.y}) scale(${K.scale})">${tvKnobReal(0, 0, i ? 18 : 45, T[label], k * K.scale)}</g>`;
            out += `<g transform="translate(${n3(kx - (i ? 10 : 6))} ${K.y + K.iconDy})">${TV_ICONS[i ? 'seek' : 'speaker']}</g>`;
        });
        // 喇叭柵
        const G = S.grille;
        for (let gy = G.top; gy < ph - G.bottomPad; gy += G.pitch) {
            out += `<rect x="${I.pad}" y="${n3(gy)}" width="${n3(room)}" height="2.3" fill="#000"/><rect x="${I.pad}" y="${n3(gy + 2.3)}" width="${n3(room)}" height=".45" fill="#fff" opacity=".16"/>`;
        }
        return `<g transform="translate(${pn.x} ${pn.y})">${out}</g>`;
    };
    const tvSetRealSide = (st) => {
        const S = SIDE_TV_LAYOUT;
        const { accent, glow } = ALBUMS[st.album];
        const k = tvK();
        const { w, h, corner } = TV_PX;
        const shell = (inset = 0, attrs = '') => rr(inset, inset, w - inset * 2, h - inset * 2, Math.max(0, corner - inset * 0.8), attrs);
        let out = shell(0, 'fill="url(#rsShell)"') + shell(0, 'fill="url(#rsShellBrush)"');
        out += shell(0, `fill="#000" filter="${realInset(0, 2.4, 1.6, '#ffffff', 1)}"`) + shell(0, `fill="#000" filter="${realInset(2.2, 0, 2, '#ffffff', 0.7)}"`);
        out += shell(0, `fill="#000" filter="${realInset(-2.6, 0, 3, '#000000', 0.2)}"`) + shell(0, `fill="#000" filter="${realInset(0, -3.2, 3, '#000000', 0.32)}"`);
        out += shell(0, 'fill="none" stroke="rgba(0,0,0,.45)" stroke-width=".6"');
        out += rr(3.2, 3.2, w - 6.4, h - 6.4, Math.max(0, corner - 2.5), 'fill="none" stroke="rgba(255,255,255,.85)" stroke-width=".7"');
        // 黑色面板（成部機，四角跟機身）
        const fi = S.front.inset;
        const front = (attrs) => rr(fi, fi, w - fi * 2, h - fi * 2, Math.max(S.front.r, corner - fi), attrs);
        out += front('fill="url(#rsTvFront)" stroke="#000" stroke-width=".7"');
        out += front(`fill="#000" filter="${realInset(0, 3.4, 5, '#000000', 1)}"`) + front(`fill="#000" filter="${realInset(2.4, 0, 4, '#000000', 0.8)}"`);
        out += front(`fill="#000" filter="${realInset(0, -1.2, 0, '#ffffff', 0.09)}"`);
        // 顯像管：幼米色框 → 內斜面 → 玻璃
        const glassPath = barrel(TV_SHAPES.glass);
        const bezel = barrel(TV_SHAPES.bezel);
        const b = S.bezel;
        out += `<g transform="translate(${TV_SCREEN.x} ${TV_SCREEN.y})">`;
        out += `<path d="${bezel}" transform="translate(-2.2 4)" fill="#000" opacity=".9" filter="${realBlur(2.6)}"/>`;
        out += `<path d="${bezel}" fill="url(#tv-bz)" stroke="#141414" stroke-width=".6"/>`;
        out += `<path d="${barrel(TV_SHAPES.bezelEdge)}" transform="translate(1 1)" fill="none" stroke="url(#tv-bz-edge)" stroke-width="1.2"/>`;
        out += `<path d="${barrel(TV_SHAPES.lip)}" transform="translate(${b / 2} ${b / 2})" fill="url(#tv-lip)" stroke="#000" stroke-opacity=".3" stroke-width=".5"/>`;
        out += `<path d="${glassPath}" transform="translate(${b} ${b})" fill="#050506" stroke="#040404" stroke-width="2"/></g>`;
        out += `<g transform="translate(${TV_SCREEN.glass.join(' ')})">${tvGlassRealHv(st, glassPath)}</g>`;
        out += tvSidePanel(st, k, accent, glow);
        const active = st.mvClosing ? 'tvstop' : st.mvPaused ? 'tvpause' : 'tvplay';
        const sc = S.buttonScale;
        ['tvplay', 'tvpause', 'tvstop'].forEach((name, i) => {
            const [x, y] = [TV_STRIP_PX.buttonX[i], TV_STRIP_PX.buttonY];
            out += `<g transform="translate(${x} ${y}) scale(${sc}) translate(${-x} ${-y})">${tvButtonReal(name, i, active, glow, k)}</g>`;
        });
        return `<g data-swap="tv"><g transform="translate(${TV.x} ${TV.y}) scale(${n3(k)})">${out}</g></g>`;
    };
    const tvSetReal = (st) => (SIDE_TV ? tvSetRealSide(st) : HV_TV ? tvSetRealHv(st) : tvSetRealPhone(st));

    /** 開頁：defs、紋理、底色 */
    const initReal = () => {
        if (document.getElementById('rt-alu')) return; // Duo：幾個版面共用 defs，紋理只畫一次
        document.getElementById('defs').insertAdjacentHTML('beforeend', REAL_DEFS);
        buildRealTextures();
        const images = Object.entries(REAL_TEX).map(([name, href]) => `<image id="rt-${name}" href="${href}" x="-1" y="-1" width="2" height="2" preserveAspectRatio="none"/>`);
        document.getElementById('defs').insertAdjacentHTML('beforeend', images.join(''));
        applySkinDefs();
    };
