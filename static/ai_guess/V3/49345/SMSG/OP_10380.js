window.WPP_AI_GUESS.register("V3", "49345", "SMSG", "OP_10380", {
  opcode: "OP_10380",
  parse(bytes) {
    if (bytes.length < 16) return null;
    const { readU32 } = window.WPP_AI_GUESS.helpers;
    return {
      title: "SMSG_AURA_UPDATE [10380 / 0x288C] (V3 / Build 49345)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["UpdateType", `${readU32(bytes, 0)}`],
        ["AuraCount", `${readU32(bytes, 4)}`],
        ["First SpellID", `${readU32(bytes, 8)}`]
      ]
    };
  }
});