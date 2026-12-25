window.WPP_AI_GUESS.register("V3", "48632", "CMSG", "OP_14311", {
  opcode: "OP_14311",
  guessedName: "CMSG_CHAT_ADDON_MESSAGE",
  parse(bytes) {
    const { readU32 } = window.WPP_AI_GUESS.helpers;
    const txt = new TextDecoder("utf-8", { fatal: false }).decode(bytes.slice(6)).replace(/\0/g, "");
    return {
      title: "CMSG_CHAT_ADDON_MESSAGE [14311] (V3 / Build 48632)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Channel / Flags", `${readU32(bytes, 0)}`],
        ["Message", txt]
      ]
    };
  }
});
