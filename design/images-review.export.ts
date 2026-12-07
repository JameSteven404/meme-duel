import type { ArtDraft, ArtDrafts } from './images-review.art-drafts';
import type { Crop, Entry } from './images-review.data';

export type Draft = { file: string; crop: Crop };
type Approval = Draft & { kind: 'approve'; replaceIfSha256?: string };
type Rejection = { kind: 'reject'; files: string[] };
export type Decision = (Approval | Rejection) & { exported?: true };

export function reviewExport(
  decisions: { e: Pick<Entry, 'id' | 'code' | 'name' | 'rejected'>; saved: Decision }[],
  art: { e: Pick<Entry, 'id'>; draft: ArtDraft }[],
  drafts: Pick<ArtDrafts, 'get'>,
  exportedAt: string,
) {
  const approved = [], rejected = [];
  for (const { e, saved } of decisions) {
    if (saved.kind === 'approve') {
      const { file, crop, replaceIfSha256 } = saved;
      const artAdjust = drafts.get(e.id, file)?.adjustment ?? undefined;
      approved.push({ id: e.id, code: e.code, name: e.name, file, crop, replaceIfSha256, artAdjust });
    } else rejected.push({ id: e.id, files: saved.files.filter((file) => !e.rejected.includes(file)) });
  }
  const artAdjust = art.map(({ e, draft }) => ({ id: e.id, imageSha256: draft.imageSha256, adjustment: draft.adjustment }));
  return { exportedAt, approved, rejected, artAdjust };
}
