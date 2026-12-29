# Wick & Void

A space strategy game that runs in a web browser. Lay out a galaxy, lead one of ten peoples, and be holding the Mother Lamp when the war ends.

## Play

Online: https://trunxx0.github.io/Wick-and-Void/

## Read

- [Standing Orders](https://trunxx0.github.io/Wick-and-Void/rules/), the rules
- [The Book of Small Lights](https://trunxx0.github.io/Wick-and-Void/booklet/), the lore
- [Ships of the Ten Fleets](https://trunxx0.github.io/Wick-and-Void/register/), the ships

## Play without a connection

**On a phone or tablet:** open the [website](https://trunxx0.github.io/Wick-and-Void/) and press **Save the game on this device** on the front page. It takes 32 MB. After that the same address opens with no connection, and updates itself when you're online. A downloaded copy of these files won't work on a phone, because phones open one file at a time.

**On a computer:** the button above works too, or choose **Code > Download ZIP**, unzip it and open `index.html` in Chrome, Edge, Firefox or Safari. Keep all the folders next to `index.html`.

Wars against the computer need no connection. A war for two needs the internet to start.

## Play together at one screen

From two to six people can take turns at the same screen, with computers in the other seats. On the front page, press **Set up a shared war**. It works best on a computer or a tablet, and needs no connection.

## Play with someone on another device

You need two phones or computers on the same wifi, each with this version of the game open. Both need the internet for a moment, to find each other. After that, the war goes straight between them.

1. On the first device, choose your people and settings, then **Start a war for two**. It shows a four-letter code.
2. On the second, choose **Join a war**, type the code, and choose a people.
3. Press **Begin** on the first device.

The first device runs the war and keeps the save, so a computer or a plugged-in phone is best. If the second drops out or reloads, it can rejoin with the same code, or a computer can play its seat until it's back. To stop for the day, use **Save and pause** in the menu, then **Continue together** on the front page.

The two devices find each other through the free PeerJS service. No war data is kept there. If the wifi won't let them talk directly, the war is passed along, encrypted, through PeerJS's relay.

## Saves

The solo war in progress, a war for two on the device that started it, the list of past wars and the sound setting are kept by the browser you play in. They stay on that device, and clearing the browser's site data removes them.

## What is in here

- `index.html`, `ui.js`: the screens, battles, sound and war stories
- `engine.js`: the rules and the computer rivals
- `peerjs.min.js`: connects two devices (PeerJS, MIT License)
- `offline.js`, `sw.js`, `game.webmanifest`, `icons`: keep the game on a phone, for playing with no connection
- `art`, `ships`, `real`: engraved and painted pictures
- `sky`: the map: worlds, the galaxy behind them, the Mother Lamp and the hazards
- `rules`: Standing Orders, the rules in full
- `booklet`: The Book of Small Lights
- `register`: Ships of the Ten Fleets
- `fonts`: Barlow, Saira Stencil One and Literata, under the SIL Open Font License
