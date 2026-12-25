window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_3354", {
  opcode: "OP_3354",
  parse(bytes) {
    if (bytes.length < 6) return null;
    const { readU32, readPackedGuid } = window.WPP_AI_GUESS.helpers;
    const unit = readPackedGuid(bytes, 0);
    if (!unit) return null;
    let off = unit.offset;
    const count = off + 4 <= bytes.length ? readU32(bytes, off) : 0;
    off += 4;
    const fields = [
      ["Unit GUID", unit.formatted],
      ["Threat Target Count", `${count}`]
    ];
    for (let i = 0; i < count && off < bytes.length; i++) {
      const tg = readPackedGuid(bytes, off);
      if (!tg) break;
      off = tg.offset;
      const threat = off + 4 <= bytes.length ? readU32(bytes, off) : 0;
      off += 4;
      fields.push([`[${i}] Target / Threat`, `${tg.formatted} | Threat: ${threat}`]);
    }
    return {
      title: "SMSG_THREAT_UPDATE [3354 / 0x0D1A] (V5 / Build 16057)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields
    };
  }
});