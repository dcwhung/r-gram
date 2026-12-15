/*
 * 手勢：觸控裝置用手指（tap），電腦用滑鼠（click）；同一個流程兩邊都行到。
 * `pressOnHit`：暗層係中間有窿嘅 path、碟面上面疊住唱片夾，bbox 中心未必㩒中佢自己：
 * 喺 bbox 入面搵一點 `elementFromPoint` 真係落喺佢（或者佢入面）先㩒。
 */
import type { Locator, Page } from '@playwright/test';
import type { E2eDevice } from '../projects';

/** 搵點：bbox 切成 GRID × GRID 格，逐格中心試 */
const GRID = 12;

export const press = (device: E2eDevice, target: Locator) =>
    device.touch ? target.tap() : target.click();

export const pressAt = (page: Page, device: E2eDevice, point: { x: number; y: number }) =>
    device.touch ? page.touchscreen.tap(point.x, point.y) : page.mouse.click(point.x, point.y);

/** bbox 入面第一點 `elementFromPoint` 落喺 target（或者佢入面）；搵唔到 = throw */
export const hitPoint = async (target: Locator) => {
    const point = await target.evaluate((element, grid) => {
        const box = element.getBoundingClientRect();
        for (let row = 0; row < grid; row += 1) {
            for (let col = 0; col < grid; col += 1) {
                const x = box.left + ((col + 0.5) * box.width) / grid;
                const y = box.top + ((row + 0.5) * box.height) / grid;
                const hit = document.elementFromPoint(x, y);
                if (hit && (hit === element || element.contains(hit))) return { x, y };
            }
        }
        return null;
    }, GRID);
    if (!point) throw new Error(`No visible point hits ${String(target)}`);
    return point;
};

export const pressOnHit = async (page: Page, device: E2eDevice, target: Locator) =>
    pressAt(page, device, await hitPoint(target));
