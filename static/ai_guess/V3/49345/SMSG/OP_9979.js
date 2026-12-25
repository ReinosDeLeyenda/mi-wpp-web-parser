window.WPP_AI_GUESS.register("V3", "49345", "SMSG", "OP_9979", {
  opcode: "OP_9979",
  parse(bytes) {
    const { readU16, readU32, readI32, readF32, readPackedGuid128 } = window.WPP_AI_GUESS.helpers;
    const caster = readPackedGuid128(bytes, 0);
    if (!caster) return null;
    const target = readPackedGuid128(bytes, caster.offset);
    return {
      title: "SMSG_SPELL_GO [9979 / 0x26FB] (V3 / Build 49345)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Caster GUID", caster.formatted],
        ["Target GUID", target ? target.formatted : "None"]
      ]
    };
  }
});
