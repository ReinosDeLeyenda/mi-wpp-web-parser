window.WPP_AI_GUESS.register("V3", "48632", "SMSG", "OP_10094", {
  opcode: "OP_10094",
  guessedName: "SMSG_SET_FLAT_SPELL_MODIFIER",
  parse(bytes) {
    if (bytes.length < 16) return null;
    const { readU32, readGuid128 } = window.WPP_AI_GUESS.helpers;
    const spellId = readU32(bytes, 0);
    const unit = readGuid128(bytes, 4);
    return {
      title: "SMSG_SET_FLAT_SPELL_MODIFIER [10094 / 0x276E] (V3 Classic / Build 48632)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [["Spell / Effect ID", `${spellId}`], ["Unit GUID", unit ? unit.formatted : "Unknown"]]
    };
  }
});