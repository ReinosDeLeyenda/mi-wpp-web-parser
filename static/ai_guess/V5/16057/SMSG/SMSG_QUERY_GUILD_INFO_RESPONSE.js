window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "SMSG_QUERY_GUILD_INFO_RESPONSE", {
  opcode: "SMSG_QUERY_GUILD_INFO_RESPONSE",
  parse(bytes) {
    if (bytes.length < 14) return null;
    const { readU32, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const g = readFullGuid(bytes, 0);
    let off = 8;
    while (off < bytes.length && bytes[off] !== 0) off++;
    const gName = new TextDecoder("utf-8").decode(bytes.slice(8, off));
    const fU32 = readU32(bytes, bytes.length - 4);
    return {
      title: "SMSG_QUERY_GUILD_INFO_RESPONSE [0x0D6B] (V5 / Build 16057)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Guild GUID", g ? g.formatted : "Unknown"],
        ["Guild Name", gName || "Empty"],
        ["Trailing Footer (Uint32)", `${fU32} (0x${fU32.toString(16).toUpperCase().padStart(8, "0")})`]
      ]
    };
  }
});