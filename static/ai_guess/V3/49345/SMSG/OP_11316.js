window.WPP_AI_GUESS.register("V3", "49345", "SMSG", "OP_11316", {
  opcode: "OP_11316",
  parse(bytes) {
    if (bytes.length < 17) return null;
    const { readU32, readSmartGuid } = window.WPP_AI_GUESS.helpers;
    const caster = readSmartGuid(bytes, 0);
    const o = caster ? caster.offset : 9;
    return {
      title: "SMSG_SPELL_COOLDOWN_SINGLE [11316 / 0x2C34] (V3 / Build 49345)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["UnitGUID", caster ? caster.formatted : "Unknown"],
        ["SpellID", `${readU32(bytes, o)}`],
        ["Cooldown (ms)", `${readU32(bytes, o + 4)}`]
      ]
    };
  }
});