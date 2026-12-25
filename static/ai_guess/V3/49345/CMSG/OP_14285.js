window.WPP_AI_GUESS.register("V3", "49345", "CMSG", "OP_14285", {
  opcode: "OP_14285",
  parse(bytes) {
    if (bytes.length < 6) return null;
    const { readU32 } = window.WPP_AI_GUESS.helpers;
    const lang = readU32(bytes, 0);
    const txt = new TextDecoder("utf-8", { fatal: false }).decode(bytes.slice(4)).replace(/[^\x20-\x7E]/g, "").trim();
    return {
      title: "CMSG_CHAT_ADDON_MESSAGE [14285 / 0x37CD] (V3 / Build 49345)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Language / Channel", `${lang}`],
        ["Addon Prefix & Payload", txt || "(Empty)"]
      ]
    };
  }
});