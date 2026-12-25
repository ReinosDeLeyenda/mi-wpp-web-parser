window.WPP_AI_GUESS.register("V3", "49345", "SMSG", "OP_10725", {
  opcode: "OP_10725",
  parse(bytes) {
    if (bytes.length < 20) return null;
    const { readGuid128 } = window.WPP_AI_GUESS.helpers;
    const g1 = readGuid128(bytes, 0);
    const rawStr = new TextDecoder("utf-8", { fatal: false }).decode(bytes.slice(30));
    const words = rawStr.match(/[A-Za-z0-9' -]{3,}/g) || [];
    return {
      title: "SMSG_QUERY_GUILD_INFO_RESPONSE [10725 / 0x29E5] (V3 / Build 49345)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Guild GUID", g1 ? g1.formatted : "Unknown"],
        ["Guild Name & Ranks", words.join(" | ") || "(Parsed)"]
      ]
    };
  }
});