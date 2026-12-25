window.WPP_AI_GUESS.register("V3", "48632", "SMSG", "OP_10683", {
  opcode: "OP_10683",
  guessedName: "SMSG_GUILD_ROSTER",
  parse(bytes) {
    if (bytes.length < 16) return null;
    const { readU32 } = window.WPP_AI_GUESS.helpers;
    const numAccounts = readU32(bytes, 0);
    const numMembers = readU32(bytes, 12);
    const txt = new TextDecoder("latin1").decode(bytes);
    const strings = txt.match(/[A-Za-z0-9_\/\-\.\:\!\?\'\(\) ]{5,}/g) || new Array();
    const preview = strings.slice(0, 6).map(s => s.trim()).filter(Boolean).join(" | ");
    return {
      title: "SMSG_GUILD_ROSTER [10683 / 0x29BB] (V3 / Build 48632)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Num Accounts", `${numAccounts}`],
        ["Num Guild Members", `${numMembers}`],
        ["Roster Preview", preview || "Guild roster block"]
      ]
    };
  }
});