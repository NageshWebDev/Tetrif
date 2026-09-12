import { describe, expect, it } from 'vitest';
import { BOARD_PRESET_IDS, BOARD_PRESETS } from '../boardPreset';
import {
  PANEL_HEIGHT_PX,
  REF_CELL,
  boardLayout,
  boardPxForPreset,
  cellSizeForRows,
} from '../boardLayout';

describe('fixed panel height scaling', () => {
  it('classic uses the reference cell size', () => {
    expect(cellSizeForRows(14)).toBeCloseTo(REF_CELL, 5);
    expect(boardLayout(14, 8).cell).toBeCloseTo(REF_CELL, 5);
    expect(boardLayout(14, 8).heightPx).toBe(PANEL_HEIGHT_PX);
  });

  it('all presets share the same outer height', () => {
    for (const id of BOARD_PRESET_IDS) {
      const p = BOARD_PRESETS[id];
      const layout = boardLayout(p.longSide, p.shortSide);
      expect(layout.heightPx).toBe(PANEL_HEIGHT_PX);
      expect(boardPxForPreset(id)).toBe(PANEL_HEIGHT_PX);
    }
  });

  it('fewer rows get larger cells; more rows get smaller cells', () => {
    const quick = boardLayout(10, 6);
    const classic = boardLayout(14, 8);
    const pro = boardLayout(16, 10);
    expect(quick.cell).toBeGreaterThan(classic.cell);
    expect(pro.cell).toBeLessThan(classic.cell);
    expect(quick.widthPx).toBeLessThan(pro.widthPx);
  });
});
