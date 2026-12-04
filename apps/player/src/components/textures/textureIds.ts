import type { TextureName } from './recipes';

/** 共用 defs 入面紋理圖嘅 id 前綴（設計稿 rt-…） */
const TEXTURE_ID_PREFIX = 'rt-';

/** 紋理圖喺共用 defs 嘅 id */
export const textureDefId = (name: TextureName): string => `${TEXTURE_ID_PREFIX}${name}`;

/** <use href> 用 */
export const textureHref = (name: TextureName): string => `#${textureDefId(name)}`;
