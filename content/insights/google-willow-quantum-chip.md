---
title: Google's Willow chip, explained: why "below threshold" matters
subtitle: Google says its new 105-qubit chip cuts errors as it grows. Here is what that claim means, what it doesn't, and why error correction is the race that counts.
date: 2024-12-12
topic: Frontier tech
cover: /img/blog/willow.jpg
coverAlt: The gold-plated cooling stages of a superconducting quantum computer
---

On 9 December 2024, Google introduced **Willow**, a 105-qubit superconducting quantum chip. Two numbers made the headlines. One is genuinely important; the other is mostly a benchmark.

## The headline that matters: errors went down as the chip grew

Qubits are fragile. Heat, stray signals and tiny material defects flip them, so any useful quantum computer has to correct errors continuously. The standard approach groups many physical qubits into one more reliable **logical qubit**.

The catch has always been that adding more qubits also adds more places for errors to creep in. For error correction to pay off, a system has to cross a threshold: beyond it, bigger codes get *more* reliable, not less.

Google reports that Willow crossed that line. Its team scaled an encoded qubit from a 3×3 grid to 5×5 and then 7×7, and the error rate roughly **halved at each step**. The results were published in *Nature*. In the field this is called operating "below threshold", and Google describes Willow as the most convincing prototype of a scalable logical qubit so far.

Better hardware helped: Google says qubit lifetimes are now close to 100 microseconds, about five times its previous chip.

## The headline that's mostly a benchmark

Google also said Willow finished a *random circuit sampling* task in under five minutes that would take a leading supercomputer around **10 septillion years**. It is a striking number, but random circuit sampling has no known practical use. It measures how far a quantum chip is from classical simulation, and Google itself expects classical methods to keep improving against it.

## What it means for everyone else

- **Useful quantum computing is still years away.** Willow shows a path, not a product. Real applications in chemistry or materials will need many logical qubits with far lower error rates.
- **The race to watch is logical qubits**, not raw qubit counts. A chip with fewer, better-corrected qubits beats a bigger, noisier one.
- **Security planning should not wait.** Today's public-key encryption is expected to fall to a large error-corrected quantum computer. Moving systems to post-quantum cryptography takes years, which is why that migration is already under way.

For builders, the practical takeaway is simple: keep an inventory of where your products rely on RSA and elliptic-curve cryptography, and keep watching error-correction milestones rather than qubit headlines.

## Sources

- [Meet Willow, our state-of-the-art quantum chip](https://blog.google/technology/research/google-willow-quantum-chip/) – Google

*Cover photo: [Quantum Computer with Dispersive Background 2](https://commons.wikimedia.org/wiki/File:Quantum_Computer_with_Dispersive_Background_2.png) by OJB Quantum, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0), via Wikimedia Commons. Cropped to 16:9.*
