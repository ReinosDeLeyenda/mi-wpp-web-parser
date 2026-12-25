window.WPP_AI_GUESS.register("V3", "48632", "SMSG", "OP_10576", {
  opcode: "OP_10576",
  guessedName: "SMSG_CLEAR_COOLDOWN",
  parse(bytes) {
    if (bytes.length < 4) return null;
    const { readU32 } = window.WPP_AI_GUESS.helpers;
    return {
      title: "SMSG_CLEAR_COOLDOWN [10576 / 0x2950] (V3 / Build 48632)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [["Spell ID", `${readU32(bytes, 0)}`]]
    };
  }
});