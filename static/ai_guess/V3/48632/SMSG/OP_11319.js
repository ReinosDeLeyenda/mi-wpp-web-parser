window.WPP_AI_GUESS.register("V3", "48632", "SMSG", "OP_11319", {
  opcode: "OP_11319",
  parse(bytes) {
    if (bytes.length < 14) return null;
    const { readU32 } = window.WPP_AI_GUESS.helpers;
    const count = readU32(bytes, 5);
    return {
      title: "SMSG_SET_FACTION_STANDING [11319 / 0x2C37] (V3 / Build 48632)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Header Flags", `${readU32(bytes, 0)} / Byte: ${bytes[4]}`],
        ["Entries Count", `${count}`]
      ]
    };
  }
});