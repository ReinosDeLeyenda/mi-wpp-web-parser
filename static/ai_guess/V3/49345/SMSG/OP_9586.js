window.WPP_AI_GUESS.register("V3", "49345", "SMSG", "OP_9586", {
  opcode: "OP_9586",
  parse(bytes) {
    if (bytes.length < 18) return null;
    const { readU32, readGuid128 } = window.WPP_AI_GUESS.helpers;
    const caster = readGuid128(bytes, 0);
    if (!caster || caster.offset + 8 > bytes.length) return null;
    const spellCount = readU32(bytes, caster.offset);
    const firstSpell = readU32(bytes, caster.offset + 4);
    return {
      title: "SMSG_SEND_KNOWN_SPELLS / AURA_LIST [9586 / 0x2572] (V3 / Build 49345)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Unit GUID", caster.formatted],
        ["Entries Count", `${spellCount}`],
        ["First Spell ID", `${firstSpell}`]
      ]
    };
  }
});