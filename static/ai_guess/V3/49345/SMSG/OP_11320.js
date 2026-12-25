window.WPP_AI_GUESS.register("V3", "49345", "SMSG", "OP_11320", {
  opcode: "OP_11320",
  parse(bytes) {
    if (bytes.length < 15) return null;
    const { readU32, readSmartGuid } = window.WPP_AI_GUESS.helpers;
    const caster = readSmartGuid(bytes, 8);
    return {
      title: "SMSG_SPELL_FAILED_OTHER [11320 / 0x2C38] (V3 / Build 49345)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["SpellID", `${readU32(bytes, 3)}`],
        ["CasterGUID", caster ? caster.formatted : "Unknown"]
      ]
    };
  }
});