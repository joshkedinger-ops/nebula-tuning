# Nebula Tuning

**A free Fortnite optimizer for Windows 10 and 11 that shows what it changes, and can undo every tweak.**

[Download for Windows](https://github.com/joshkedinger-ops/nebula-tuning/releases/latest/download/NebulaTuning-Setup.exe) ·
[Website](https://nebula-tuning.netlify.app/) ·
[Online Fortnite ping test](https://joshkedinger-ops.github.io/nebula-tuning/ping-test.html) · [CPU or GPU? Bottleneck test](https://joshkedinger-ops.github.io/nebula-tuning/bottleneck-test.html)

![Nebula's home page with a score, live graphs and one suggested tweak](https://joshkedinger-ops.github.io/nebula-tuning/shots/home.jpg)

## What it does

- **47 tweaks, each explained.** What it changes, how much to expect, and for most of them a link to Microsoft, NVIDIA or Epic. Your original
  value is saved first.
- **Benchmark.** Compares before and after, and says so when the difference is just normal variation.
- **Did it help?** If you want, Nebula measures your real games and compares them before and after a tweak.
- **What held you back.** After a game it shows minute by minute whether the graphics card, the processor or an FPS limit set the pace, and
  what helps against it.
- **Your last game as a picture.** Average FPS, 1% low and the whole game as a graph, ready for Discord. You see it before you share it.
- **Room for Fortnite.** Shows what other apps take from your PC. The ones you pick close when Fortnite starts and open again after the game.
- **Setup codes.** Send your setup to a friend or a new PC as a short text. Only safe tweaks travel, and nothing changes without a yes.
- **Ping Lab.** Tests your router, the way to the server and all 16 Fortnite server cities.
- **Mouse Lab.** Shows how often your mouse really reports its position, up to 8000 Hz.
- **Your own nebula.** Your PC paints the background. Roll until you like one, or type a friend's number to get theirs.
- **Ten popular tweaks we removed**, because they can't help Fortnite.
  [The list, with sources](https://joshkedinger-ops.github.io/nebula-tuning/guides/fortnite-tweaks-that-do-nothing.html).

## What it never does

- It never reads or changes Fortnite's memory, program files or anti-cheat. The only file of the game it changes is the settings file, and
  only for game tweaks you turn on.
- It never turns off Windows Defender, the firewall or Windows Update.
- No account, no ads, no telemetry. [Privacy policy](https://nebula-tuning.netlify.app/privacy.html).

## "Windows protected your PC"

Windows shows this for apps without a paid certificate, and Nebula doesn't have one yet. Click **More info**, then **Run anyway**. If your PC
has Smart App Control switched on, Windows may block the installer completely.

To check that your download is the original, compare its SHA-256 with the one in `latest.json` of the same release:

```powershell
Get-FileHash .\NebulaTuning-Setup.exe
```

## How many FPS does it bring?

It depends on your PC, and we haven't measured an average, so we don't promise a number. Measure it yourself: that is what the Benchmark page
is for.

## Questions and problems

[Open an issue](https://github.com/joshkedinger-ops/nebula-tuning/issues). This repository holds the downloads; the source code isn't public.

Not affiliated with Epic Games. Fortnite is a trademark of Epic Games, Inc.
