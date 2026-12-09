/*
 * 由 D1 `albums.checks`（JSON 欄）讀返嚟嘅一項係咪 `Check`（audit A-019）。D1 CHECK 只保證係 JSON array；
 * 呢度逐項驗：已知嘅 code、level 係 error / warning、params 係 `{ 名: 字串或數字 }`、key / line / no 型別啱
 */
import { isRecord } from '../schema/isRecord';
import { CHECK_LEVELS, type Check } from './checks';

const LEVELS: readonly unknown[] = Object.values(CHECK_LEVELS);

const isParamValue = (value: unknown): boolean =>
    typeof value === 'string' || typeof value === 'number';

const isParams = (value: unknown): boolean =>
    isRecord(value) && Object.values(value).every(isParamValue);

const isOptional = (value: unknown, type: 'string' | 'number'): boolean =>
    value === undefined || typeof value === type;

export const isCheck = (value: unknown): value is Check =>
    isRecord(value) &&
    typeof value.code === 'string' &&
    Object.hasOwn(CHECK_LEVELS, value.code) &&
    LEVELS.includes(value.level) &&
    isParams(value.params) &&
    isOptional(value.key, 'string') &&
    isOptional(value.line, 'number') &&
    isOptional(value.no, 'number');
