window.WPP_AI_GUESS.register("V3", "49345", "SMSG", "OP_10005", {
  opcode: "OP_10005",
  parse(bytes) {
    const { readU16, readU32, readI32, readF32, readPackedGuid128 } = window.WPP_AI_GUESS.helpers;
    const target = readPackedGuid128(bytes, 0);
    if (!target || target.offset + 2 > bytes.length) return null;
    const caster = readPackedGuid128(bytes, target.offset + 2);
    if (!caster || caster.offset + 8 > bytes.length) return null;
    const spellId = readU32(bytes, caster.offset);
    const damage = readU32(bytes, caster.offset + 4);
    return {
      title: "SMSG_SPELL_NON_MELEE_DAMAGE_LOG [10005 / 0x2715] (V3 / Build 49345)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [["Target GUID", target.formatted], ["Caster GUID", caster.formatted], ["Spell ID", `${spellId}`], ["Damage", `${damage}`]]
    };
  }
});
