# Kenton Control Freak Studio Editor Enhanced

A browser editor and MIDI Thru bridge for the 16-slider Kenton Control Freak Studio Edition. Edit programs offline, exchange SysEx with the hardware and route the controller to a synth or sampler.

## Getting started

1. Choose **Code > Download ZIP** on GitHub, extract the entire folder and open **index.html** in desktop Edge or Chrome. No installation is required.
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

### Akai S1000 Enhanced (slot 0)

Requires the Enhanced OS for the additional CC assignments. All sliders span 0–127.

| Slider | Control | CC |
| --- | --- | --- |
| 1 | Cutoff | 74 |
| 2 | ENV2 depth | 75 |
| 3 | Keytrack | 76 |
| 4–7 | Filter attack, decay, sustain, release | 107–110 |
| 8–11 | Amp attack, decay, sustain, release | 102–105 |
| 12 | Out 8 send | 91 |
| 13 | Sample start | 20 |
| 14 | Volume | 7 |
| 15 | Mod wheel | 1 |
| 16 | Glide time | 5 |

### Korg DW-8000 Play (slot 1)

Filter, envelope and delay controls plus 16 waveform buttons. The SysEx messages target MIDI channel 2. Changing the Thru channel does not change that address.

## Community profiles

Download and extract the [Kenton community profiles](https://kentonuk.com/support/control-freak-profiles/) separately. Choose **Open folder** to search the extracted files or **Open file** for a single program. Single-control files and bulk dumps are unsupported.

To keep the profiles in the manufacturer dropdown between sessions, use Node.js 22 or newer from the extracted editor directory and run `node build-library.js "path/to/extracted/profiles"`. Choose the folder containing the manufacturer folders. Open the generated **local.html** alongside **catalogue.local.js**. Both generated files are ignored by Git. Rebuild after updating the editor or changing your collection.

## Development

Run `node test.js` for profile exports, SysEx validation, channel routing and paired reads. Run `node test-browser.js` on Windows with Edge installed in its default location for simulated MIDI and UI tests. Neither test writes to hardware.

The 8-slider compatibility format is separate from Studio format. Paired read is a read-only recovery option for split replies. Use Studio for normal 16-slider transfers.
