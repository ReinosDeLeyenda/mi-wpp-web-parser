window.WPP_AI_GUESS.register("V4", "15211", "SMSG", "OP_7793", {
  opcode: "OP_7793",
  parse(bytes) {
    if (bytes.length < 7) return null;
    const { readU32, readPackedGuid } = window.WPP_AI_GUESS.helpers;
    const spellId = readU32(bytes, 0);
    const castCount = bytes[4];
    const caster = readPackedGuid(bytes, 5);
    return {
      title: "SMSG_SPELL_FAILED_OTHER [7793 / 0x1E71] (V4 / Build 15211)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Spell ID", `${spellId}`],
        ["Cast Count", `${castCount}`],
        ["Caster GUID", caster ? caster.formatted : "Unknown"]
      ]
    };
  }
});