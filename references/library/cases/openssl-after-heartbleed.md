# C006 — OpenSSL after Heartbleed

**Record revision 1; sources inspected 2026-12-30.** Domains: open-source
maintenance, digital infrastructure, security response, pooled funding. This is a
historical case covering 2014–2019. It doesn't describe OpenSSL today.

## Context and theory provenance

OpenSSL is a library that many websites and devices use to encrypt traffic. In
April 2014 a serious flaw in it, called Heartbleed, became public. S1 describes the
project at that point. It had no full-time developers and received about $2,000 a
year in donations. It had no release plan and no policy for handling issues or
vulnerabilities. Its code was hard to understand and maintain.

The Linux Foundation set up the Core Infrastructure Initiative (CII) in response.
CII paid for two full-time OpenSSL developers and a code audit. Direct donations
paid for two more developers. CII also supported the project's first face-to-face
meeting, where members drafted policies on releases, coding style and security.

**What the funder expected (S2):** paid support would let developers improve the
code and handle outside contributions more smoothly. Audits would make developers
more effective and the code better. S2 says there is no quick fix. It hoped that
security issues would become less frequent and less severe, and that crises like
this one could be prevented. These were hopes in June 2014, not results.

**Our reconstruction of the pathway,** put together by ItF from S1–S3:

1. A crisis draws attention and money.
2. Funders pool money for maintainers' time, an audit and a meeting.
3. The project changes how it decides, reviews, tests and releases.
4. More flaws are found and fixed, and the code gets easier to maintain.
5. The software people rely on may become safer.

None of the sources shows step 5.

## Findings and limits

**People and policies (S1, S3).** By December 2014 the project had fifteen members.
Four of them worked on it full time: CII paid two, and donations paid two. It had
formal ways to make decisions, and new policies on releases, security and coding
style. This is the project's own account. S3 reports a talk by two project members,
Rich Salz and Tim Hudson. S1 cites another talk by the same two, and Salz was the
only developer it interviewed. So S1 and S3 aren't two separate confirmations.

**Activity and code (S1).** By the end of 2016 the project made about three times as
many commits a month as before. A large clean-up began in February 2015. The study's
model estimates that it cut the code by 12,260 statements, or 10.8%. The code became
less complex and its style far more consistent. Those gains mostly lasted to the end
of 2019, though the style slipped a little. The code started growing again in 2016 as
features were added. Tests covered 54.6% of the code in 2016 and 64.2% in 2019. There
are no coverage figures from before 2016.

**Vulnerabilities (S1).** People reported 91 in 2014–2016. Only five of those were in
code written after Heartbleed. The yearly average was 7.0 in the four years before
Heartbleed, 30.33 in 2014–2016 and 7.33 in 2017–2019. Average severity was lower in
2017–2019 than in the four years before Heartbleed: 4.18 against 5.45 on the CVSSv2
scale. S1 warns that a low count may only mean nobody is looking hard. It suggests
that activity and good practices may be better signs of security. It hasn't tested
that on other projects.

**Figures that don't match (S1).** The text gives 66 vulnerabilities before Heartbleed
and 110 after, which makes 176. Table 2 gives 64, 91 and 22, which makes 177. The
paper doesn't explain the difference.

**Audits (S1).** An audit in 2016 reported two possible code-execution flaws and two
possible denial-of-service flaws. A second audit, published in 2019, found two
denial-of-service flaws that were fixed before release. S1 calls the audit results
positive. Finding flaws doesn't show that none are left.

**Responding to reports (S3, S4).** In 2016 the project aimed to answer every issue
within four days. It took about three times that long, but was improving. In its own
2015 review, OpenSSL says it fixed every high-severity flaw in well under a month. It
also lists its mistakes. It first rated one serious flaw, RSA EXPORT, as low. A couple
of rushed releases brought in new bugs. Too many bugs were still being found in old
code.

**What this can't show:**

- **CII's own effect.** CII's money, donations, public attention, rival versions of
  OpenSSL and more automated testing overlapped. S1 has no comparison project, so it
  can't separate them.
- **Safer users.** Commits, complexity, tests and vulnerability counts are indirect
  signs of security. No source measured whether people installed later fixes or came
  to less harm.
- **Other projects.** S1 studies one project. Its author says the results can't be
  generalised.

S1's author is more positive than this note, and concludes that security improved
substantially. The author first picked the February 2015 cut-off by eye, then checked
it against the project's blog. The paper has no funding or conflict-of-interest
statement, so don't call the study independent.

## Pattern connections and local questions

These links are ItF's interpretation. Neither pattern note lists this case yet.

**Informs [P001 revision 1](../patterns/response-behind-the-channel.md).** Heartbleed
told everyone there was a problem. Paid time, an audit, coordination and set routines
gave the project ways to respond. The case doesn't show which of these mattered most.

**Informs [P002 revision 1](../patterns/keep-outcomes-distinct.md).** Money, staffing,
engineering practice, flaws found, flaws fixed and people's safety are different
things. Here, reports of flaws rose while practices improved.

Before using this example elsewhere, ask:

- Can the funder offer advice and coordination as well as a grant?
- Is the project as widely used as OpenSSL? A crisis in a central project drew
  company money that most projects won't see.
- Does paid time come with changes to decisions, review, testing and releases?
- Which changes will last once the attention fades?
- Who receives the fixes, and who installs them?

Optional [L001/L002 questions, revision 1](../lenses.md): whose security and
maintenance needs count? Who pays for upkeep and upgrades? Which environmental effects
haven't been looked at? The sources don't use either framework.

## Sources, inspection and rights

- **S1:** James Walden, [The Impact of a Major Security Event on an Open Source
  Project: The Case of OpenSSL](https://arxiv.org/html/2005.14242v1), MSR 2020,
  DOI 10.1145/3379597.3387465. We read the full arXiv version. We didn't open its data
  package, the audit reports or the project pages it cites. ArXiv holds a licence to
  distribute it, which doesn't let others reuse it.
- **S2:** Linux Foundation, 2014-06-02, [Announcing Rapid Progress on Core
  Infrastructure Initiative](https://www.linuxfoundation.org/blog/blog/announcing-rapid-progress-on-core-infrastructure-initiative).
  We read the full announcement. It's the funder's account of what it hoped for. We
  found no reuse licence for the article.
- **S3:** Jonathan Corbet, LWN, 2016-10-06, [OpenSSL after
  Heartbleed](https://lwn.net/Articles/702751/). We read the full article, a
  journalist's report of the project's talk. We didn't use the reader comments. The
  article is marked CC BY-SA 4.0.
- **S4:** OpenSSL, 2015-09-01, [OpenSSL Security: A Year in
  Review](https://openssl-library.org/post/2015-09-01-openssl-security-a-year-in-review/).
  We read the full review. We didn't check its graph or raw data. We found no reuse
  licence.

This note is our own summary. It copies no figures, tables, data or long extracts, and
it doesn't change the terms of the linked sources.
