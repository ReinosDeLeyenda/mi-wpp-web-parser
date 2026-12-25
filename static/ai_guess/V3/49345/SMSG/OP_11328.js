window.WPP_AI_GUESS.register("V3", "49345", "SMSG", "OP_11328", {
  opcode: "OP_11328",
  parse(bytes) {
    if (bytes.length < 30) return null;
    const { readU32, readSmartGuid } = window.WPP_AI_GUESS.helpers;
    const caster = readSmartGuid(bytes, 0);
    const o = caster ? caster.offset : 9;
    return {
      title: "SMSG_SPELL_START [11328 / 0x2C40] (V3 / Build 49345)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["CasterGUID", caster ? caster.formatted : "Unknown"],
        ["SpellID", `${readU32(bytes, o)}`],
        ["CastFlags", `0x${readU32(bytes, o + 4).toString(16).toUpperCase()}`]
      ]
    };
  }
});