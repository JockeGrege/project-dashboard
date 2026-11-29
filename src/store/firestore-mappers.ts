import { Timestamp, type DocumentData } from "firebase/firestore";
import type { Settings } from "@/domain";

/**
 * Write-side mapping (domain → Firestore document). Web SDK only, since it
 * builds `Timestamp`s; the SDK-free read mappers live in firestore-doc-mappers.
 */
export const settingsToDoc = (s: Partial<Settings>): DocumentData => {
  const out: DocumentData = {};
  if (s.cardsPerPage !== undefined) out.cards_per_page = s.cardsPerPage;
  if (s.viewMode !== undefined) out.view_mode = s.viewMode;
  if (s.sortOrder !== undefined) out.sort_order = s.sortOrder;
  if (s.lastPurgeAt !== undefined) {
    out.last_purge_at = s.lastPurgeAt === null ? null : Timestamp.fromMillis(s.lastPurgeAt);
  }
  return out;
};
