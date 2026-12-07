# Daily health nuggets

Public `GET /v1/health-nuggets` returns `{items, fetchedAt, stale}`. Items have `id,title,body,category,sourceName,sourceUrl,sourceUpdatedAt`. Categories: movement, sleep, stress, nutrition. Maximum three; UTC date rotation; no fabricated fallback. `fetchedAt` is the oldest last-successful upstream validation in the pool, not a source modification date. `sourceUpdatedAt` is null because this NLM search response does not provide a reliable revision timestamp.

## Curation and approval

This is a pinned, reviewed introduction pool, NOT arbitrary health news and NOT an admin approval UI/API. Only exact fixed English MedlinePlus topic URLs, NLM organization and FullSummary qualify. First complete HTML paragraph only; 40–600 characters, terminal punctuation, no treatment/dosing terms. No clipping, sentence rewriting, snippet reuse or later treatment sections. Benefits of Exercise is queried but its introductory paragraph exceeds 600 characters, so currently contributes no card.

The four actual paragraphs below were fetched from the real NLM XML webservice and reviewed during implementation for general, non-prescriptive wellness content. Their title + newline + normalized plain-text paragraph SHA-256 hashes are pinned in `src/health-nuggets/reviewed-passages.ts`. These editorial pins do not constitute clinician review or individual medical advice. Changing prose or title fails closed, preserving only a previously approved cache item with its OLD timestamp. No upstream content becomes automatically approved. Whitespace/markup changes that leave visible prose identical are allowed. A removed approval pin immediately prevents a cached card from being served.

To approve a source update without a frontend build: run `node -r ts-node/register src/health-nuggets/review-health-nuggets.ts`, review each complete proposed paragraph against its original page (especially qualifiers), and manually replace only the approved source hash in `reviewed-passages.ts` in a reviewed backend change. Rebuild/redeploy. The script ONLY prints candidates and NEVER modifies approvals or the DB. This intentionally requires a code review/deploy, not an authenticated admin HTTP endpoint.

## Reviewed initial source passages

### Exercise and Physical Fitness
https://medlineplus.gov/exerciseandphysicalfitness.html

Exercise is anything that gets your body moving. Regular exercise is one of the best things you can do for your health. It has many benefits, including improving your overall health and fitness, and reducing your risk for many chronic (long-term) diseases.

### Healthy Sleep
https://medlineplus.gov/healthysleep.html

While you are sleeping your brain and body functions are still active. Sleep is a natural process that helps your body restore energy, supports learning and memory, and keeps you healthy.

### Stress
https://medlineplus.gov/stress.html

Stress is how your brain and body respond to a challenge or demand. When you are stressed, your body releases certain hormones. Hormones are chemicals that travel in your bloodstream and control how different parts of your body work. The hormones that are released when you are stressed make you alert and ready to act. They can raise your blood pressure, heart rate, and blood glucose (blood sugar) levels. This response is sometimes called a "fight or flight" response.

### Nutrition
https://medlineplus.gov/nutrition.html

Good nutrition means choosing foods and drinks that support your health. It involves regularly eating healthy foods that give your body the energy and nutrients it needs every day. Nutrients include proteins, carbohydrates, fats, vitamins, minerals, and water. Healthy eating can look different depending on your preferences, cultural traditions, and budget.

## Operations

Migration `1783800004000-HealthNuggets.ts` creates a PostgreSQL JSONB cache. CLI migration glob discovers it; runtime also registers the migration (no automatic schema change). Run the usual migration command before starting the new build. Entity registration is shared by runtime and CLI.

Startup schedules a non-blocking refresh and refreshes every 24 hours. Five fixed HTTPS queries, no redirects, 8-second aborts covering response reads, 1 MB response caps; no API keys, paid services, LLMs or user-provided URLs. Timers are unref'ed and disposed on shutdown. Upsert by source-derived ID prevents duplicates and persists across restarts. The endpoint never performs external fetches. On a partial outage successful approved sources update, other approved entries remain. Old entries are marked stale after 24 hours; an observed refresh failure/unapproved change also marks this process's response stale. Empty initial cache returns items=[]/fetchedAt=null/stale=true, not bundled sample text. The passages in this document are review evidence, not seed data.
