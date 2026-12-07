# Publish an impact page on your own site

Someone asks what your work achieved. You want one link you can send them.
Start with what they need to know and what you already have. A paragraph
on an existing page can be enough.

This guide is for publishing on a site you can edit, through the editor
you already use. It needs no ATProto account. If you want a profile linked
to an ATProto identity, with a shared `org.itfti.profile` record other
apps can read, use [app.itfti.org](https://app.itfti.org).

## Find the smallest useful change

- **You already have a public page that answers their question.** Open it
  while signed out. If it is current and the evidence links work for that
  reader, use it as it is.
- **You have a public report, but it’s hard to find or skim.** Add a short
  summary where readers already look for information about the work. Link
  to the report and say what period it covers. Use ordinary text and link
  blocks.
- **You have notes or evidence, but no public report.** Draft a short update
  from what you can share: what you or the team did, what you observed and
  what you still don’t know. Keep the role, period and evidence visible.
  Write a [full report](../assets/report.md) only if readers need more detail.

**Fictional example:** A supporter asks what the Lantern repair guide
achieved. The project page can say: “We handed out 60 guides in 2026 Q3.
12 of 15 readers we asked said the guide helped. We haven't checked whether
more appliances were repaired.” That gives the supporter a useful answer
without turning distribution or feedback into a claim about repairs.

## Prepare and check what readers will see

If you want help from your agent, give it the intended reader, the existing
page or draft, and the material it may use. For example:

> I need one link to send to [reader] about [their question]. Use the page
> and evidence I provide. Tell me if the existing link is enough. Otherwise,
> draft the exact paragraph and links I can paste into my site editor.
> Keep the limits visible. Flag anything I haven't cleared for public
> sharing. Keep the draft private.

If the evidence is private or permission is unclear, keep the draft private
until you know what you can share. For a [portable-records packet](../tools/portable-records/README.md),
make a separate public version and leave out restricted details and links.
The converter preserves supplied content and restrictions. It has no
automatic redaction or public projection.

Review the exact text and links in your page preview. Publish through your
usual site workflow when you approve the result. If you can’t edit the
page, hand the draft to the person who can. Open the final URL while signed
out. Check that it answers the reader’s question and that its links open
without your access. Use that URL when you’re ready to share.

## Keep the link useful

- **Correct or update:** Update the source and the public summary. Use the
  same URL when readers should see the current version. Leave a dated note
  when they need to know what changed or where the new version is.
- **Remove:** Take down the page and any other public files you no longer
  intend to share. Remove links and embedded copies you control. Check the
  old URLs while signed out. Removal can't recall copies other people kept.

## Add an optional card

1. Prepare a local `itf-manifest.json` with your name or project name and
   the report's ID and URL. The generator needs it as input. Link to it on
   your site only if you want to share a reviewed, machine-readable
   [support profile](../references/support-profile-contract.md).
2. Write `itf-badge-input.json` from the approved report. Use the same report
   ID and describe the state and review basis as they are. Follow the
   [card input guide](impact-badge-contract.md#inputs). The card summarises
   the report and links to it. It doesn't verify impact.
3. Generate `itf-card.html` and `itf-card.css` as shown below. Paste the HTML
   into your page or a custom HTML block. Add the stylesheet if your site
   supports it. If you can only add ordinary text and links, use the short
   summary instead.

### Try it with fictional files

From the root of a trusted ItF checkout, run this with Node.js 22 or later:

```sh
work=$(mktemp -d)
node tools/impact-badge/cli.mjs \
  tools/impact-badge/examples/itf-manifest.json \
  tools/impact-badge/examples/itf-badge-input.json \
  --output "$work/card"
```

The [fictional manifest](../tools/impact-badge/examples/itf-manifest.json)
and [card input](../tools/impact-badge/examples/itf-badge-input.json)
use placeholder URLs. For your own page, use your reviewed files in their
place and choose a fresh output folder.

Save this as `index.html` beside the generated `itf-card.css`. Replace the
comment with the contents of `itf-card.html`. Open `index.html` in a browser.

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Impact report</title>
    <link rel="stylesheet" href="itf-card.css">
  </head>
  <body>
    <main>
      <h1>Impact report</h1>
      <!-- Paste itf-card.html here. -->
    </main>
  </body>
</html>
```

If your site uses Astro, see the
[existing Astro instructions](../tools/impact-badge/README.md#add-it-to-a-website).
When the report changes, update the manifest entry and card input, then
regenerate and replace the card. Update the public manifest if you shared it.
