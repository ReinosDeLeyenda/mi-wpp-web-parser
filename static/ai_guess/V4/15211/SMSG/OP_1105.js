window.WPP_AI_GUESS.register("V4", "15211", "SMSG", "OP_1105", {
  opcode: "OP_1105",
  parse(bytes) {
    if (bytes.length < 6) return null;
    const { readU32, readPackedGuid } = window.WPP_AI_GUESS.helpers;
    const guid = readPackedGuid(bytes, 0);
    if (!guid || guid.offset + 4 > bytes.length) return null;
    const spellId = readU32(bytes, guid.offset);
    return {
      title: "SMSG_CLEAR_COOLDOWN [1105 / 0x0451] (V4 / Build 15211)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Player GUID", guid.formatted],
        ["Spell ID", `${spellId}`]
      ]
    };
  }
});