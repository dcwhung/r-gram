    /* ---------- 擬真唱臂（preview，未確認）：a = SVG 重畫、b = 3D 渲染圖、c = 剪 AI 圖、off = 原本 ---------- */
    // 轉軸、臂長、唱頭位置同角度、泊位同播放角度全部同原本一樣，只係外形同材質跟 AI 圖
    const ARM_VARIANT = new URLSearchParams(location.search).get('arm') || 'a';
    const ARM_REAL = {
        tube: 22, // 臂管粗幼
        straight: 0.74, // 直身部分佔臂長
        bulge: 28, // 直身尾段偏出幾多（J 形彎之前）
        ctrl1: 0.84, ctrl1Y: 34, // J 形彎第一個控制點
        headTangent: 40, // J 形彎尾控制點離唱頭幾遠（沿唱頭方向）
        cw: { from: -152, to: -66, r: 40, cap: 12, grooves: [0.2, 0.32] }, // 圓柱配重
        stub: { to: -12, r: 14 }, // 配重同樞紐之間嘅短軸
        yoke: { half: 38, r: 14, ball: 21 }, // 樞紐橫軸同中間球座
        head: { collar: 18, w: 64, h: 46 }, // 唱頭
        screw: { at: 0.72, r: 8 },
    };
    const ARM_SPRITE = { x: -200, y: -120, w: 900, h: 240 }; // b / c 圖喺 arm-local 嘅範圍
    const ARM_SPRITES = { b: '__ARM_3D__', c: '__ARM_AI__' };
    const BASE_SPRITES = { b: '__BASE_3D__' };

    const armRealPose = () => {
        const { len, bend } = ARM;
        const headX = len - 58;
        const headY = bend * ARM_CURVE.drop;
        const headDeg = armHeadDeg(headX - ARM_CURVE.ctrlBack, 0, headX, headY);
        return { headX, headY, headDeg };
    };
    const armRealPath = ({ headX, headY, headDeg }) => {
        const { len } = ARM;
        const k = ARM_REAL.headTangent;
        const [c2x, c2y] = [headX - k * Math.cos(rad(headDeg)), headY - k * Math.sin(rad(headDeg))];
        return `M0 0L${n(len * ARM_REAL.straight)} ${ARM_REAL.bulge}C${n(len * ARM_REAL.ctrl1)} ${ARM_REAL.ctrl1Y} ${n(c2x)} ${n(c2y)} ${n(headX)} ${n(headY)}`;
    };
    // 光源喺左上：唱臂喺泊位同播放位，arm-local 嘅 +y 都係向光嗰邊
    const armRealTube = (path) => {
        const t = ARM_REAL.tube;
        const stroke = (color, w, dy = 0, extra = '') => `<path d="${path}" fill="none" stroke="${color}" stroke-width="${n(w)}" stroke-linecap="round"${dy ? ` transform="translate(0 ${n(dy)})"` : ''}${extra}/>`;
        return stroke('#4f5052', t) + stroke('#9fa1a4', t * 0.86) + stroke('#d9dadc', t * 0.58, t * 0.1) +
            stroke('#ffffff', t * 0.16, t * 0.22, ' stroke-opacity=".95"') + stroke('#000', t * 0.18, -t * 0.28, ' stroke-opacity=".22"');
    };
    const armRealCounterweight = () => {
        const { cw, stub } = ARM_REAL;
        const len = cw.to - cw.from;
        let out = `<rect x="${cw.to}" y="${-stub.r}" width="${stub.to - cw.to}" height="${stub.r * 2}" fill="url(#gArmCylY)" stroke="#5a5a5a" stroke-width="1"/>`;
        out += `<rect x="${cw.from}" y="${-cw.r}" width="${len}" height="${cw.r * 2}" rx="4" fill="url(#gArmCylY)" stroke="#4e4e4e" stroke-width="1.4"/>`;
        cw.grooves.forEach((k) => {
            const gx = cw.to - len * k;
            out += `<path d="M${n(gx)} ${-cw.r + 2}V${cw.r - 2}" stroke="#555" stroke-opacity=".6" stroke-width="2"/><path d="M${n(gx + 2)} ${-cw.r + 2}V${cw.r - 2}" stroke="#fff" stroke-opacity=".75" stroke-width="1.2"/>`;
        });
        out += `<ellipse cx="${cw.from}" cy="0" rx="${cw.cap}" ry="${cw.r - 1}" fill="#cfd0d2" stroke="#6a6a6a" stroke-width="1.2"/>`;
        out += `<ellipse cx="${cw.from}" cy="0" rx="${cw.cap}" ry="${cw.r - 1}" fill="url(#gDome)"/>`;
        return out;
    };
    const armRealYoke = () => {
        const { half, r, ball } = ARM_REAL.yoke;
        return `<rect x="${-r}" y="${-half}" width="${r * 2}" height="${half * 2}" rx="${r}" fill="url(#gArmCylX)" stroke="#545454" stroke-width="1.2"/>` +
            metal(0, 0, ball, { rot: 30, bevel: 0.16, withShadow: false }) +
            `<circle r="${n(ball * 0.28)}" fill="#2c2c2c"/><circle cx="-1" cy="1" r="${n(ball * 0.12)}" fill="#fff" opacity=".35"/>`;
    };
    const armRealHead = (st) => {
        const { collar, w, h } = ARM_REAL.head;
        const t = ARM_REAL.tube;
        const { glow } = ALBUMS[st.album];
        let out = `<rect x="${-collar}" y="${n(-t * 0.62)}" width="${collar + 4}" height="${n(t * 1.24)}" rx="3" fill="url(#gArmCylY)" stroke="#555" stroke-width="1"/>`;
        out += `<rect x="0" y="${-h / 2}" width="${w}" height="${h}" rx="6" fill="url(#gHeadshell)" stroke="#0b0b0c" stroke-width="1.5"/>`;
        out += `<rect x="3" y="${-h / 2 + 2}" width="${w - 6}" height="4" rx="2" fill="#fff" opacity=".14"/>`;
        out += `<rect x="${w - 3}" y="-3" width="7" height="6" rx="1.5" fill="#b08d3c"/>`; // 唱針（金色）
        out += `<g data-swap="led">${isPlaying(st) ? `<circle cx="${w - 14}" cy="${n(h / 2 - 9)}" r="9" fill="${glow}" opacity=".5" filter="url(#fGlow)"/>` : ''}<circle cx="${w - 14}" cy="${n(h / 2 - 9)}" r="4" fill="${isPlaying(st) ? glow : '#5a5a5a'}"/></g>`;
        return out;
    };
    const armRealBase = (x, y, base) => {
        if (BASE_SPRITES[ARM_VARIANT]) {
            const s = base * 1.3;
            return `<image href="${BASE_SPRITES[ARM_VARIANT]}" x="${n(x - s)}" y="${n(y - s)}" width="${n(s * 2)}" height="${n(s * 2)}"/>`;
        }
        let out = metal(x, y, base, { rot: -28, bevel: 0.09 });
        out += `<circle cx="${x}" cy="${y}" r="${n(base * 0.84)}" fill="none" stroke="#000" stroke-opacity=".18" stroke-width="2"/>`;
        out += `<circle cx="${x}" cy="${y}" r="${n(base * 0.84 + 2)}" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="1.5"/>`;
        for (let i = 0; i < 4; i += 1) {
            const [sx, sy] = polar(x, y, base * ARM_REAL.screw.at, 45 + i * 90);
            out += `<circle cx="${n(sx)}" cy="${n(sy)}" r="${ARM_REAL.screw.r + 1.5}" fill="#000" opacity=".25" filter="url(#fContact)"/>`;
            out += metal(sx, sy, ARM_REAL.screw.r, { rot: 70, bevel: 0.25, withShadow: false });
            out += `<path d="M${n(sx - 3)} ${n(sy - 2)}h6l-3 5z" fill="#3a3a3a"/>`; // 內六角
        }
        return out;
    };
    const tonearmReal = (st) => {
        const { x, y, base, park, play } = ARM;
        const deg = armOnDisc(st) ? play : park;
        const lifted = armLifted(st);
        const pose = armRealPose();
        const path = armRealPath(pose);
        const sprite = ARM_SPRITES[ARM_VARIANT];
        let out = ARM_VARIANT === 'c' ? '' : armRealBase(x, y, base);
        out += `<g data-anim="arm"${st.armFresh ? ' class="arm-in"' : ''} style="transform: translate(${x}px, ${y}px) rotate(${deg}deg); --arm-at: translate(${x}px, ${y}px); --arm-park: ${park}deg; --arm-play: ${play}deg"><g data-anim="armlift" style="transform: scale(${lifted ? ARM_LIFT.scale : 1})">`;
        const { cw, head } = ARM_REAL;
        const shadowShape = `<path d="${path}" fill="none" stroke="#000" stroke-width="${ARM_REAL.tube}" stroke-linecap="round"/><rect x="${cw.from}" y="${-cw.r}" width="${cw.to - cw.from}" height="${cw.r * 2}" rx="6"/><g transform="translate(${n(pose.headX)} ${n(pose.headY)}) rotate(${n(pose.headDeg)})"><rect width="${head.w}" height="${head.h}" y="${-head.h / 2}" rx="6"/></g>`;
        out += `<g data-anim="armshadow" style="transform: translate(${lifted ? ARM_LIFT.shadow : ARM_LIFT.rest})"><g opacity=".28" filter="url(#fShadow)">${shadowShape}</g></g>`;
        if (sprite) {
            out += `<image href="${sprite}" x="${ARM_SPRITE.x}" y="${ARM_SPRITE.y}" width="${ARM_SPRITE.w}" height="${ARM_SPRITE.h}"/>`;
            out += `<g transform="translate(${n(pose.headX)} ${n(pose.headY)}) rotate(${n(pose.headDeg)})" opacity="0">${armRealHead(st)}</g>`; // 保留 data-swap="led" 俾動畫用
        } else {
            out += armRealCounterweight() + armRealTube(path);
            out += `<g transform="translate(${n(pose.headX)} ${n(pose.headY)}) rotate(${n(pose.headDeg)})">${armRealHead(st)}</g>`;
            out += armRealYoke();
        }
        return `${out}</g></g>`;
    };
    const tonearm = (st) => (ARM_VARIANT === 'off' ? tonearmOrig(st) : tonearmReal(st));

