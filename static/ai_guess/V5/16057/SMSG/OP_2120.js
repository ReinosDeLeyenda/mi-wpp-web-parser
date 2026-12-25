window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_2120", {
  opcode: "OP_2120",
  parse(bytes) {
    if (bytes.length < 10) return null;
    const { readU32, readPackedGuid } = window.WPP_AI_GUESS.helpers;
    let off = 0;
    const unit = readPackedGuid(bytes, off); if (!unit) return null; off = unit.offset;
    const topTarget = readPackedGuid(bytes, off); if (!topTarget) return null; off = topTarget.offset;
    const count = off + 4 <= bytes.length ? readU32(bytes, off) : 0;
    return {
      title: "SMSG_HIGHEST_THREAT_UPDATE [2120 / 0x0848] (V5 / Build 16057)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Unit GUID", unit.formatted],
        ["Highest Threat Target", topTarget.formatted],
        ["Threat List Count", `${count}`]
      ]
    };
  }
});