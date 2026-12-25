window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_2450", {
  opcode: "OP_2450",
  parse(bytes) {
    if (bytes.length < 10) return null;
    const { readU32, readPackedGuid } = window.WPP_AI_GUESS.helpers;
    const unit = readPackedGuid(bytes, 0);
    if (!unit) return null;
    const reaction = unit.offset + 4 <= bytes.length ? readU32(bytes, unit.offset) : 0;
    const target = unit.offset + 4 < bytes.length ? readPackedGuid(bytes, unit.offset + 4) : null;
    const rNames = { 0: "Civilian", 1: "Neutral", 2: "Hostile", 3: "Friendly" };
    const fields = [
      ["Unit GUID", unit.formatted],
      ["AI Reaction", `${rNames[reaction] || "Reaction"} (${reaction})`]
    ];
    if (target) fields.push(["Target GUID", target.formatted]);
    return {
      title: "SMSG_AI_REACTION [2450 / 0x0992] (V5 / Build 16057)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields
    };
  }
});