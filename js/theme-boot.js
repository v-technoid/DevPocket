/* Runs in <head> before the page paints, so a saved dark or light theme never flashes the wrong colours.
   Kept as a file (not inline) so the Content Security Policy can allow scripts from this site only. */
try { var t = JSON.parse(localStorage.getItem("devpocket.theme")); if (t) document.documentElement.dataset.theme = t; } catch (e) {}
