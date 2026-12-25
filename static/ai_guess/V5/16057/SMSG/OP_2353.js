window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_2353", {
  opcode: "OP_2353",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32, readPackedGuid } = window.WPP_AI_GUESS.helpers;
  const target = readPackedGuid(bytes, 0); if (!target) return null;
  const caster = readPackedGuid(bytes, target.offset); if (!caster) return null;
  const spellId = caster.offset + 4 <= bytes.length ? readU32(bytes, caster.offset) : 0;
  const count = caster.offset + 8 <= bytes.length ? readU32(bytes, caster.offset + 4) : 0;
  return [["Target GUID", target.formatted], ["Caster GUID", caster.formatted], ["Spell ID", `${spellId}`], ["Tick Count", `${count}`]];
})();
    if (!fields) return null;
    return { title: "SMSG_SPELL_PERIODIC_AURA_LOG [2353 / 0x0931] (V5 / Build 16057)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});