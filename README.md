# Florr.io Compass Line Drawer

A userscript for drawing lines on map based on compass direction.

## How to install

- Install [Tampermonkey](https://chromewebstore.google.com/detail/tampermonkey/dhdgffkkebhmkfjojejmpbldmpobfkfo?hl=en) from the Chrome Web Store.
- Enable Developer Mode if necessary.
- Create a new userscript.
- Paste ```userscripts/index.js``` into the new userscript.
- Reload Florr.io.

## Notes (ignore these for now)

- Florr.io frequently updates it's WebAssembly, so the ```PLAYER_COORD_ADDRESS``` pointer will need to be updated every time.
- I'm gonna maintain this for as long as I play, but I don't see this being updated in a few years.
- To find the new ```PLAYER_COORD_ADDRESS```, log the x/y coordinates and search linear memory for that. It comes in (x, y), where both are integers so the y address has a +4 offset relative to the x address. Use the x address for ```PLAYER_COORD_ADDRESS```.