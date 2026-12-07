import { createHash } from 'crypto';
import { HealthNugget, SOURCE_NAME, TOPICS } from './medlineplus';

// Deliberately code-reviewed pins, not automatically approved on refresh.
export const REVIEWED_PASSAGES: Readonly<Record<string, string>> = {
  'https://medlineplus.gov/exerciseandphysicalfitness.html':
    '76c53ccbfe0f952e4d792ee00dab6a6e23d987d02c5de80cf7c166f105198588',
  'https://medlineplus.gov/healthysleep.html':
    '7b00d03d1f8c41c9d233374058713ac04904a33d1c0e729e2e994885a3bd9867',
  'https://medlineplus.gov/stress.html':
    'f63aca10de2dc8e442a91ce9c22ccba5c8e1886ce830c6ea8e2e566e0959f907',
  'https://medlineplus.gov/nutrition.html':
    '154efac057d82e18d2c2674c2a62054473550ab162e5c9b42a05b457bb43a3e4',
};
export function passageHash(
  item: Pick<HealthNugget, 'title' | 'body'>,
): string {
  return createHash('sha256')
    .update(`${item.title}\n${item.body}`)
    .digest('hex');
}
export function isApproved(item: HealthNugget): boolean {
  return (
    item.sourceName === SOURCE_NAME &&
    TOPICS.some(
      (topic) =>
        topic.url === item.sourceUrl && topic.category === item.category,
    ) &&
    REVIEWED_PASSAGES[item.sourceUrl] === passageHash(item)
  );
}
