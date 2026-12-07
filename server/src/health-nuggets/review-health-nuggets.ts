import { fetchTopic, TOPICS } from './medlineplus';
import { isApproved, passageHash } from './reviewed-passages';

async function main() {
  for (const topic of TOPICS) {
    const items = await fetchTopic(topic);
    console.log(
      JSON.stringify(
        {
          topic: topic.query,
          candidates: items.map((item) => ({
            ...item,
            approved: isApproved(item),
            proposedHash: passageHash(item),
          })),
        },
        null,
        2,
      ),
    );
  }
}
void main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
