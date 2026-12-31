// File: rules-page.js
// Purpose: Print the points table from the same numbers the game uses.
// Author: Colile

import { POINTS_FOR_LENGTH } from "./engine/lines.js";

document.getElementById("points-table").append(buildTable(
  Object.entries(POINTS_FOR_LENGTH).map(([length, points]) => ({ "Line length": length, Points: points })),
));
