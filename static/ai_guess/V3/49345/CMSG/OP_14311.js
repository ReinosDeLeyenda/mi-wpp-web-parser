window.WPP_AI_GUESS.register("V3", "49345", "CMSG", "OP_14311", {
  opcode: "OP_14311",
  parse(bytes) {
    if (bytes.length < 7) return null;
    const { readU32 } = window.WPP_AI_GUESS.helpers;
    const lang = readU32(bytes, 0);
    const msg = new TextDecoder("utf-8", { fatal: false }).decode(bytes.slice(6)).replace(/[^\x20-\x7E]/g, "").trim();
    return {
      title: "CMSG_CHAT_MESSAGE_PARTY [14311 / 0x37E7] (V3 / Build 49345)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Language ID", `${lang}`],
        ["Message", msg || "(Empty)"]
      ]
    };
  }
});