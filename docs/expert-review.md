# Optional claim-specific expert review

This guide helps you get an expert's view on one specific claim, by hand. There
is an [authored fictional walkthrough](../examples/expert-review.md).

**Status:** nothing here has been tested with a real reviewer or a live session.
There is no pool of reviewers. The guide doesn't certify work, decide funding,
match you with experts or integrate with Harmonica.

## When to use it

Ask for a review only when the answer could change a specific decision. Often
something simpler is enough: narrow the claim, cite an evaluation that already
exists, or say plainly what is uncertain.

Plain Markdown documents work. Harmonica is optional. You don't need an account,
a published theory or any new data format. A host you choose may have its own
account, processing and cost terms.

Use it with the [claim guidance](../references/claims.md), the
[privacy guidance](../PRIVACY.md) and the [report template](../assets/report.md).
It applies the
[scoped-review design baseline](https://github.com/zhiganov/impact-to-funding/issues/15#issuecomment-6655208883).
The app and group features that baseline proposes aren't built.

## 1. Choose the route and the question

There are two routes.

**Cite an existing evaluation.** Find the source, the original reviewer, the date
or version, what they reviewed and how the review may be reused. Record what they
examined separately from what you checked yourself. Your summary is yours, so
attribute it to you. If the versions, the reviewer's competence or their
independence aren't known, mark them unknown. A public link tells you where the
review is. It doesn't tell you its scope or that you may reuse it freely.

**Ask for a new review.** Name the exact claim or report version, the evidence
versions, the decision it informs and the competence it needs. Technical
inspection, domain knowledge and evaluation methods are different skills, and one
person needn't cover all of them. Look for someone through a route where they
have agreed to be asked. Choose for competence, not for a likely favourable
verdict. A public profile doesn't mean someone is willing to review.

## 2. Draft the request privately

Keep the draft in your own workspace until outreach is authorised. Only an
authorised requester proposes the scope, and only the reviewer accepts it.

```text
Decision and bounded review question:
Exact claim/report version and evidence versions to be examined:
Competence sought and limits of the requested judgement:
Proposed effort, response window and compensation, or explicitly unknown:
Proposed audience, permitted uses, retention and correction/challenge route:
Minimal evidence packet and custodian; proposed recipient and service/provider:
Acceptance, declared interests and actual evidence permissions: not yet established
```

**The first invitation** says only enough for someone to decide whether to accept:
the task, the effort and the proposed terms. Leave out restricted claims,
accounts, affiliations and links. Assume a review costs something until someone
says otherwise. Invite each person once. Don't collect contacts, swap in another
reviewer quietly or pass evidence to a new person.

**Before the reviewer sees any evidence,** record their ties to the work: shared
authorship (including on other projects), team or close ties, who chose or pays
them, and any payment that depends on the outcome. A mentor can give a
**partner review** or step aside. Calling a role independent doesn't make it so,
and "no ties declared" isn't enough to show independence. Follow the
[independence rule](../references/claims.md#separate-claim-type-support-and-review-provenance).

**Get the custodian's permission for the transfer.** The person who holds the
evidence must approve the exact material, the recipient, the purpose, the
audience, any service or model that processes it, and how long it is kept.
Agreement to an earlier conversation doesn't cover an expert or a new provider.
Send the smallest packet that answers the question: a summary, a narrower scope
or nothing. Never give project-wide access for one review. Keep real packets out
of this repository, and don't press for sensitive details to fill a gap.

## 3. Run the review

Once the reviewer has accepted and permissions are in place, adapt this brief:

```text
Examine [exact claim/report version] against [exact permitted evidence versions]
to inform [decision], within [accepted scope and audience/use limits].
Do not aim to confirm the builder's desired verdict or award verified status.

Ask the reviewer to examine definitions, what the packet actually supports,
contrary/missing evidence, other contributors and plausible explanations.
Keep reported experience, observed outcome and causal attribution distinct.
Mark inaccessible evidence as uninspected; do not treat it as a negative result.
Seek only justified, authorised clarification; stopping or narrowing is valid.

AI may structure questions or draft a recap, not own the substantive judgement.
Ask the reviewer to author or explicitly adopt the exact finding attributed to
them, including its reasoning, limits, date, versions and permitted uses.
An unadopted draft, closed session or silence is not a submitted review.
```

**If you use Harmonica,** run one standalone session by hand, without chains.
Follow the [setup checks](beneficiary-accounts.md#if-using-harmonica): check who
can see host, editor and results views, what the session inherits from its
project, its attached sources, its participant links and its tools. Host-only
results with cross-pollination and widgets off are sensible settings. They don't
make a session private or anonymous. Don't seed it with other reviewers' verdicts
or the project's conclusions. Read the generated guide and summary instructions,
since prompts don't enforce permissions. If you can't confirm the agreed access,
use documents instead or don't send the evidence. None of these settings were
tested live.

## 4. Record the finding

Use the existing claim or report record. Don't create a badge.

```text
Route: solicited review | existing evaluation reference
Target: exact claim/report and evidence versions, or explicit source/target gaps
Reviewer: actual chosen identity; competence and interests/basis or unknowns
Independence: recorded basis | partner review | unknown
Date/method: actual precision; material AI assistance and limits if any
Examined / not examined: actual sources, versions, access and inspection limits
Finding: support assessment and reasoning within the question actually assessed
Authorship/adoption: reviewer-authored or exact text explicitly adopted;
  otherwise unsubmitted AI/curator draft, not a reviewer finding
Permitted uses/audiences and correction/challenge route:
Review status / evidence-use limits / later claim-support reassessment:
```

For an existing evaluation, keep its original authorship. Citing it doesn't mean
the reviewer has adopted anything new. Reviewers needn't be named publicly, and
restricted details stay out of the record.

An expert's view has limits. It doesn't verify every account, remove selection
bias or make a sample representative. Affected people's own accounts keep their
meaning, and an expert's judgement doesn't speak for them.

**Statuses** are dated notes in Markdown. No software enforces them.

- **Request:** Drafted, then Sent (only once outreach is authorised), then
  Accepted, Declined or Expired. The requester can also withdraw. A decline or
  expiry stays private and implies nothing about the work.
- **Review:** In progress, then Submitted. Submitted means the reviewer wrote or
  adopted the exact text, within the accepted scope and with interests recorded.
  "Existing evaluation referenced" is its own route.
- **Versions:** Prior version, Evidence changed and Corrected all keep the exact
  target. A finding about version 2 never carries over to version 3 on its own.
- **Withdrawal:** "Review withdrawn" is the reviewer taking back their statement.
  "Evidence use changed" is the custodian changing permissions. Neither shows the
  claim is false. Reassess what support remains. "Not assessed: evidence
  unavailable" is a gap. Evidence too thin for stronger wording doesn't show the
  outcome didn't happen.

## 5. Corrections, challenges and public use

**Corrections:** only the reviewer corrects or withdraws their finding. A report
author can't rewrite it into an endorsement. If evidence permissions change, stop
the affected uses while you check, then qualify or drop the claims that depend on
them. Correct the copies you control. You can't recall conversations, provider
logs or exports, so don't promise to.

**Challenges** need a safe route and a precise target, kind and remedy. Keep the
challenge, and who raised it, in a separate private note for the person handling
it. A handler with no conflict, other than the original reviewer, may coordinate
a response. None is appointed here. If there is no safe route, or the agreed
effort runs out, leave the challenge unresolved. Show "challenged, unresolved"
only where it is safe, and qualify or drop the public claims that depend on it
without publishing the allegation or exposing who raised it. Time passing settles
nothing.

**Public use:** quoting a review, using it in fundraising or publishing it each
need their own check of the exact text, destination, permissions and
qualifications. A session export isn't a cleared public report.

## Limits

This guide authorises no contact, evidence transfer, real review, funding
decision or resource creation. Mentoring, expert matching and tracking a project
over time are separate scopes.
