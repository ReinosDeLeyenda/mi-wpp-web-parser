window.WPP_AI_GUESS.register("V4", "15211", "SMSG", "OP_3345", {
  opcode: "OP_3345",
  parse(bytes) {
    if (bytes.length < 5) return null;
    const { readU16, readPackedGuid } = window.WPP_AI_GUESS.helpers;
    const unit = readPackedGuid(bytes, 0);
    if (!unit) return null;
    const reaction = unit.offset + 2 <= bytes.length ? readU16(bytes, unit.offset) : bytes[unit.offset];
    return {
      title: "SMSG_AI_REACTION [3345 / 0x0D11] (V4 / Build 15211)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Creature GUID", unit.formatted],
        ["Reaction / State", `${reaction} (0x${reaction.toString(16).toUpperCase()})`]
      ]
    };
  }
});