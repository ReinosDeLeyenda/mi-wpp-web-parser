window.WPP_AI_GUESS.register("V3", "49345", "SMSG", "OP_10515", {
  opcode: "OP_10515",
  parse(bytes) {
    if (bytes.length < 5) return null;
    const { readU32 } = window.WPP_AI_GUESS.helpers;
    const pageId = readU32(bytes, 0);
    const allow = bytes[4];
    const txt = bytes.length > 8 ? new TextDecoder("utf-8", { fatal: false }).decode(bytes.slice(8)).replace(/[^\x20-\x7E]/g, "").trim() : "";
    return {
      title: "SMSG_QUERY_PAGE_TEXT_RESPONSE [10515 / 0x2913] (V3 / Build 49345)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Page Text ID", `${pageId} (0x${pageId.toString(16).toUpperCase()})`],
        ["Allow / Text", `Allow: ${allow} | ${txt || "(No text)"}`]
      ]
    };
  }
});