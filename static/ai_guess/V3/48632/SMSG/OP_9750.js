window.WPP_AI_GUESS.register("V3", "48632", "SMSG", "OP_9750", {
  opcode: "OP_9750", guessedName: "SMSG_SPELL_GO",
  parse(bytes) {
    const { readPackedGuid128, readU32 } = window.WPP_AI_GUESS.helpers;
    const caster = readPackedGuid128(bytes, 0); if (!caster) return null;
    const unit = readPackedGuid128(bytes, caster.offset); if (!unit) return null;
    const castGuid = readPackedGuid128(bytes, unit.offset); if (!castGuid) return null;
    let off = castGuid.offset;
    const spellId = off + 4 <= bytes.length ? readU32(bytes, off) : 0;
    return {
      title: "SMSG_SPELL_GO [9750 / 0x2616] (V3 / Build 48632)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Caster GUID (128-bit)", caster.formatted],
        ["Caster Unit GUID", unit.formatted],
        ["Cast GUID", castGuid.formatted],
        ["Spell ID (Candidate)", `${spellId}`]
      ]
    };
  }
});