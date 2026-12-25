window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_2134", {
  opcode: "OP_2134",
  parse(bytes) {
    if (bytes.length < 24) return null;
    const { readU32, readPackedGuid } = window.WPP_AI_GUESS.helpers;
    let off = 4;
    const target = readPackedGuid(bytes, off); if (!target) return null; off = target.offset;
    const caster = readPackedGuid(bytes, off); if (!caster) return null; off = caster.offset;
    if (off + 12 > bytes.length) return null;
    const spellId = readU32(bytes, off); off += 4;
    const heal = readU32(bytes, off); off += 4;
    const overheal = readU32(bytes, off); off += 4;
    return {
      title: "SMSG_SPELL_HEAL_LOG [2134 / 0x0856] (V5 / Build 16057)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Target GUID", target.formatted],
        ["Caster GUID", caster.formatted],
        ["Spell ID", `${spellId}`],
        ["Heal / Overheal", `${heal} (Overheal: ${overheal})`]
      ]
    };
  }
});