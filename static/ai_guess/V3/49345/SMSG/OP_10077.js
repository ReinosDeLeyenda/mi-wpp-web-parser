window.WPP_AI_GUESS.register("V3", "49345", "SMSG", "OP_10077", {
  opcode: "OP_10077",
  parse(bytes) {
    if (bytes.length < 18) return null;
    const { readU32, readGuid128 } = window.WPP_AI_GUESS.helpers;
    const target = readGuid128(bytes, 0);
    const caster = target ? readGuid128(bytes, target.offset) : null;
    const val = (caster && caster.offset + 4 <= bytes.length) ? readU32(bytes, caster.offset) : 0;
    return {
      title: "SMSG_SPELL_ENERGIZE_LOG [10077 / 0x275D] (V3 / Build 49345)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Target GUID", target ? target.formatted : "Unknown"],
        ["Caster GUID", caster ? caster.formatted : "Unknown"],
        ["Amount / Power", `${val}`]
      ]
    };
  }
});