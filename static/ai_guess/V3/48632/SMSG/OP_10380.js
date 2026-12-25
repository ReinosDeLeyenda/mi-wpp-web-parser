window.WPP_AI_GUESS.register("V3", "48632", "SMSG", "OP_10380", {
  opcode: "OP_10380",
  parse(bytes) {
    if (bytes.length < 16) return null;
    const { readU32 } = window.WPP_AI_GUESS.helpers;
    return {
      title: "SMSG_AURA_UPDATE [10380 / 0x288C] (V3 / Build 48632)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Header Flags", `0x${readU32(bytes, 0).toString(16).toUpperCase()}`],
        ["Aura Entries Count", `${readU32(bytes, 4)}`],
        ["First Entry ID / Mask", `0x${readU32(bytes, 8).toString(16).toUpperCase()} (${readU32(bytes, 8)})`]
      ]
    };
  }
});