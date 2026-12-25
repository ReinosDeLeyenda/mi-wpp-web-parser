window.WPP_AI_GUESS.register("V3", "48632", "CMSG", "OP_14194", {
  opcode: "OP_14194",
  parse(bytes) {
    if (bytes.length < 13) return null;
    const { readU32, readPackedGuid128 } = window.WPP_AI_GUESS.helpers;
    const count = readU32(bytes, 0);
    let off = 4;
    const guids = new Array();
    for (let i = 0; i < count && off < bytes.length; i++) {
      const g = readPackedGuid128(bytes, off);
      if (!g) break;
      guids.push(g.formatted);
      off = g.offset;
    }
    const preview = guids.slice(0, 5).join(" | ") + (guids.length > 5 ? ` ... (+${guids.length - 5} más)` : "");
    return {
      title: "CMSG_QUERY_PLAYER_NAMES [14194 / 0x3772] (V3 / Build 48632)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Queried Players Count", `${count}`],
        ["Player GUIDs", preview || "None"]
      ]
    };
  }
});