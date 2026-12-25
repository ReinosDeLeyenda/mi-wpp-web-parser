window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "SMSG_QUERY_CREATURE_RESPONSE", {
  opcode: "SMSG_QUERY_CREATURE_RESPONSE",
  parse(bytes) {
    if (bytes.length < 10) return null;
    const { readU32 } = window.WPP_AI_GUESS.helpers;
    const entry = readU32(bytes, 0);
    let off = 4;
    while (off < bytes.length && bytes[off] !== 0) off++;
    const name = new TextDecoder("utf-8").decode(bytes.slice(4, off));
    const fU32 = readU32(bytes, bytes.length - 4);
    return {
      title: "SMSG_QUERY_CREATURE_RESPONSE [0x0D6C] (V5 / Build 16057)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Creature Entry", `${entry}`],
        ["Name", name || "Empty"],
        ["Trailing Footer (Uint32)", `${fU32} (0x${fU32.toString(16).toUpperCase().padStart(8, "0")})`]
      ]
    };
  }
});