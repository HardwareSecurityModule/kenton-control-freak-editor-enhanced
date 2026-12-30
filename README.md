# Kenton Control Freak Studio Editor Enhanced

A browser editor and MIDI Thru bridge for the 16-slider Kenton Control Freak Studio Edition. Edit programs offline, exchange SysEx with the hardware and route the controller to a synth or sampler.

**[Standalone editor](KentonControlFreakEditor.html)** / [GitHub Releases](https://github.com/HardwareSecurityModule/kenton-control-freak-editor-enhanced/releases)

## Getting started

1. Open **Standalone editor** above, click **Download raw file** and open the saved HTML file in desktop Edge or Chrome. No installation, server or ZIP extraction is needed.
2. Connect Kenton OUT to your interface input and Kenton IN to its output. The physical THRU socket can stay disconnected.
3. Allow MIDI access including SysEx when the page opens. Use **Connect MIDI** to retry. Select **Studio (16 sliders)** and check **From Kenton** and **To Kenton**.
4. Choose a program slot, click **Read Kenton** and **Save .syx** to back it up.
5. Load a profile or edit a control and apply the changes. Check the destination slot again after loading. Exit SYSX RX PROG MAP on the Kenton before writing, as it can override the selected slot.
6. **Write Kenton** overwrites the destination. Wait for the write to finish, then click **Read Kenton** on the same slot to verify the data.

## MIDI Thru

**Thru defaults to on.** Check routing before playing. The editor looks for Express 128 port 8 for the Kenton and AMT8 output 1 for the destination. Avoid routing the destination back to the Kenton or duplicating the route in your DAW.

Select **Thru destination** to route to another instrument. **As received** preserves channels. Selecting channel 1–16 remaps channel messages such as notes and CCs. SysEx keeps its original addressing. Kenton program transfers stay in the editor.

## Included profiles

Select a manufacturer and profile, then **Load profile**. The interface can follow the profile or use a fixed colour scheme. Both profiles also ship as raw SysEx and Standard MIDI files.

| Profile | Slot | Files |
| --- | --- | --- |
| Akai S1000 Enhanced | 0 | [SysEx](assets/profiles/Akai/S1K-Enhanced.syx) / [MIDI](assets/profiles/Akai/S1K-Enhanced.mid) |
| Korg DW-8000 Play (channel 2) | 1 | [SysEx](assets/profiles/Korg/DW8000-Play.syx) / [MIDI](assets/profiles/Korg/DW8000-Play.mid) |

See the [control guide](docs/CONTROLS.md) for slider assignments and MIDI channels.

## Community profiles

Download and extract the [Kenton community profiles](https://kentonuk.com/support/control-freak-profiles/) separately. Choose **Open folder** to search the extracted files or **Open file** for a single program. Single-control files and bulk dumps are unsupported.

For the optional library builder, choose **Code > Download ZIP** and extract the source folder. To keep the profiles in the manufacturer dropdown between sessions, use Node.js 22 or newer from the extracted editor directory and run `node scripts/build-library.js "path/to/extracted/profiles"`. Choose the folder containing the manufacturer folders. Open the generated **local.html** alongside **catalogue.local.js**. Both generated files are ignored by Git. Rebuild after updating the editor or changing your collection.

## Development

Edit `src/editor.html.in`, the JavaScript and the CSS in `src/`. Run `node scripts/build-standalone.js` to regenerate the standalone HTML in the repository root, the original download location and `dist/`. Test the bundle with `node tests/test-browser.js --standalone` on Windows. Add `--chrome` to use Chrome instead of Edge.

Adding a new release notes file such as `docs/releases/v1.0.1.md` in a commit on main triggers publication of that version through GitHub Actions.

Run `node tests/test.js` for profile exports, SysEx validation, channel routing and paired reads. Run `node tests/test-browser.js` on Windows with Edge installed in its default location for simulated MIDI and UI tests. Neither test writes to hardware.

The 8-slider compatibility format is separate from Studio format. Paired read is a read-only recovery option for split replies. Use Studio for normal 16-slider transfers.

## Project layout

| Path | Contents |
| --- | --- |
| [KentonControlFreakEditor.html](KentonControlFreakEditor.html) | Standalone editor with styles and scripts included |
| [assets/standalone](assets/standalone) | Identical copy for existing download links |
| [assets/profiles](assets/profiles) | MIDI and SysEx programs grouped by manufacturer |
| [docs](docs) | Control reference |
| [scripts](scripts) | Standalone editor and local library builders |
| [src](src) | Editor interface, styles and MIDI implementation |
| [tests](tests) | Program fixtures, routing tests and browser checks |

## Licence

[Apache License 2.0](LICENSE)
