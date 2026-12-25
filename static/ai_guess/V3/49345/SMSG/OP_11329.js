window.WPP_AI_GUESS.register("V3", "49345", "SMSG", "OP_11329", {
  opcode: "OP_11329",
  parse(bytes) {
    if (bytes.length < 16) return null;
    const { readU32, readGuid128 } = window.WPP_AI_GUESS.helpers;
    const spellId = readU32(bytes, 0);
    const caster = readGuid128(bytes, 4);
    const duration = (caster && caster.offset + 4 <= bytes.length) ? readU32(bytes, caster.offset) : 0;
    return {
      title: "SMSG_SPELL_CHANNEL_START [11329 / 0x2C41] (V3 / Build 49345)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Spell ID", `${spellId}`],
        ["Caster GUID", caster ? caster.formatted : "Unknown"],
        ["Channel Duration", `${duration} ms`]
      ]
    };
  }
});