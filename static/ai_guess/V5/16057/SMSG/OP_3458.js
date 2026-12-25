window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_3458", {
  opcode: "OP_3458",
  parse(bytes) {
    if (bytes.length < 5) return null;
    const { readU32, readPackedGuid } = window.WPP_AI_GUESS.helpers;
    const unit = readPackedGuid(bytes, 0);
    if (!unit) return null;
    const extra = unit.offset + 4 <= bytes.length ? readU32(bytes, unit.offset) : 0;
    return {
      title: "SMSG_UNIT_SPELLCAST_INTERRUPTED [3458 / 0x0D82] (V5 / Build 16057)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Unit GUID", unit.formatted],
        ["Cast ID / Reason", `${extra}`]
      ]
    };
  }
});