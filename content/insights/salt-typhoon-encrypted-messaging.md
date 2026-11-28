---
title: When the phone network itself is hacked: lessons from Salt Typhoon
subtitle: US officials told people to switch to end-to-end encrypted apps after a deep breach of telecom carriers. The advice applies far beyond America.
date: 2024-12-18
topic: Security
cover: /img/blog/salt.jpg
coverAlt: Mobile network antennas mounted on top of a tower against a blue sky
---

In early December 2024, US officials did something unusual. On a press call on 3 December, the FBI and the US cybersecurity agency CISA advised Americans to use **end-to-end encrypted messaging and calls** wherever they could.

The reason was a hacking campaign known as **Salt Typhoon**. Since October, reports had said the group, which US officials link to China, had got deep inside the networks of several large US telecom carriers, including AT&T, Verizon and Lumen. In a smaller number of cases, the attackers used that access to intercept calls and messages of specific targets, including government officials and politicians. China has denied involvement, and officials said the full scale was still unknown.

## Why this one is different

Most security advice assumes the network is a neutral pipe and the danger sits at either end: a phishing link, a weak password, an infected phone. Salt Typhoon flipped that. When the carrier's own systems are compromised, anything sent **in plain text** across them can be read: ordinary SMS, unencrypted calls, and data from apps that don't encrypt properly.

As CISA's Jeff Greene put it, encryption is your friend. If the content is encrypted end to end, an attacker who intercepts it still can't read it.

## What the advice means in practice

- **Prefer apps with end-to-end encryption** for sensitive conversations. Signal and WhatsApp were named as examples. Classic SMS is not end-to-end encrypted.
- **Watch the cross-platform gap.** Messages between iPhone and Android phones over the default texting apps were not end-to-end encrypted at the time; CISA recommended an encrypted app that works on both.
- **Don't rely on SMS for one-time passwords** where an app-based authenticator or passkey is available.
- **Turn on automatic updates** for phones and apps.

## For companies building products

If your product sends codes, alerts or personal data by SMS, Salt Typhoon is a reminder that the channel may be readable by someone you never planned for. Encrypt data in transit and at rest, minimise what goes into notifications, and offer stronger sign-in options than SMS codes.

The uncomfortable lesson is that "the network" is not one trusted thing. Design as if any hop in the middle could be listening.

## Sources

- [FBI recommends encrypted messaging apps to combat Chinese hackers](https://techcrunch.com/2024/12/04/fbi-recommends-encrypted-messaging-apps-combat-chinese-hackers/) – TechCrunch
- [Text-messaging security after the Salt Typhoon hacks (report)](https://www.npr.org/2024/12/17/nx-s1-5223490/text-messaging-security-fbi-chinese-hackers-security-encryption) – NPR

*Cover photo: [Margaret Island. Water Tower, detail. Telecommunication devices. - Jászberény, Hungary](https://commons.wikimedia.org/wiki/File:Margaret_Island._Water_Tower,_detail._Telecommunication_devices._-_J%C3%A1szber%C3%A9ny,_Hungary.JPG) by Globetrotter19, [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0), via Wikimedia Commons. Cropped to 16:9.*
