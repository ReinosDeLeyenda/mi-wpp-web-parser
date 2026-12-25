window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "SMSG_GUILD_EVENT", {
  opcode: "SMSG_GUILD_EVENT",
  parse(bytes) {
    if (bytes.length < 2) return null;
    const { readU32, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const evType = bytes[0];
    const pCount = bytes[1];
    let off = 2;
    const params = new Array();
    for (let i = 0; i < pCount && off < bytes.length; i++) {
      const start = off;
      while (off < bytes.length && bytes[off] !== 0) off++;
      params.push(new TextDecoder("utf-8").decode(bytes.slice(start, off)));
      if (off < bytes.length) off++;
    }
    const fields = [
      ["Event Type", `${evType}`],
      ["Params", params.join(" | ") || "None"]
    ];
    if ((evType === 16 || evType === 17) && off + 8 <= bytes.length) {
      const g = readFullGuid(bytes, off); off += 8;
      if (g) fields.push(["Player GUID", g.formatted]);
    }
    if (off + 4 <= bytes.length) {
      const fU32 = readU32(bytes, off);
      fields.push(["Trailing Footer (Uint32)", `${fU32} (0x${fU32.toString(16).toUpperCase().padStart(8, "0")})`]);
    }
    return { title: "SMSG_GUILD_EVENT [0x08E4] (V5 / Build 16057)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});