window.WPP_AI_GUESS.register("V3", "49345", "SMSG", "OP_11292", {
  opcode: "OP_11292",
  parse(bytes) {
    if (bytes.length < 28) return null;
    const { readU32, readSmartGuid } = window.WPP_AI_GUESS.helpers;
    const g1 = readSmartGuid(bytes, 0);
    const g2 = g1 ? readSmartGuid(bytes, g1.offset) : null;
    const o = g2 ? g2.offset : 18;
    return {
      title: "SMSG_SPELL_CHANNEL_UPDATE [11292 / 0x2C1C] (V3 / Build 49345)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["CasterGUID", g1 ? g1.formatted : "Unknown"],
        ["TargetGUID", g2 ? g2.formatted : "Unknown"],
        ["SpellID", `${readU32(bytes, o)}`],
        ["Remaining Time (ms)", `${readU32(bytes, o + 8)}`]
      ]
    };
  }
});