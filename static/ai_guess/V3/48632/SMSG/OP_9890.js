window.WPP_AI_GUESS.register("V3", "48632", "SMSG", "OP_9890", {
  opcode: "OP_9890",
  guessedName: "SMSG_SPELL_NON_MELEE_DAMAGE_LOG",
  parse(bytes) {
    if (bytes.length < 16) return null;
    const { readGuid128, readU32 } = window.WPP_AI_GUESS.helpers;
    const target = readGuid128(bytes, 0);
    const spellId = target && target.offset + 4 <= bytes.length ? readU32(bytes, target.offset) : 0;
    return {
      title: "SMSG_SPELL_NON_MELEE_DAMAGE_LOG [9890 / 0x26A2] (V3 Classic / Build 48632)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [["Target GUID", target ? target.formatted : "Unknown"], ["Spell / Value ID", `${spellId}`]]
    };
  }
});