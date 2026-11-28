---
title: The day a DNS record took down half the internet: lessons from the AWS outage
subtitle: On 20 October 2025, a fault in one Amazon Web Services region knocked apps from Alexa to Snapchat offline for hours. What went wrong, and how to design for it.
date: 2025-10-23
topic: Web
cover: /img/blog/aws.jpg
coverAlt: An aerial view of large, flat-roofed data-centre buildings
---

For much of 20 October 2025, a surprising number of things simply stopped working. Smart speakers didn't answer, games wouldn't connect, payment and messaging apps failed. Alexa, Snapchat, Fortnite and Venmo were among the services reported offline for hours.

The cause was a failure inside **Amazon Web Services' US-East-1 region** in Northern Virginia, one of the largest and oldest cloud regions in the world.

## What went wrong

According to AWS's own post-incident summary, the trouble began at 11:48 pm Pacific time on 19 October. A latent **race condition** in the automated system that manages DNS records for **DynamoDB**, AWS's database service, left the region's DynamoDB address with an **empty record**. Software trying to reach DynamoDB in US-East-1 simply couldn't find it.

Because many other AWS services depend on DynamoDB internally, the failure cascaded. Errors when launching new virtual machines (EC2) persisted until about 1:50 pm the next afternoon, and some network load balancers had connection problems until around 2 pm. AWS said the event ended at 2:20 pm Pacific time on 20 October.

One detail surprised many teams: even companies that hosted their data in **other regions** were affected, because some background operations still relied on US-East-1.

## Lessons for builders

1. **Know your hidden dependencies.** It's not enough to know which region your app runs in. Map which global services, identity systems and third-party APIs you rely on, and where *they* run.
2. **Design for a region to disappear.** For critical systems, that means data replicated elsewhere and a tested way to fail over. Untested failover is a hope, not a plan.
3. **Degrade gracefully.** If one dependency fails, can the rest of your app keep working, perhaps read-only, from a cache, or with a clear message?
4. **Retry with care.** Thousands of clients retrying at once can stop a recovering service from recovering. Use exponential backoff with jitter.
5. **Have a status page and a plan.** When the cloud fails, customers need honest updates from you, not silence.

## The bigger point

The cloud is extraordinarily reliable most of the time. That is exactly why its rare failures are so disruptive: so much depends on so few places. Resilience is a design decision, and it costs money. The right level depends on what an hour of downtime costs your users, but every team should make that decision deliberately rather than discover it on a day like this one.

## Sources

- [Summary of the Amazon DynamoDB service disruption in the Northern Virginia (US-EAST-1) region](https://aws.amazon.com/message/101925/) – Amazon Web Services
- [Amazon outage post-mortem](https://theregister.com/2025/10/23/amazon_outage_postmortem) – The Register

*Cover photo: [Amazon AWS us-west-2 morrow east AZ 01](https://commons.wikimedia.org/wiki/File:Amazon_AWS_us-west-2_morrow_east_AZ_01.jpg) by Tedder, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0), via Wikimedia Commons. Cropped to 16:9.*
