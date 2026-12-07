import { parseMedlinePlus, TOPICS } from './medlineplus';

export function xml(summary: string, url = TOPICS[0].url): string {
  const escape = (s: string) =>
    s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  return `<nlmSearchResult><list><document url="${url}"><content name="title">Benefits of &lt;span&gt;Exercise&lt;/span&gt;</content><content name="organizationName">National Library of Medicine</content><content name="FullSummary">${escape(summary)}</content></document></list></nlmSearchResult>`;
}

describe('MedlinePlus curated summaries', () => {
  it.each([
    '<!DOCTYPE x [<!ENTITY attack SYSTEM "file:///etc/passwd">]>',
    '<!ENTITY x "boom">',
  ])('rejects declarations before parsing: %s', (prefix) => {
    expect(() =>
      parseMedlinePlus(
        prefix +
          xml('<p>A complete introductory paragraph about good health.</p>'),
        TOPICS[0],
      ),
    ).toThrow();
  });
  it('rejects malformed XML and undefined entities', () => {
    expect(() => parseMedlinePlus('<broken>', TOPICS[0])).toThrow();
    expect(() =>
      parseMedlinePlus(
        xml(
          '<p>A complete introductory paragraph about good health.</p>',
        ).replace('Benefits', '&undefined;'),
        TOPICS[0],
      ),
    ).toThrow();
  });
  it('decodes numeric HTML entities, query highlights and strips link markup', () => {
    expect(
      parseMedlinePlus(
        xml(
          '<p>A <a href="https://example.org">healthy</a> routine supports your health &#38; wellbeing.</p>',
        ),
        TOPICS[0],
      )[0].body,
    ).toBe('A healthy routine supports your health & wellbeing.');
  });
  it.each([
    '<p>Take 50 mg of this medication every single morning.</p>',
    '<p>Some text<script>alert(1)</script> about your health and wellbeing.</p>',
    '<p>' +
      'A'.repeat(601) +
      '.</p><p>A later paragraph must not replace an unsuitable introduction.</p>',
    '<p>An incomplete introductory paragraph without any punctuation</p>',
    '<ul><li>A complete list item should never become a health nugget.</li></ul>',
  ])('fails closed on unsafe, oversize or incomplete introductions', (body) => {
    expect(parseMedlinePlus(xml(body), TOPICS[0])).toEqual([]);
  });
  it('ignores non-allowlisted URLs, non-NLM summaries, and snippets', () => {
    const doc = xml(
      '<p>A complete introductory paragraph about good health.</p>',
    );
    expect(
      parseMedlinePlus(
        doc.replace(TOPICS[0].url, 'https://medlineplus.gov.evil.test/a'),
        TOPICS[0],
      ),
    ).toEqual([]);
    expect(
      parseMedlinePlus(
        doc.replace('National Library of Medicine', 'Other publisher'),
        TOPICS[0],
      ),
    ).toEqual([]);
    expect(
      parseMedlinePlus(doc.replace('FullSummary', 'snippet'), TOPICS[0]),
    ).toEqual([]);
  });
  it('deduplicates repeated document URLs', () => {
    const doc = xml(
      '<p>A complete introductory paragraph about good health.</p>',
    );
    const document = doc.match(/<document[\s\S]*<\/document>/)![0];
    expect(
      parseMedlinePlus(doc.replace('</list>', document + '</list>'), TOPICS[0]),
    ).toHaveLength(1);
  });

  it('extracts the intact introductory paragraph and original attribution', () => {
    const items = parseMedlinePlus(
      xml(
        '<p>Regular <b>exercise</b> supports health &amp; wellbeing.</p><p>Other details.</p>',
      ),
      TOPICS[0],
    );
    expect(items).toEqual([
      expect.objectContaining({
        body: 'Regular exercise supports health & wellbeing.',
        sourceUrl: TOPICS[0].url,
        title: 'Benefits of Exercise',
        sourceName: 'MedlinePlus, National Library of Medicine',
        sourceUpdatedAt: null,
      }),
    ]);
  });
});
