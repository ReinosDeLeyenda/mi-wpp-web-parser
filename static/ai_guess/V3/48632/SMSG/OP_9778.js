window.WPP_AI_GUESS.register("V3", "48632", "SMSG", "OP_9778", {
  opcode: "OP_9778",
  guessedName: "SMSG_SPELL_ENERGIZE_LOG",
  parse(bytes) {
    if (bytes.length < 27) return null;
    const { readGuid128, readU32 } = window.WPP_AI_GUESS.helpers;
    const unit = readGuid128(bytes, 0);
    return {
      title: "SMSG_SPELL_ENERGIZE_LOG [9778 / 0x2632] (V3 Classic / Build 48632)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Unit GUID", unit ? unit.formatted : "Unknown"],
        ["Amount / Power", `${readU32(bytes, 19)} (Type: ${readU32(bytes, 23)})`]
      ]
    };
  }
});