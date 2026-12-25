window.WPP_AI_GUESS.register("V3", "49345", "SMSG", "OP_11795", {
  opcode: "OP_11795",
  parse(bytes) {
    const { readU16, readU32, readI32, readF32, readPackedGuid128 } = window.WPP_AI_GUESS.helpers;
    const unit = readPackedGuid128(bytes, 0);
    if (!unit || unit.offset + 13 > bytes.length) return null;
    let off = unit.offset;
    const slot = bytes[off++];
    const flags = readU32(bytes, off); off += 4;
    const scale = readF32(bytes, off).toFixed(2); off += 4;
    const spellId = off + 4 <= bytes.length ? readU32(bytes, off) : 0;
    return {
      title: "SMSG_AURA_UPDATE [11795 / 0x2E13] (V3 / Build 49345)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [["Unit GUID", unit.formatted], ["Slot / Flags", `Slot ${slot} (Flags: 0x${flags.toString(16).toUpperCase()})`], ["Spell ID", `${spellId}`]]
    };
  }
});
