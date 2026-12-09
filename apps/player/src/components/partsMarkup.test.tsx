import { render } from '@testing-library/react';
import type { ReactNode } from 'react';
import { PHONE_LAYOUT as LAYOUT } from '../stage/layouts';
import { Screws } from './metal/Screws';
import { Platter } from './platter/Platter';
import { HUB_KIND, type HubKind } from './spindle/hubKind';
import { Spindle, type SpindleMode } from './spindle/Spindle';
import type { ArmPose } from './tonearm/armPose';
import { Tonearm } from './tonearm/Tonearm';

const markup = (part: ReactNode) => render(<svg>{part}</svg>).container.firstElementChild;

const tonearm = (pose: ArmPose) => <Tonearm arm={LAYOUT.arm} pose={pose} glow="#24f96f" />;
const spindle = (mode: SpindleMode, hubKind: HubKind = HUB_KIND.CLAMP) => (
    <Spindle
        layout={LAYOUT}
        mode={mode}
        progress={0.19}
        accent="#2f8f57"
        hubKind={hubKind}
        target={null}
        onPress={() => {}}
    />
);
const weight = (mode: SpindleMode) => spindle(mode, HUB_KIND.WEIGHT);

/*
 * W-009：零件嘅形狀數字由 JSX 搬咗入有名嘅形狀表（跟設計稿 tonearm()、spindle()、clamp()、platter()、screw()）。
 * 呢度鎖住手機版面每件零件 render 出嚟嘅 markup：snapshot 喺搬之前錄低，搬完一個字都冇變。
 * 之後改形狀表令 markup 變咗 = 同設計稿唔再一致：先改設計稿並取得確認，再用 `vitest -u` 更新。
 * T-042：唱臂加咗升針（設計稿第 17 版 ARM_LIFT）：臂身同落影各包一層，由 style 嘅 transform 做過場。
 * T-119：唱片夾（spindle）只係 CD 開關；加唱片壓碟（record weight，設計稿第 21 版補一 recordWeight()、
 * weightFace()）；轉盤中軸改鋼中軸（spindlePin()）；針頭殼角度跟彎管切線（armHeadDeg()）。
 */
describe('part markup for the phone layout', () => {
    it.each<[string, ReactNode]>([
        ['the tonearm parked', tonearm('parked')],
        ['the tonearm playing', tonearm('playing')],
        ['the tonearm paused with the needle lifted', tonearm('lifted')],
        ['the spindle with no song', spindle('idle')],
        ['the spindle in the track list', spindle('list')],
        ['the spindle playing', spindle('playing')],
        ['the spindle paused', spindle('paused')],
        ['the record weight with no song', weight('idle')],
        ['the record weight in the track list', weight('list')],
        ['the record weight playing', weight('playing')],
        ['the record weight paused', weight('paused')],
        ['the platter', <Platter key="platter" layout={LAYOUT} />],
        ['the screws', <Screws key="screws" points={LAYOUT.screws.points} />],
    ])('should draw %s exactly as ported from the mockup', (_name, part) => {
        expect(markup(part)).toMatchSnapshot();
    });
});
