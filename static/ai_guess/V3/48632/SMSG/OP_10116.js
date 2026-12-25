window.WPP_AI_GUESS.register("V3", "48632", "SMSG", "OP_10116", {
  opcode: "OP_10116",
  guessedName: "SMSG_CAST_FAILED",
  parse(bytes) {
    if (bytes.length < 12) return null;
    const { readU32 } = window.WPP_AI_GUESS.helpers;
    const spellId = readU32(bytes, 0);
    const reason = readU32(bytes, 4);
    const param = readU32(bytes, 8);
    return {
      title: "SMSG_CAST_FAILED [10116 / 0x2784] (V3 / Build 48632)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Spell ID", `${spellId}`],
        ["Reason / Flags", `0x${reason.toString(16).toUpperCase()} (${reason})`],
        ["Extra Param", `${param}`]
      ]
    };
  }
});