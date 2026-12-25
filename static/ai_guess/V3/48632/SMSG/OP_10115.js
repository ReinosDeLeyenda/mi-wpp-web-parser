window.WPP_AI_GUESS.register("V3", "48632", "SMSG", "OP_10115", {
  opcode: "OP_10115",
  guessedName: "SMSG_AURA_UPDATE",
  parse(bytes) {
    if (bytes.length < 12) return null;
    const { readU32 } = window.WPP_AI_GUESS.helpers;
    const spellId = readU32(bytes, 0);
    const flags = readU32(bytes, 4);
    const duration = readU32(bytes, 8);
    return {
      title: "SMSG_AURA_UPDATE [10115 / 0x2783] (V3 / Build 48632)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Spell ID", `${spellId}`],
        ["Flags / Mask", `0x${flags.toString(16).toUpperCase()} (${flags})`],
        ["Duration / Stacks", `${duration}`]
      ]
    };
  }
});