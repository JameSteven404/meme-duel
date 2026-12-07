import { describe, expect, it, vi } from 'vitest';
import { ArtDrafts, ArtHistory } from '../../design/images-review.art-drafts';
import { reviewExport } from '../../design/images-review.export';
import { DEFAULT_ART, rotateArt, zoomArt } from '../../src/ui/card/art-adjustment';

function memoryStorage() {
  const values = new Map<string, string>();
  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => { values.set(key, value); },
  };
}

describe('nháp và lịch sử căn ảnh', () => {
  it('giữ nháp qua lần mở lại và tách ảnh chính thức khỏi từng ứng viên', () => {
    const storage = memoryStorage();
    const first = new ArtDrafts(storage), second = new ArtDrafts(storage);
    const official = { adjustment: { id: 'mau', ...DEFAULT_ART, x: 0.0625 }, imageSha256: 'abc' };
    const candidate = { adjustment: { id: 'mau', ...DEFAULT_ART, scale: 2, rotate: -45 } };
    expect(first.set('mau', undefined, official)).toBe(true);
    expect(second.set('mau', 'a.webp', candidate)).toBe(true);
    expect(first.get('mau', 'a.webp')).toEqual(candidate);
    const reopened = new ArtDrafts(storage);
    expect(reopened.get('mau')).toEqual(official);
    expect(reopened.get('mau', 'b.webp')).toBeUndefined();
    reopened.set('mau', undefined, { ...official, adjustment: null, exported: true });
    expect(second.get('mau')).toEqual({ adjustment: null, imageSha256: 'abc', exported: true });
    expect(second.get('mau', 'a.webp')).toEqual(candidate);
  });

  it('còn nháp để xuất trong phiên hiện tại khi localStorage bị chặn', () => {
    const storage = { getItem: vi.fn(() => null), setItem: vi.fn(() => { throw new Error('Quota'); }) };
    const changes = new ArtDrafts(storage);
    const draft = { adjustment: { ...DEFAULT_ART, id: 'mau', y: 0.5 } };
    expect(changes.set('mau', 'a.webp', draft)).toBe(false);
    expect(changes.get('mau', 'a.webp')).toEqual(draft);
  });

  it('hoàn tác và làm lại được cả thao tác đặt lại', () => {
    const history = new ArtHistory(null);
    const zoom = zoomArt(DEFAULT_ART, 1.5), rotated = rotateArt(zoom, 15);
    expect(history.commit(zoom)).toBe(true);
    history.commit(rotated);
    history.commit(null);
    expect(history.current).toBeNull();
    history.undo();
    expect(history.current).toEqual(rotated);
    history.undo();
    expect(history.current).toEqual(zoom);
    history.redo();
    expect(history.current).toEqual(rotated);
    expect(history.commit({ ...rotated })).toBe(false);
    expect(history.canRedo).toBe(true);
    history.commit(rotateArt(rotated, -1));
    expect(history.canRedo).toBe(false);
  });

  it('xuất đúng nháp của ứng viên đã duyệt và ghi rõ lần đặt lại ảnh chính thức', () => {
    const drafts = new ArtDrafts(memoryStorage());
    const selected = { id: 'chon', ...DEFAULT_ART, scale: 2, rotate: 15 };
    drafts.set('chon', 'chon-a.webp', { adjustment: selected });
    drafts.set('chon', 'chon-b.webp', { adjustment: { ...selected, rotate: -31 } });
    const chosen = { e: { id: 'chon', code: 'CH1', name: 'Ảnh chọn', rejected: [] },
      saved: { kind: 'approve', file: 'chon-a.webp', crop: 'center' } as const };
    const reset = { e: { id: 'gan' }, draft: { adjustment: null, imageSha256: 'a'.repeat(64) } };
    const exportedAt = '2026-12-04T03:00:00.000Z';
    expect(JSON.parse(JSON.stringify(reviewExport([chosen], [reset], drafts, exportedAt)))).toEqual({
      exportedAt, approved: [{ id: 'chon', code: 'CH1', name: 'Ảnh chọn', file: 'chon-a.webp', crop: 'center', artAdjust: selected }],
      rejected: [], artAdjust: [{ id: 'gan', imageSha256: 'a'.repeat(64), adjustment: null }],
    });
  });
});
