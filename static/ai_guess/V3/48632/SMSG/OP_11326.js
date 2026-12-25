window.WPP_AI_GUESS.register("V3", "48632", "SMSG", "OP_11326", {
  opcode: "OP_11326",
  guessedName: "SMSG_SPELL_NON_MELEE_DAMAGE_LOG",
  parse(bytes) {
    const { readU32, readPackedGuid128 } = window.WPP_AI_GUESS.helpers;
    const target = readPackedGuid128(bytes, 0); if (!target) return null;
    const attacker = readPackedGuid128(bytes, target.offset); if (!attacker) return null;
    let off = attacker.offset;
    const spellId = off + 4 <= bytes.length ? readU32(bytes, off) : 0; off += 4;
    const damage = off + 4 <= bytes.length ? readU32(bytes, off) : 0;
    return {
      title: "SMSG_SPELL_NON_MELEE_DAMAGE_LOG [11326] (V3 / Build 48632)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Target GUID", target.formatted],
        ["Attacker GUID", attacker.formatted],
        ["Spell ID", `${spellId}`],
        ["Damage", `${damage}`]
      ]
    };
  }
});
