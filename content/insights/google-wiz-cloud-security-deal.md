---
title: Why Google is paying $32 billion for a cloud security company
subtitle: Google's agreement to buy Wiz is its biggest deal ever. It says a lot about where security risk now lives: in sprawling, multi-cloud infrastructure.
date: 2025-03-21
topic: Security
cover: /img/blog/wiz.jpg
coverAlt: A long, brightly lit aisle between rows of white server racks in a data centre
---

On 18 March 2025, Google announced an agreement to acquire **Wiz**, a New York-based cloud security company, for **$32 billion in cash**. It is the largest acquisition in Google's history, and it came less than a year after Wiz had walked away from an earlier, reportedly $23 billion offer to pursue a stock-market listing.

The deal needed regulatory approval, and Bloomberg reported at the time that it was expected to close in 2026.

## What Wiz does

Most companies no longer run their software on one set of servers. They use several cloud providers, hundreds of services and thousands of configurations that change daily. Wiz's products scan that environment and answer a deceptively simple question: **what is exposed, and what actually matters?**

That means spotting misconfigured storage, overly broad access permissions, vulnerable software and secrets left in code, then connecting the dots to show which combination an attacker could really use.

## Why Google wants it

Google framed the deal around two trends of the AI era: **cloud security** and **multi-cloud**. Notably, it promised that Wiz will keep working across all major clouds, including Amazon Web Services, Microsoft Azure and Oracle Cloud, not only Google Cloud.

The logic is straightforward. AI workloads are pushing more data and computing into the cloud, and every new service adds configuration that can go wrong. Security that understands the whole environment, whoever hosts it, has become essential.

## Lessons for smaller teams

You don't need a $32 billion platform to apply the same thinking:

- **Know what you run.** Keep an up-to-date list of cloud accounts, services, databases and storage buckets.
- **Least privilege by default.** Most cloud breaches start with a key or role that could do far more than it needed to.
- **No secrets in code.** Use a secrets manager, and scan repositories for leaked keys.
- **Treat configuration as code.** Infrastructure defined in version-controlled files can be reviewed and checked automatically before it goes live.
- **Prioritise by real exposure.** A critical bug on an internal machine with no route to the internet matters less than a medium one on a public endpoint with admin access.

Big acquisitions follow big problems. This one shows that the hardest security problem for most organisations isn't exotic hacking. It is keeping complex cloud setups simple, visible and correctly configured.

## Sources

- [Google announces agreement to acquire Wiz](https://blog.google/inside-google/company-announcements/google-agreement-acquire-wiz/) – Google
- [Google is buying Wiz for $32B to beef up in cloud security](https://techcrunch.com/2025/03/18/google-is-buying-wiz-for-32b-to-beef-up-in-cloud-security) – TechCrunch

*Cover photo: [Racks Amravati Data Center](https://commons.wikimedia.org/wiki/File:Racks_Amravati_Data_Center.jpg) by PiDatacenters, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0), via Wikimedia Commons. Cropped to 16:9.*
