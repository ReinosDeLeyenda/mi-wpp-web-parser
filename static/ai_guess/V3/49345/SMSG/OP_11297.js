window.WPP_AI_GUESS.register("V3", "49345", "SMSG", "OP_11297", {
  opcode: "OP_11297",
  parse(bytes) {
    const { readU16, readU32, readI32, readF32, readPackedGuid128 } = window.WPP_AI_GUESS.helpers;
    const g = readPackedGuid128(bytes, 0);
    if (!g || g.offset + 4 > bytes.length) return null;
    const val = readU32(bytes, g.offset);
    return {
      title: "SMSG_SPELL_COOLDOWN_OR_AURA_11297 (0x2C21) (V3 / Build 49345)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [["GUID", g.formatted], ["Spell / ID", `${val}`]]
    };
  }
});
