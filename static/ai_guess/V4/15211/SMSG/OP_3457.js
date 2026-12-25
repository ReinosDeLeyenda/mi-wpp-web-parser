window.WPP_AI_GUESS.register("V4", "15211", "SMSG", "OP_3457", {
  opcode: "OP_3457",
  parse(bytes) {
    if (bytes.length < 20) return null;
    const { readU32, readPackedGuid } = window.WPP_AI_GUESS.helpers;
    const target = readPackedGuid(bytes, 0);
    const caster = target ? readPackedGuid(bytes, target.offset) : null;
    const spellId = readU32(bytes, bytes.length - 5);
    return {
      title: "SMSG_AURA_EFFECT_UPDATE [3457 / 0x0D81] (V4 / Build 15211)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Target GUID", target ? target.formatted : "Unknown"],
        ["Caster GUID", caster ? caster.formatted : "Unknown"],
        ["Spell ID", `${spellId}`]
      ]
    };
  }
});