# Duskgrass

[![Indexed on TensorBlock MCP Index](https://mcp-index.tensorblock.co/v1/servers/github-duskgrass-duskgrass-8c726408/badge.svg)](https://www.tensorblock.co/mcp/servers/github-duskgrass-duskgrass-8c726408)

## See what changed on your PC, and put it back

Something is different and you don't know what. Duskgrass looks over your settings, what starts with Windows, programs, drivers, Windows itself, the default printer and sound devices, and DNS. It shows what differs and between which times, and puts a thing back where Windows allows it. Where it can't, it says so. It starts noting from the day you install it.

![The Go back page: a changed default printer with a button to put it back, above a changed DNS address and a new startup program](docs/media/changed.jpg)

**[Try it in your browser](https://duskgrass.github.io/duskgrass/try/)** (made-up data, nothing to install) · **[Get the beta](../../releases)** for Windows 11 · [Watch the film, 24 seconds](docs/media/film.mp4) · [How it works](docs/HOW-IT-WORKS.md)

Free and open source (MIT). No account needed.

![A lost-property flyer taped to red grass: Lost, one evening](docs/media/lost.jpg)

**Lost: one evening. Last seen between forty open windows.** Finish something and a flower grows.

Duskgrass is one screen for your day, your files, your programs, your games and your machine, with a field of red grass behind it. It runs as a program on top of Windows and does not replace it. The longer aim is one OS over Windows, where your software runs and the AI you choose plugs in.

It is early, built by one person with AI, and much of it has not been proven yet. Every picture here is drawn with made-up data.

## A year of it

![A year in Duskgrass: every day a blade of grass, everything finished a flower](docs/media/year.gif)

Every day is a blade of grass. Everything you finish is a flower. None of them wilt for a quiet day.

## One box, and it shows you first

Ask for your downloads to be put away. You see the list before anything moves, and one Undo brings it back.

![A list of files and where each would go, before anything moves](docs/media/put-away.jpg)

## What works

**Tested** means passed on a simulated Windows 11: a virtual machine with one 1280x800 screen, an administrator account, no graphics card, sound or internet, and stand-ins for every AI. Not every check was run again on the newest build, and none of this is a test on a PC like yours. **Built** means written and checked by automatic tests, but not tried there, or only partly.

| | State |
|---|---|
| Install, update and remove | Tested |
| A build that breaks gives way to the last good one | Tested |
| The first screen, the bar, the Windows key, and starting at sign-in | Tested |
| Put your downloads away: see the list, say yes, undo | Tested |
| Undo a rename, move, delete or edit, also after a restart | Tested |
| What changed on this PC, and putting back DNS, printer, adverts, taskbar and startup settings | Tested |
| Mouse speed, light or dark and time zone by asking, with Undo | Tested |
| Switch off parts of Windows you do not need, and switch them back | Tested |
| A map of your PC and of everything on it, rules, lists and reminders | Tested |
| Screenshots, copying words from the screen, a colour picker, a shortcut wheel | Tested |
| An outside AI agent is asked in first, stopped when it loops, and logged | Tested with a stand-in |
| One box that opens programs, files and games | Built; tested with made-up games |
| Every day a blade of grass, everything finished a flower, kept for a year on your PC | Built |
| Undo for a whole multi-step request | Built |
| Questions answered by an AI on your PC (Ollama), or by Claude | Built; no real AI tried there |
| A browser with ad blocking, which an AI can read and use after your yes | Built |
| Notes, downloads, file conversion and PDF tools | Built |
| Read your Google, Outlook or iCloud calendar, without writing to it | Built |
| A world map of news and official alerts | Built; only its offline state tried there |
| Your accounts, which are known to have leaked, and how to leave them | Built |
| Dictation on your PC | Built; never tried with a microphone |
| Sound, Bluetooth, Wi-Fi and lights | Built; never tried |
| Send files to a phone or another PC, backups and photos on a server of your own, Google Drive | Built; never tried |
| Linux apps, Android apps and your phone's screen | Built in part; never tried |
| Running without Windows underneath | A someday wish, not being worked on |

Mac and iPhone apps have no route, and none is planned.

Not tried at all: real games and anti-cheat, a standard (non-administrator) account, other display languages, display scaling, more than one screen, and Windows 10.

## Known faults

- It can open as a plain window without its bar, and Escape then closes it. This was seen on one PC on 26 December and is not confirmed for 0.6.0.
- The ask box can still make a small change without asking first. In its last test on fresh made-up requests, 2 of 20 changes nobody wanted ran anyway. None of them deleted, sent, bought or installed anything, or changed security.
- "Switch to light mode" and "set my time zone to London" ask first and say "It was not clear that you asked for this", though you did.
- Asking to open a program a minute after removing it can open nothing and still be recorded as done.
- On a web page, a button in another language with no telling address can be pressed by an AI without the question.
- "What changed" can miss things. In one earlier test run it missed a changed default printer, DNS address and program update. An automatic check for those passes now.
- Much of the design is rough. The Windows key and Win+X menus, the wheel, the shortcuts and the This PC page are cluttered or hard to learn, the Windows key opens the home screen, some settings pages first show an old look, and some settings open in Windows' own Settings.
- It is not code signed, so Windows warns the first time.

| | |
|---|---|
| ![Ask your notes](screenshots/2-ask.jpg) | ![One box](screenshots/3-find.jpg) |
| ![This PC](screenshots/5-this-pc.jpg) | ![The evening](screenshots/6-evening.jpg) |

## Plug an AI in

Any agent that speaks the Model Context Protocol can use Duskgrass's actions. With Claude Code:

    claude mcp add duskgrass -- <full path>\Duskgrass.exe --mcp="Claude Code"

Other agents take the same command and argument in their own settings.

- The first time an AI does anything, you are asked to let it in. The yes lasts one hour, then Duskgrass asks again. Settings > AI access has a Stop.
- Removing, installing, restarting, web searches, the microphone, Bluetooth, sleep and closing a program ask every time.
- What is waiting for you, and file names, go only after you see those lines and agree. Notes never go.
- Nothing runs while a game has the screen or details are hidden.

## Privacy

Duskgrass serves its screen to this PC only. A local AI through Ollama is optional. A cloud AI you connect sees only what the rules above allow, under that company's terms and your own account.

## This is a beta

Duskgrass was made on one PC. On another, expect this:

- The home screen's areas (Business, Personal, Server, Your network) are fixed.
- Cloud files and notes expect Google Drive.
- It speaks English.

## Install

Download `Duskgrass-Setup.exe` from [Releases](../../releases), open it and say yes. It installs for your account only, with no administrator rights, and needs the WebView2 runtime that Windows 11 has. The build is not code signed yet, so Windows SmartScreen will warn you: choose More info, then Run anyway, if you trust it. Each release lists the file's SHA-256.

To build it yourself instead, with the Go version named in `go.mod` or later:

    go build -trimpath -ldflags "-H windowsgui" -o Duskgrass.exe .
    .\Duskgrass.exe --install

Dictation's speech engine is built first, on Linux or in WSL, with `sh hear/build.sh`. Without it everything else works.

A released build looks once a day for a newer version by asking GitHub for the list of releases. It sends nothing about your PC, and it downloads nothing by itself. Settings, New versions, switches it off. A build you make yourself never looks.

## Remove it

Remove it from Installed apps, or run `Duskgrass.exe --uninstall`. Removing it first puts back every part of Windows you switched off in it.

## Tell me where it breaks

A report from a real PC is the most useful thing you can send. [Say what happened in the welcome thread](../../discussions/6), or [report a bug](../../issues/new/choose). To write code, pick a [first task](docs/STARTER-TASKS.md). To hear about the next build, press Watch, then Custom, then Releases.

## More

[How it works](docs/HOW-IT-WORKS.md) · [The AI in it](docs/AI.md) · [Privacy](PRIVACY.md) · [How a release is made](docs/RELEASING.md) · [Contributing](CONTRIBUTING.md) · [Licence](LICENSE) (MIT) · [Third-party notices](THIRD-PARTY-NOTICES.md)
