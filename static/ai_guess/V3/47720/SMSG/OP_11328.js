window.WPP_AI_GUESS.register("V3", "47720", "SMSG", "OP_11328", {
  opcode: "OP_11328",
  parse(bytes) {
    if (bytes.length < 18) return null;
    const { readU32, readPackedGuid128 } = window.WPP_AI_GUESS.helpers;
    const caster = readPackedGuid128(bytes, 0); if (!caster) return null;
    let off = caster.offset;
    const spellId = off + 4 <= bytes.length ? readU32(bytes, off) : 0; off += 4;
    const count = off + 4 <= bytes.length ? readU32(bytes, off) : 0;
    return {
      title: "SMSG_SPELL_COOLDOWN / CAST_EVENT [11328 / 0x2C40] (V3 / Build 47720)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [["Caster GUID", caster.formatted], ["Spell ID", `${spellId}`], ["Count", `${count}`]]
    };
  }
});