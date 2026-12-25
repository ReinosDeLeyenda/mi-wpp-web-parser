window.WPP_AI_GUESS.register("V3", "47720", "SMSG", "OP_10380", {
  opcode: "OP_10380",
  parse(bytes) {
    if (bytes.length < 16) return null;
    const { readU32 } = window.WPP_AI_GUESS.helpers;
    return {
      title: "SMSG_AURA_UPDATE [10380 / 0x288C] (V3 / Build 47720)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [["Sequence / Entry Count", `Seq: ${readU32(bytes, 0)} | Entries: ${readU32(bytes, 4)}`], ["First Spell / Aura ID", `${readU32(bytes, 8)}`]]
    };
  }
});