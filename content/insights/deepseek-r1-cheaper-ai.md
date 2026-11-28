---
title: DeepSeek R1 and the day AI got cheaper
subtitle: A reasoning model from a Chinese startup wiped hundreds of billions off Nvidia's value in a day. What actually changed, and what it means for teams building with AI.
date: 2025-01-30
topic: AI
cover: /img/blog/deepseek.jpg
coverAlt: A row of data-centre GPU accelerator cards on a white surface
---

On 27 January 2025, a model most people had never heard of a week earlier moved global markets. **DeepSeek-R1**, a reasoning model released by the Chinese startup DeepSeek, triggered a broad sell-off in AI-linked stocks. Nvidia's shares fell by close to 17% in a day, a record single-day loss of roughly $590–600 billion in market value.

## Why investors panicked

R1 performed close to the best reasoning models of the time, yet DeepSeek said it was far cheaper to use. According to the company, using R1 cost **20 to 50 times less** than OpenAI's o1, depending on the task. Reports also suggested it had been trained on less advanced chips and for a fraction of rivals' budgets, though some of those cost claims were disputed.

If strong AI could be built and run that cheaply, investors asked, would the world really need so many of the most expensive GPUs? Nvidia's answer was that running models at scale still needs large amounts of its hardware, and its shares recovered part of the loss later.

## What actually changed

- **Efficiency became a headline feature.** Clever training methods and model design, not only bigger clusters, can close much of the gap.
- **Open weights went mainstream.** R1's weights were released openly, so companies could run it on their own infrastructure instead of only through an API.
- **Prices came under pressure.** A credible, cheap alternative pushes every provider to cut costs.

## What it means for builders

For most product teams, the practical effect is good news: capable models keep getting cheaper, which makes AI features viable in products where they were too expensive a year earlier.

It also raises new questions:

1. **Where does your data go?** A cheap hosted API is only a bargain if its data handling meets your obligations. Self-hosting open weights is one answer.
2. **Can you switch models?** Build with a thin layer between your product and any one model, so you can move when a better or cheaper option appears.
3. **Do you measure quality yourself?** Benchmarks are not your workload. Keep a small set of real test cases and run every candidate model against them.

DeepSeek's moment was less about one company than about a trend: the cost of intelligence is falling fast, and products should be designed to benefit from it.

## Sources

- [Nvidia drops nearly $600B off its market cap amid the rise of DeepSeek](https://techcrunch.com/2025/01/27/nvidia-drops-600bn-off-its-market-cap-amid-the-rise-of-deepseek) – TechCrunch
- [China's DeepSeek causes rout among AI-linked stocks, Nvidia shares tumble](https://www.aljazeera.com/economy/2025/1/27/Chinas-deepseek-causes-rout-among-ai-linked-stocks) – Al Jazeera

*Cover photo: [NVIDIA H100 (极客湾Geekerwan) 011](https://commons.wikimedia.org/wiki/File:NVIDIA_H100_(%E6%9E%81%E5%AE%A2%E6%B9%BEGeekerwan)_011.png) by 极客湾Geekerwan, [CC BY 3.0](https://creativecommons.org/licenses/by/3.0), via Wikimedia Commons. Cropped to 16:9.*
