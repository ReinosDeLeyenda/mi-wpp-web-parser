window.WPP_AI_GUESS.register("V3", "48632", "SMSG", "OP_11290", {
  opcode: "OP_11290",
  guessedName: "SMSG_AURA_UPDATE",
  parse(bytes) {
    if (bytes.length < 24) return null;
    const { readU32 } = window.WPP_AI_GUESS.helpers;
    return {
      title: "SMSG_AURA_UPDATE [11290 / 0x2C1A] (V3 Classic / Build 48632)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [["Aura / Spell ID", `${readU32(bytes, 20)}`]]
    };
  }
});