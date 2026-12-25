window.WPP_AI_GUESS.register("V3", "49345", "CMSG", "OP_13980", {
  opcode: "OP_13980",
  parse(bytes) {
    const { readU32 } = window.WPP_AI_GUESS.helpers;
    const v0 = bytes.length >= 4 ? readU32(bytes, 0) : 0;
    return {
      title: "CMSG_GUILD_BANK_QUERY_TAB [13980] (V3 / Build 49345)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Payload Size", `${bytes.length} bytes`],
        ["First Uint32 / Flag", `${v0} (0x${v0.toString(16).toUpperCase()})`]
      ]
    };
  }
});