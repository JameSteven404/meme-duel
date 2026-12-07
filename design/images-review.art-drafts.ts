import { parseArtAdjustment, sameArt, type ArtAdjustment, type ArtSettings } from '../src/ui/card/art-adjustment';

export interface ArtDraft {
  adjustment: ArtAdjustment | null;
  imageSha256?: string;
  exported?: true;
}

const KEY = 'meme-duel.images-review.art.v1';
const draftKey = (id: string, file?: string) => id + '/' + (file ?? '');

export class ArtDrafts {
  private readonly unsaved = new Map<string, ArtDraft>();

  constructor(private readonly storage: Pick<Storage, 'getItem' | 'setItem'>) {}

  get(id: string, file?: string): ArtDraft | undefined {
    const key = KEY + '/' + draftKey(id, file);
    const fallback = this.unsaved.get(key);
    if (fallback) return fallback;
    try {
      const value: unknown = JSON.parse(this.storage.getItem(key) ?? 'null');
      if (!value || typeof value !== 'object') return;
      const { adjustment, imageSha256, exported } = value as Partial<ArtDraft>;
      const art = adjustment === null ? null : parseArtAdjustment(adjustment);
      if (art === undefined || (art && art.id !== id)) return;
      return { adjustment: art, imageSha256, exported: exported === true ? true : undefined };
    } catch { /* Có thể chỉnh và xuất trong phiên hiện tại nếu trình duyệt chặn lưu. */ }
  }

  set(id: string, file: string | undefined, draft: ArtDraft): boolean {
    const key = KEY + '/' + draftKey(id, file);
    try {
      this.storage.setItem(key, JSON.stringify(draft));
      this.unsaved.delete(key);
      return true;
    } catch {
      this.unsaved.set(key, draft);
      return false;
    }
  }
}

export class ArtHistory {
  private readonly past: (ArtSettings | null)[] = [];
  private readonly future: (ArtSettings | null)[] = [];

  constructor(public current: ArtSettings | null) {}

  get canUndo(): boolean { return this.past.length > 0; }
  get canRedo(): boolean { return this.future.length > 0; }

  commit(next: ArtSettings | null): boolean {
    if (sameArt(this.current, next)) return false;
    this.past.push(this.current);
    this.current = next;
    this.future.length = 0;
    return true;
  }

  undo(): void {
    if (!this.canUndo) return;
    this.future.push(this.current);
    this.current = this.past.pop()!;
  }

  redo(): void {
    if (!this.canRedo) return;
    this.past.push(this.current);
    this.current = this.future.pop()!;
  }
}
