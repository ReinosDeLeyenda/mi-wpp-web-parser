window.WPP_AI_GUESS.register("V3", "47720", "SMSG", "OP_11349", {
  opcode: "OP_11349",
  parse(bytes) {
    if (bytes.length < 20) return null;
    const { readU32, readPackedGuid128 } = window.WPP_AI_GUESS.helpers;
    const unit = readPackedGuid128(bytes, 0); if (!unit) return null;
    const target = readPackedGuid128(bytes, unit.offset); if (!target) return null;
    const val = target.offset + 4 <= bytes.length ? readU32(bytes, target.offset) : 0;
    return {
      title: "SMSG_UNIT_POWER / HEALTH_UPDATE [11349 / 0x2C55] (V3 / Build 47720)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [["Unit GUID", unit.formatted], ["Target GUID", target.formatted], ["Value / SpellID", `${val}`]]
    };
  }
});