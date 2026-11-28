---
title: Label it or lose it: India's new rules for AI-generated content
subtitle: Amendments to the IT Rules, in force from 20 February 2026, require platforms to label "synthetically generated information" and act faster on deepfakes. What changes.
date: 2026-02-12
topic: Security
cover: /img/blog/sgi.jpg
coverAlt: A dimly lit editing suite with monitors, speakers and a large mixing console
---

On **10 February 2026**, India's IT ministry notified the **Information Technology (Intermediary Guidelines and Digital Media Ethics Code) Amendment Rules, 2026**. They came into force on **20 February**, and they are India's first detailed rules aimed squarely at AI-generated media.

## A new legal term: synthetically generated information

The amendment defines **synthetically generated information (SGI)**: audio, images and video created or altered by computer so that they appear real. One notable gap: **text-only content is excluded**, so AI-written posts and articles fall outside the definition.

## What platforms must now do

- **Label synthetic media prominently.** AI-generated images, video and audio must carry a clear label identifying them as synthetic.
- **Ask, and verify.** Services that let users create or modify such content must obtain a **declaration** from the user on whether content is synthetic, and deploy **technical measures** to check those declarations.
- **Embed provenance.** Coverage of the rules describes permanent metadata that identifies content as synthetic and can't be stripped out.
- **Act faster.** Takedown timelines for unlawful synthetic content are shorter, and platforms must act quickly once they become aware of a violation.
- **Keep safe harbour by complying.** Removing such content in line with the rules does not cost platforms their legal protection.

Large social media platforms carry extra obligations, and reports said the government allowed time for integrating labelling technology.

## Why now

Deepfakes have moved from novelty to everyday harm: fake videos of public figures, voice-cloned scam calls, and non-consensual imagery, the issue at the heart of January's notice to X over Grok. Labelling won't stop every misuse, but it gives users a fighting chance to know what they are looking at, and gives regulators a clear standard to enforce.

## What builders should do

1. **Label at the source.** If your product generates or edits images, audio or video, add visible labels and embedded provenance metadata (open standards such as C2PA content credentials help).
2. **Add a declaration step** for uploads where users may have used AI tools.
3. **Preserve metadata** through your upload and processing pipeline; many systems strip it by accident.
4. **Prepare a fast takedown process**, with clear ownership and response targets.
5. **Mind the text gap.** Text isn't covered yet, but disclosing AI-written content is still good practice, and rules tend to widen over time.

## Sources

- [Govt tightens rules on AI-generated content, mandates labels and faster takedowns](https://www.businesstoday.in/technology/story/govt-tightens-rules-on-ai-generated-content-mandates-labels-and-faster-takedowns-515505-2026-02-10) – Business Today
- [Centre amends IT Rules to regulate AI-generated content; takedown timelines reduced](https://www.barandbench.com/news/law-policy/centre-amends-it-rules-to-regulate-ai-generated-content-takedown-timelines-reduced) – Bar & Bench
- [Deepfakes, disclosure and due diligence: unpacking India's SGI amendments](https://www.nishithdesai.com/research-and-articles/hotline/technology-law-analysis/deepfakes-disclosure-and-due-diligence-unpacking-indias-sgi-amendments-15532) – Nishith Desai Associates

*Cover photo: [STEP studio pict1](https://commons.wikimedia.org/wiki/File:STEP_studio_pict1.JPG) by Autobahn Two, [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0), via Wikimedia Commons. Cropped to 16:9.*
