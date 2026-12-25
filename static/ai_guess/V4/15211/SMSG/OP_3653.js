window.WPP_AI_GUESS.register("V4", "15211", "SMSG", "OP_3653", {
  opcode: "OP_3653",
  parse(bytes) {
    if (bytes.length < 7) return null;
    const { readU32, readPackedGuid } = window.WPP_AI_GUESS.helpers;
    const spellId = readU32(bytes, 0);
    const flags = bytes[4];
    const guid = readPackedGuid(bytes, 5);
    return {
      title: "SMSG_SPELL_COOLDOWN_SINGLE [3653 / 0x0E45] (V4 / Build 15211)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Spell ID", `${spellId}`],
        ["Flags / Slot", `0x${flags.toString(16).toUpperCase()} (${flags})`],
        ["Target GUID", guid ? guid.formatted : "Unknown"]
      ]
    };
  }
});