/* session 過期（或者唔再係管理員）：之後每個請求都會 401，成個同步停低，叫管理員重新登入 */
import { API_ERROR_CODE } from '@r-gram/catalog';
import { ApiError } from '../api/client';

/** Worker 嘅錯誤碼（同 Worker 共用，audit A-005）；runner 停低時 summary.stopped 就係呢個 */
export const UNAUTHORIZED = API_ERROR_CODE.unauthorized;

export const isUnauthorized = (error: unknown): boolean =>
    error instanceof ApiError && error.code === UNAUTHORIZED;
