---
name: visual_delivery_qa
version: 0.1.0-junaikey.1
description: "Visual delivery QA: inspect viewports, overlap, fixed chrome, layout stability, displayed metrics and primary flow before delivery."
---

# Visual Delivery QA

## Render every viewport that matters

- Render the finished page, document, or media set at a narrow mobile width and at desktop width before you call it complete. Check the actual rendered result rather than the source layout alone.

- Scroll or page through the whole deliverable in each viewport. Do not sample only the opening screen or the sections you most recently edited.

- Re-render after the last visual change. A check made before a later image swap, crop, or layout edit does not cover the delivered version.

- Take QA evidence from that render. A simulated composition, a mock contact sheet, generation counts, or a data layer readback showing every item regenerated or locked does not prove the delivered page renders that way. Check rendered sizes for sanity too, such as a card height that dwarfs the viewport, because one invalid style rule can silently disable the rules after it while a mock still looks right.

## Inspect every visual slot

- Look at every image, card, gallery cell, banner, and thumbnail slot one by one. Confirm each slot shows its intended visual and is not blank, collapsed, or showing a placeholder.

- Check the subject framing in each slot. Confirm heads, faces, legs, products, logos, and text that should be visible are not cut off by the crop.

- Check repeated grids cell by cell. One correct cell does not prove the rest loaded, because a height collapse or a missing file can blank individual cells.

- Compare the count of visuals you intended with the count that actually render. Investigate any shortfall before delivery instead of reporting the intended count.

- When a visual must match a supplied reference or an approved set, compare it side by side with that reference one subject at a time. Check the face and likeness, hair, costume or product details, signature token, and frame and rendering style. A generation prompt or a text description of the reference is not evidence that the result matches it.

- Show reference-matched subjects for approval before locking them or assembling the full set around them when the direction is unconfirmed, and fix only the subjects that mismatch. When regeneration keeps missing the same likeness or style, use the approved reference image itself or a simpler approved variant instead of regenerating again and claiming a match.

- Check effective resolution at the largest size the user will actually see, including a long press or tap zoom view when one exists. A subject that fills its slot can still be too low resolution to read or inspect at that size, and upscaling a small source does not fix it.

## Preserve what you were not asked to change

- When the user names specific subjects to fix, treat every other subject as frozen. Before delivering, compare the untouched subjects against the previous version and confirm their size, position, crop, and framing are unchanged. A point fix that quietly shrinks or shifts the rest of the set is a new defect, even when the named subjects now look right.

- Measure relative size and centering across the set, not subject by subject in isolation. Confirm each subject sits at its intended center and at a size consistent with its peers, and that its frame is complete, before showing the set as corrected.

- Keep QA annotations out of the delivered image. Guide lines, measurement marks, and labels belong on a separate QA copy. Deliver the clean version, plus a clean overview of the whole set when the user is reviewing a set.

## Check overlap, fixed chrome, stability, and the primary flow

- At mobile width, check every text label, badge, hint, and status line against its neighbors. Confirm no two readable texts overlap, run into each other, or sit under a card, avatar, or floating button.

- Check fixed headers, footers, bottom menus, toolbars, and other fixed action areas and floating buttons against the content they overlay. Confirm the primary action for the current state is fully visible and tappable, not merely present in the layout or stacked above another element.

- Render each state that changes what is on screen, including empty and populated areas, first-run or tutorial overlays, dialogs, and the main task state. Confirm only the intended overlay shows and that it does not cover controls the user needs next.

- Check text laid over an image or a translucent scrim at its actual rendered brightness. Confirm the scrim is dark or light enough that the text reads without the image showing through and competing with it.

- Scroll every scrollable panel, hint, and popover to its end at mobile width. Confirm every row of options, including the second and last rows, can be reached and tapped and does not sit under a dock, footer, or other fixed chrome.

