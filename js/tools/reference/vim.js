/* Vim cheat sheet, for when a server only has vi */
DP.cheatsheet({
  id: "vim", icon: "vim", name: "Vim Cheat Sheet", short: "Vim keys", hint: "quit",
  desc: "Vim keys for moving, editing, searching, saving and quitting, for when git or a server drops you into vi.",
  keywords: "vim vi editor keys quit save search replace cheat sheet nano",
  explain: "<p>Vim opens when git asks for a commit message or when a server has no other editor. It has modes: <b>Normal</b> for moving and commands, <b>Insert</b> for typing (press <code>i</code>), and <b>Command</b> after <code>:</code>.</p><p>Lost? Press <code>Esc</code> twice to get back to Normal mode, then <code>:q!</code> to leave without saving.</p>",
  sections: [
    ["Save and quit", [[":w", "Save"], [":q", "Quit"], [":wq", "Save and quit. :x does the same"], [":q!", "Quit and throw away changes"], ["ZZ", "Save and quit, from Normal mode"], [":w !sudo tee %", "Save a file you opened without sudo"]]],
    ["Modes", [["i", "Insert before the cursor"], ["a", "Insert after the cursor"], ["A", "Insert at the end of the line"], ["o", "New line below and insert"], ["O", "New line above and insert"], ["Esc", "Back to Normal mode"], ["v", "Select characters"], ["V", "Select whole lines"], ["Ctrl+v", "Select a block (column)"]]],
    ["Move", [["h j k l", "Left, down, up, right"], ["w / b", "Next word / previous word"], ["0 / $", "Start / end of line"], ["gg / G", "First line / last line"], [":<n>", "Go to line n"], ["Ctrl+d / Ctrl+u", "Half page down / up"], ["%", "Jump to the matching bracket"]]],
    ["Edit", [["x", "Delete a character"], ["dd", "Delete (cut) a line"], ["<n>dd", "Delete n lines"], ["dw", "Delete a word"], ["D", "Delete to the end of the line"], ["yy", "Copy a line"], ["p / P", "Paste after / before"], ["u", "Undo"], ["Ctrl+r", "Redo"], ["ciw", "Change the word under the cursor"], ["ci\"", "Change text inside quotes"], [".", "Repeat the last change"], [">> / <<", "Indent / unindent a line"]]],
    ["Search and replace", [["/<text>", "Search forward"], ["?<text>", "Search backward"], ["n / N", "Next / previous match"], ["*", "Search the word under the cursor"], [":%s/<old>/<new>/g", "Replace everywhere in the file"], [":%s/<old>/<new>/gc", "Replace, asking each time"], [":noh", "Clear search highlight"]]],
    ["Files and windows", [[":e <file>", "Open a file"], [":sp <file>", "Split horizontally"], [":vsp <file>", "Split vertically"], ["Ctrl+w w", "Move between splits"], [":set number", "Show line numbers"], [":set paste", "Paste without auto indent mess"]]]
  ]
});
