/*
 * 擬真唱臂（CR-019 D173；設計稿第 25 版 realistic.js `ARM_REAL`、`ARM_REAL_SCREWS`、`ARM_REAL_TUBE`、`ARM_REAL_LED`）。
 * 全部係設計稿嘅「預覽 px」：元件喺外面包一層 transform 換算成設計單位（x 同闊度 × PREVIEW_TO_DESIGN；
 * y 以唱臂軸心做原點，用相對位移）。軸心喺設計單位嘅位置、泊位同播放角度喺幾何表 `arm`（phone.ts）。
 */

export interface ArmTubeStroke {
    color: string;
    width: number;
    /** 向邊度移（預覽 px）：反光偏右上、暗線偏左下 */
    dx?: number;
    dy?: number;
    opacity?: number;
}

/** CSS box-shadow（圓形）：位移、blur、顏色（設計稿 realDrop） */
export interface ArmDrop {
    dx: number;
    dy: number;
    blur: number;
    color: string;
}

export const ARM_SKIN = {
    /** 軸心（預覽 px）：底座、配重、軸心帽都以呢點做中心 */
    pivot: { x: 327.5, y: 239.3 },
    /**
     * 臂管：主管由軸心直落（方向 = 播放角度 99.2°）、彎一下、直管入唱頭（J 位）。
     * 呢條路徑喺播放角度嘅預覽座標；唱臂組轉 `−playDeg` 先畫，所以泊位 = 同一條路徑轉去泊位角度
     */
    path: 'M327.5 239.3 298.2 419.77Q296.12 432.6 298.31 441.33L301.48 453.94',
    /** 臂管由外到內一層層畫：暗邊、管身、亮面、兩條反光、左下暗線 */
    tube: [
        { color: '#3a3d40', width: 7.4 },
        { color: '#7f8387', width: 6.4 },
        { color: '#c3c6c9', width: 4.8 },
        { color: '#f0f1f2', width: 2.6, dx: 0.8, dy: -0.1 },
        { color: '#ffffff', width: 1, dx: 1.2, dy: -0.15 },
        { color: '#4d5054', width: 0.7, dx: -1.8, dy: 0.25, opacity: 0.75 },
    ] satisfies readonly ArmTubeStroke[],
    /**
     * 落影（畫面方向，光喺右上 → 落左下）：唱針放低／升起時嘅位移、blur、不透明度、臂管影嘅粗。
     * 唱臂點轉都係呢個方向（元件喺轉動組入面先轉返 −角度再移位）
     */
    shadow: {
        down: { x: -11, y: 8 },
        lifted: { x: -18, y: 14 },
        blur: 2.7,
        opacity: 0.5,
        tube: 7,
        color: '#000',
    },
    /** 配重組：喺軸心，比主管方向再轉幾多度 */
    counterweightDeg: 9.2,
    /** 唱頭（銀色）：位置同角度（喺唱臂自己嘅預覽座標） */
    head: { x: 301.48, y: 453.94, deg: 75.9 },
    /**
     * 唱頭小燈（D173 保留；設計稿 ARM_REAL_LED）：喺唱頭座標，兩條長槽中間。半徑、播緊時光暈半徑同 blur、
     * 停咗嘅深灰；凹位（黑圈大幾多、幾黑）；右上反光（位置同大細 × r、不透明度）
     */
    led: {
        x: 14,
        y: 0,
        r: 1.6,
        halo: 3.6,
        haloOpacity: 0.55,
        haloBlur: 1.2,
        off: '#2a2b2e',
        well: { grow: 0.35, color: '#000', opacity: 0.45 },
        glint: { dx: 0.3, dy: -0.35, r: 0.35, color: '#fff', opacity: 0.45 },
    },
    /** 底座（拉絲鋁紋理 armBase；半徑 = 紋理嘅 ARM_BASE_R）：兩層落影、外圈暗線 */
    base: {
        drops: [
            { dx: -7, dy: 10, blur: 14, color: 'rgba(60,50,30,.30)' },
            { dx: -1.5, dy: 2.5, blur: 3, color: 'rgba(0,0,0,.35)' },
        ] satisfies readonly ArmDrop[],
        rim: { color: 'rgba(0,0,0,.4)', width: 0.5 },
    },
    /** 底座四粒螺絲：位置（預覽 px）、坑嘅角度 */
    screws: [
        { x: 310.5, y: 222.3, deg: 25 },
        { x: 344.5, y: 222.3, deg: -50 },
        { x: 310.5, y: 256.3, deg: 70 },
        { x: 344.5, y: 256.3, deg: -15 },
    ],
    /** 升針（設計稿 ARM_LIFT）：成支臂以軸心放大幾多 */
    liftScale: 1.018,
} as const;