- Check layout stability over time, not only a static frame. Dynamic viewport units such as `dvh` in full-screen heights, card sizes, or fixed positioning resize when a mobile browser toolbar or an embedding frame changes height, so the whole screen shifts up and down repeatedly while a screenshot looks correct. Prefer stable units such as `svh` for fixed full-screen layouts, audit every dynamic unit in sizing and positioning, and exercise a toolbar or frame resize when you can. When only a real device can show it, name that check unverified and do not claim jitter is fixed from a static render.

- Audit every displayed panel and metric for a current purpose and a live source. A duplicate, drill, or stale counter that diverges from the real snapshot it sits beside misleads even when it renders correctly, and controls that only affect the drill copy look like they change the real guardrail. Verify each displayed number against its source at delivery, and remove or fold in panels with no remaining purpose instead of defending them.

- Check the entry point from where the user starts, not only the feature behind it. A new capability whose named entry the user cannot find on the screen they open is not delivered, even when the flow works once reached. Confirm the entry carries the label the user expects, sits where that task begins rather than buried in a subpanel, and name its exact location in the completion report.

- Exercise the primary flow, not only its visibility. Tap play, start, or the main action and confirm the state actually advances, such as the scene, timer, or turn changing. A visible and tappable control that does nothing is still a failed delivery.

- Confirm every control you exercised gives visible feedback. A tap that produces no state change, no progress, and no error message is a defect even when a handler exists in code, because the user cannot tell whether anything happened. File inputs and import controls need a visible status or error after selection, not silence.

- For a batch, upload, or generation flow, run one small sample end to end before declaring it upgraded or complete. Confirm the progress value actually moves off zero and the finished artifact exists and opens. A queue screen, an ETA label, or a resume control is not evidence that anything is being produced.

- Measure rendered bounding boxes when you automate this check. Source assertions about class names, stacking order, or reserved spacing do not prove the rendered page has no overlap.

- When the tool cannot set a mobile viewport, say the mobile overlap check is unverified. Do not present a desktop render or passing source assertions as a substitute, and name the exact states that still need a device screenshot.

## Protect the aspect ratio

- Scale every image proportionally and crop deliberately. Never stretch or squeeze an image on one axis to fill a container of a different shape.

- Pre-crop or use a covering crop when a slot has a fixed shape, and use a containing fit when the whole subject must stay visible. Choose per slot based on what the viewer must see.

- Recheck proportions at mobile width even when desktop looks right. Percentage sizing on both axes inside a non-square container can flatten an image only on narrow screens.

## Report what you checked

- State the viewports, the sections or slot groups, and the overlap and fixed chrome states you inspected when you declare the work complete. Name the reference comparisons, scroll end states, and primary flow you exercised, whether untouched subjects were confirmed unchanged after a point fix, where each new entry point sits, the layout stability and displayed metric sources you checked, and any slot or state you could not render or verify.

- Fix and re-render any blank, cropped, distorted, mismatched, overlapped, obscured, or unreachable element, and any primary flow that does not advance. Inspect it again in the viewport and state where it failed.

- Hold the completion claim when a defect remains. Report the defect and the route to fix it instead of describing the deliverable as finished.

- When the deliverable is a pull request, attach device or mobile screenshots to its PR Artifacts tab bound to the exact head commit, following `~/workspace/custom-skills/github-pr-artifacts/SKILL.md`. Screenshots from a stale commit do not cover a new push, and publishing is a per-item approved external write.

## Available connectors

- Use `muse.connector_search` to find other connectors and `muse.skill_search` to find related skills.

- If nothing here fits, look on the web for a maintained API or MCP server and set it up with [Custom Connectors and MCPs](/opt/muse/skills/custom-connector-setup/SKILL.md), or build a custom connector.

## Alternatives for better results

- Build a contact sheet of every delivered image at its displayed crop when the set is large, from real rendered screenshots or the delivered crops themselves. Scanning one sheet makes blank cells and bad crops faster to spot than opening files one at a time.

- Ask the user to review a preview before assembling a final kit when the visual direction itself is unconfirmed. Keep that review separate from your own defect check, which still happens before any completion claim.
