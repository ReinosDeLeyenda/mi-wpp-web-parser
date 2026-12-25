window.WPP_AI_GUESS.register("V3", "49345", "SMSG", "OP_11295", {
  opcode: "OP_11295",
  parse(bytes) {
    if (bytes.length < 40) return null;
    const { readU32, readSmartGuid } = window.WPP_AI_GUESS.helpers;
    const g1 = readSmartGuid(bytes, 0);
    const g2 = g1 ? readSmartGuid(bytes, g1.offset) : null;
    const o = g2 ? g2.offset : 18;
    const spellId = readU32(bytes, o);
    const g3 = readSmartGuid(bytes, o + 8);
    const o2 = g3 ? g3.offset : o + 17;
    return {
      title: "SMSG_SPELL_HEAL_LOG [11295 / 0x2C1F] (V3 / Build 49345)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["TargetGUID", g1 ? g1.formatted : "Unknown"],
        ["CasterGUID", g2 ? g2.formatted : "Unknown"],
        ["SpellID", `${spellId}`],
        ["Amount / Overheal", `${readU32(bytes, o2)} / ${readU32(bytes, o2 + 4)}`]
      ]
    };
  }
});