<p align="center"><img src="build/icon.png" width="128" alt="Edited It icon"></p>

<h1 align="center">Edited It</h1>

<p align="center">A simple, friendly video editor for Mac, Windows and Linux.<br>Trim, cut, add music and sound effects, text, captions, transitions and effects, then export.</p>

<p align="center"><a href="../../releases/latest"><b>⬇ Download the latest version</b></a></p>

![Edited It](docs/screenshot.png)

## Features

- **Timeline editing:** drag clips onto track lines, trim either end, split, cut out a section, and move or trim frame by frame. Shift-drag selects several clips to move them together.
- **Overlays:** picture-in-picture videos and photos you can move, resize, rotate, crop and round off.
- **Sound:** music and sound-effect lines, volume and fades per clip and per track, and a personal sound-effects folder. Sound effects stay locked to the moment of video they're placed on.
- **Text and watermarks:** title styles, fonts, colors and backgrounds, plus a text or logo watermark over the whole video.
- **Captions:** generate them automatically with on-device speech recognition (nothing is uploaded, works offline), add them by hand, or import an `.srt` file. Then edit, style and move them.
- **Effects:** 23 transitions, zoom and pan moves with a chosen focus point, fun effects (shake, glitch, VHS and more), and color filters with grading sliders.
- **Photos and freeze frames:** set exactly how long each photo or paused frame stays on screen.
- **Export:** MP4 or WebM at 720p or 1080p.
- **Your look:** Default, Dark or Light theme, or your own background and highlight colors.

## Install

Go to the [latest release](../../releases/latest) and download the file for your computer.

These builds aren't code-signed (signing costs money every year), so your computer will warn you the first time you open the app. That's expected.

### Mac

1. Download the right file:
   - **Apple chip (M1 or newer):** `Edited-It-…-mac-arm64.dmg`
   - **Intel chip:** `Edited-It-…-mac-x64.dmg`
   - Not sure? Click the Apple menu → **About This Mac** and look at "Chip" or "Processor".
2. Open the `.dmg` and drag **Edited It** into **Applications**.
3. The first time, **right-click** Edited It in Applications and choose **Open**, then click **Open** again. After that it opens normally.
   - If macOS says the app **"is damaged and can't be opened"**, open the Terminal app, paste this line, press Return, then open the app again:
     ```
     xattr -cr "/Applications/Edited It.app"
     ```
   - On newer macOS versions you may instead need **System Settings → Privacy & Security**, scroll down, and click **Open Anyway** next to Edited It.

### Windows

1. Download `Edited-It-…-windows-setup.exe` and run it.
2. If you see **"Windows protected your PC"**, click **More info**, then **Run anyway**.
3. Follow the installer. Edited It is added to the Start menu and your desktop.

### Linux (64-bit)

**Ubuntu, Debian, Mint, Pop!_OS:** download `Edited-It-…-linux-amd64.deb`, then double-click it or run:

```bash
sudo apt install ./Edited-It-*-linux-amd64.deb
```

Edited It then appears in your app menu.

**Any other distro:** download `Edited-It-…-linux-x86_64.AppImage`, then:

```bash
chmod +x Edited-It-*-linux-x86_64.AppImage
./Edited-It-*-linux-x86_64.AppImage
```

If the AppImage says it can't find `libfuse.so.2`, install FUSE 2 (`sudo apt install libfuse2t64` on Ubuntu 24.04 or newer, `sudo apt install libfuse2` on older versions).

To uninstall, use **Settings → Apps** on Windows, `sudo apt remove edited-it` for the .deb on Linux (or just delete the AppImage), or drag the app from Applications to the Trash on Mac.

## Good to know

- **Saving work:** your project saves itself as you edit (look for **Saved** next to the project name) and reopens where you left off. The app keeps its own copy of your media, so moving or deleting the original files is fine. **File → New project** starts fresh.
- **Speed:** select a video, overlay, music or sound-effect clip and open **Clip → Speed** for 0.25× to 4× presets, or any speed from 0.1× to 8×. Voices keep their normal pitch unless you turn that off.
- **Two captions at once:** select captions and choose **Edit → Captions track** to put them on their own line. Each line shows on the video at the same time.
- **Auto-captions** run on your own computer with the open-source [Whisper](https://github.com/openai/whisper) speech model (base size), so nothing is uploaded and they work offline. A minute of video usually takes well under a minute. Accuracy is good for clear speech; fix any misheard words in **Captions** afterwards.
- **Exports** run in real time: a 2-minute video takes about 2 minutes. Keep the window open until it finishes. You can export at 720p up to 4K (2160p) when your computer supports it, and split the video into story-length parts for Instagram, Facebook, Snapchat or WhatsApp (60s each) or any length you choose.
- **Video formats:** MP4 (H.264), WebM and most MOV files open fine. Some iPhone videos recorded in HEVC may not import on Windows.

## Build it yourself

You need [Node.js](https://nodejs.org) 20 or newer.

```bash
git clone https://github.com/Spratticus00/Edited-It.git
cd Edited-It
npm install
npm run assets   # downloads the bundled fonts and speech model
npm start          # run the app
npm run dist:mac   # build the Mac installer (on a Mac)
npm run dist:win   # build the Windows installer (on Windows)
```

The whole editor is one file, `app/index.html`. `main.js` opens it in a desktop window.

## Releasing a new version

1. Change `"version"` in `package.json` (for example to `1.1.0`).
2. Commit and push to `main`.
3. GitHub Actions builds the Mac and Windows installers (about 10 minutes) and publishes them as release **v1.1.0**.

Pushes that don't change the version still build the installers (you'll find them under the run in the Actions tab), but they don't create a release.

## License

[MIT](LICENSE). Free to use, change and share.
