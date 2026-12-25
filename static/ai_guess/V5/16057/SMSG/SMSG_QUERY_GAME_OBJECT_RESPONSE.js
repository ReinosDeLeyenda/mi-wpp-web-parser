window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "SMSG_QUERY_GAME_OBJECT_RESPONSE", {
  opcode: "SMSG_QUERY_GAME_OBJECT_RESPONSE",
  parse(bytes) {
    if (bytes.length < 18) return null;
    const { readU32 } = window.WPP_AI_GUESS.helpers;
    const entry = readU32(bytes, 0);
    const goType = readU32(bytes, 4);
    const displayId = readU32(bytes, 8);
    let off = 12;
    while (off < bytes.length && bytes[off] !== 0) off++;
    const name = new TextDecoder("utf-8").decode(bytes.slice(12, off));
    const fU32 = readU32(bytes, bytes.length - 4);
    return {
      title: "SMSG_QUERY_GAME_OBJECT_RESPONSE [0x0D21] (V5 / Build 16057)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["GameObject Entry", `${entry}`],
        ["Type / DisplayID", `${goType} / ${displayId}`],
        ["Name", name || "Empty"],
        ["Trailing Footer (Uint32)", `${fU32} (0x${fU32.toString(16).toUpperCase().padStart(8, "0")})`]
      ]
    };
  }
});