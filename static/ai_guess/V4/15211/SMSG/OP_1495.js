window.WPP_AI_GUESS.register("V4", "15211", "SMSG", "OP_1495", {
  opcode: "OP_1495",
  parse(bytes) {
    if (bytes.length < 21) return null;
    const { readU32, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const target = readFullGuid(bytes, 0);
    const spellId = readU32(bytes, 8);
    const caster = readFullGuid(bytes, 12);
    const slot = bytes[20];
    return {
      title: "SMSG_SPELL_AURA_LINK [1495 / 0x05D7] (V4 / Build 15211)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Target GUID", target.formatted],
        ["Spell ID", `${spellId}`],
        ["Caster GUID", caster.formatted],
        ["Slot / Flags", `${slot}`]
      ]
    };
  }
});