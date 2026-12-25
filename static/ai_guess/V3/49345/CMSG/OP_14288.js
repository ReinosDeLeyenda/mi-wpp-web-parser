window.WPP_AI_GUESS.register("V3", "49345", "CMSG", "OP_14288", {
  opcode: "OP_14288",
  parse(bytes) {
    if (bytes.length < 8) return null;
    const { readU32 } = window.WPP_AI_GUESS.helpers;
    const lang = readU32(bytes, 0);
    const rawStr = new TextDecoder("utf-8", { fatal: false }).decode(bytes.slice(7));
    const clean = rawStr.replace(/[^\x20-\x7E]/g, "").trim();
    return {
      title: "CMSG_CHAT_MESSAGE_WHISPER [14288 / 0x37D0] (V3 / Build 49345)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Language ID", `${lang}`],
        ["Recipient & Message", clean || "(Empty)"]
      ]
    };
  }
});