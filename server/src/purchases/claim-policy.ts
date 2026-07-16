export type ClaimAction = 'create' | 'reuse' | 'conflict';

export function claimAction(
  existing: { ownerId: string } | null,
  ownerId: string,
): ClaimAction {
  if (!existing) {
    return 'create';
  }
  return existing.ownerId === ownerId ? 'reuse' : 'conflict';
}
