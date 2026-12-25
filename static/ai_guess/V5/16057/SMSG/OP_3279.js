window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_3279", {
  opcode: "OP_3279",
  parse(bytes) {
    if (bytes.length < 20) return null;
    const { readU32, readPackedGuid } = window.WPP_AI_GUESS.helpers;
    let off = 0;
    const target = readPackedGuid(bytes, off); if (!target) return null; off = target.offset;
    const caster = readPackedGuid(bytes, off); if (!caster) return null; off = caster.offset;
    if (off + 12 > bytes.length) return null;
    const spellId = readU32(bytes, off); off += 4;
    const powerType = readU32(bytes, off); off += 4;
    const amount = readU32(bytes, off); off += 4;
    return {
      title: "SMSG_SPELL_ENERGIZE_LOG [3279 / 0x0CCF] (V5 / Build 16057)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Target GUID", target.formatted],
        ["Caster GUID", caster.formatted],
        ["Spell ID", `${spellId}`],
        ["Power Type / Amount", `Type: ${powerType} | Amount: ${amount}`]
      ]
    };
  }
});