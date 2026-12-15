/*
 * 擰碟（旋鈕手勢，useKnobGesture）：滑鼠喺旋鈕感應圈㩒落，沿圓弧郁（pointer capture，離開旋鈕照擰）。
 * 指針由而家嗰隻碟開始，跟手指轉過嘅角度郁；最近嗰隻碟變就報（slider 嘅 aria-valuenow）。
 * 鬆手 = 吸附最近嗰隻碟，字母盤留住。
 * 唔靠各裝置嘅刻度表：向目標方向（順時針 = 後面嘅碟）一路郁一路睇 aria-valuenow，搵到目標碟嘅角度範圍，
 * 喺範圍中間鬆手。收字母盤：㩒字母盤以外（D132，useOutsideTap 截住嗰下，唔會觸發其他掣），留喺指住嗰隻碟。
 * 角度同 `pointerAngle` 一樣（atan2，螢幕 y 向下：順時針 = 角度加）。
 */
import type { Locator, Page } from '@playwright/test';
import type { E2eDevice } from '../projects';
import { KNOB_HIT } from './app';
import { pressAt } from './gestures';
import { expect } from './test';

/** 㩒落嘅角度：旋鈕左邊（刻度由左邊經頂去右邊） */
const START_DEG = 180;
/** 最多轉幾多度：比成條刻度（≈ 191°）多 */
const SWEEP_DEG = 240;
const STEP_DEG = 2;
/** 一隻碟嘅範圍最闊幾多度（21 格 ≈ 9.5°）：頭尾兩隻碟夾住唔會「過咗」，掃夠呢個闊度就停 */
const BAND_MAX_DEG = 12;
/** 㩒落喺感應圈入面（避開中心嘅死區），擰嘅時候喺圈外少少（有 capture） */
const PRESS_RADIUS = 0.8;
const DRAG_RADIUS = 1.3;
const DEG_TO_RAD = Math.PI / 180;

interface Circle {
    x: number;
    y: number;
    r: number;
}

const knobCircle = async (page: Page): Promise<Circle> => {
    const box = await page.locator(KNOB_HIT).boundingBox();
    if (!box) throw new Error('Knob hit circle is not visible');
    return { x: box.x + box.width / 2, y: box.y + box.height / 2, r: box.width / 2 };
};

const pointAt = (circle: Circle, deg: number, ratio: number) => ({
    x: circle.x + circle.r * ratio * Math.cos(deg * DEG_TO_RAD),
    y: circle.y + circle.r * ratio * Math.sin(deg * DEG_TO_RAD),
});

const valueOf = async (dial: Locator) => Number(await dial.getAttribute('aria-valuenow'));

interface Band {
    /** aria-valuenow = target 嘅角度範圍（連續嗰段） */
    from: number;
    to: number;
    /** 掃過咗（之後嗰隻碟出咗）；false = 頭尾兩隻碟，指針夾住，掃夠 BAND_MAX_DEG 先停 */
    passed: boolean;
}

/** 向 `direction`（+1 順時針、−1 逆時針）掃，搵 aria-valuenow = target 嘅角度範圍；冇 = null */
const sweepFor = async (
    page: Page,
    dial: Locator,
    circle: Circle,
    target: number,
    direction: number,
) => {
    let band: Band | null = null;
    for (let turned = 0; turned <= SWEEP_DEG; turned += STEP_DEG) {
        const deg = START_DEG + direction * turned;
        const point = pointAt(circle, deg, DRAG_RADIUS);
        await page.mouse.move(point.x, point.y);
        const from: number = band ? band.from : deg;
        if ((await valueOf(dial)) === target) {
            band = { from, to: deg, passed: false };
        } else if (band) {
            return { ...band, passed: true };
        }
        if (band && Math.abs(band.to - band.from) >= BAND_MAX_DEG) return band;
    }
    return band;
};

/**
 * 擰去第 `target` 隻碟（0 起）再鬆手；字母盤留住（之後用 closeDial 收）。已經喺嗰隻 = 唔郁。
 * 掃過咗就退返範圍中間先鬆手；頭尾兩隻碟（指針夾住，手指再郁都唔變）就喺原位鬆手：
 * 夾住嘅時候退後會令指針即刻離開嗰隻碟
 */
export const turnDialTo = async (page: Page, dial: Locator, target: number) => {
    const current = await valueOf(dial);
    if (current === target) return;
    const circle = await knobCircle(page);
    const press = pointAt(circle, START_DEG, PRESS_RADIUS);
    await page.mouse.move(press.x, press.y);
    await page.mouse.down();
    const band = await sweepFor(page, dial, circle, target, Math.sign(target - current));
    if (band?.passed) {
        const middle = pointAt(circle, (band.from + band.to) / 2, DRAG_RADIUS);
        await page.mouse.move(middle.x, middle.y);
    }
    await page.mouse.up();
    if (!band) throw new Error(`Dial never pointed at disc #${target}`);
};

/** 字母盤開住（DialPlate 嘅 data-open） */
const OPEN_PLATE = '[data-part="dial-plate"][data-open="true"]';

/** 輕㩒旋鈕開字母盤，唔擰：指針留喺而家嗰隻碟（D131） */
export const openDial = async (page: Page) => {
    const press = pointAt(await knobCircle(page), START_DEG, PRESS_RADIUS);
    await page.mouse.move(press.x, press.y);
    await page.mouse.down();
    await page.mouse.up();
    await expect(page.locator(OPEN_PLATE)).toBeAttached();
};

/** 「外面」：舞台頂中間（碟名上面嘅空位；Duo 打開・橫係摺位）——離字母盤最遠 */
const OUTSIDE = { x: 0.5, y: 0.02 };

/** 㩒字母盤以外收字母盤（D132） */
export const closeDial = async (page: Page, device: E2eDevice) => {
    const stage = await page.getByTestId('stage').boundingBox();
    if (!stage) throw new Error('Stage is not visible');
    const point = { x: stage.x + stage.width * OUTSIDE.x, y: stage.y + stage.height * OUTSIDE.y };
    await pressAt(page, device, point);
};
