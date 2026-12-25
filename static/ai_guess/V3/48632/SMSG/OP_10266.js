window.WPP_AI_GUESS.register("V3", "48632", "SMSG", "OP_10266", {
  opcode: "OP_10266",
  guessedName: "SMSG_GUILD_ROSTER",
  parse(bytes) {
    if (bytes.length < 16) return null;
    const { readU32 } = window.WPP_AI_GUESS.helpers;
    const numAccounts = readU32(bytes, 0);
    const decodedStr = new TextDecoder("latin1").decode(bytes);
    const strings = decodedStr.match(/[A-Za-z0-9_\/\-\.\:\!\?\'\(\) ]{4,}/g) || new Array();
    const preview = strings.slice(0, 8).map(s => s.trim()).filter(Boolean).join(" | ");
    return {
      title: "SMSG_GUILD_ROSTER [10266 / 0x281A] (V3 / Build 48632)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Num Accounts / Entries", `${numAccounts}`],
        ["Payload Size", `${bytes.length} bytes`],
        ["Extracted Roster Strings", preview || "Binary roster data"]
      ]
    };
  }
});