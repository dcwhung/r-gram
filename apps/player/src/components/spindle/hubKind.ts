/*
 * 唱片機中間嗰粒掣用乜（Functional Spec D124；設計稿第 21 版補一 hubCap()、hubRadius()、dimHoleRadius()）：
 * 黑膠（圓標、圖案兩款）= 鋼中軸 + 唱片壓碟；CD 開關 = 第 20 版唱片夾。設計稿按每隻碟嘅款揀，
 * 但按類別嗰陣所有款都係黑膠，開關揀 CD 就全部 CD，所以等同跟開關揀
 */
import type { StageLayout } from '../../stage/layouts';
import { ACTIVE_DISC_LOOK, DISC_LOOK, type DiscLook } from '../disc/discStyle';

export const HUB_KIND = {
    WEIGHT: 'weight',
    CLAMP: 'clamp',
} as const;

export type HubKind = (typeof HUB_KIND)[keyof typeof HUB_KIND];

export const hubKindFor = (look: DiscLook = ACTIVE_DISC_LOOK): HubKind =>
    look === DISC_LOOK.CD ? HUB_KIND.CLAMP : HUB_KIND.WEIGHT;

/** 壓碟／唱片夾嘅半徑（設計單位） */
export const hubRadius = ({ disc, weight, hub }: StageLayout, kind: HubKind): number =>
    disc.r * (kind === HUB_KIND.WEIGHT ? weight.radius : hub.clamp);

/** 歌單／歌書暗層中間個窿嘅半徑：壓碟 + dimGap；CD = 透明膠圈（第 20 版） */
export const dimHoleRadius = (layout: StageLayout, kind: HubKind): number =>
    kind === HUB_KIND.WEIGHT
        ? hubRadius(layout, kind) + layout.weight.dimGap
        : layout.disc.r * layout.hub.clear;
