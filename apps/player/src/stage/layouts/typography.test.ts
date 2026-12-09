import { PHONE_LAYOUT } from './phone';
import { PHONE_TYPOGRAPHY } from './typography';

/* 字重表（A-016）：設計稿 template.html 嘅 font-weight；主版面同電視共用一份 */
describe('PHONE_TYPOGRAPHY', () => {
    it('should keep the design font weights', () => {
        expect(PHONE_TYPOGRAPHY.weights).toEqual({
            light: 300,
            regular: 400,
            medium: 500,
            bold: 700,
            black: 900,
        });
    });

    it('should be the table the phone layout and the TV read', () => {
        expect(PHONE_LAYOUT.typography).toBe(PHONE_TYPOGRAPHY);
        expect(PHONE_LAYOUT.tv.typography).toBe(PHONE_TYPOGRAPHY);
    });
});
