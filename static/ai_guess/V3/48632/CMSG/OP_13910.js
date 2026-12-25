window.WPP_AI_GUESS.register("V3", "48632", "CMSG", "OP_13910", {
  opcode: "OP_13910",
  parse(bytes) {
    const { readU32 } = window.WPP_AI_GUESS.helpers;
    const firstU32 = bytes.length >= 4 ? readU32(bytes, 0) : 0;
    return {
      title: "CMSG_QUERY_GUILD_INFO [13910] (V3 / Build 48632)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Packet Length", `${bytes.length} bytes`],
        ["Header Uint32", `${firstU32} (0x${firstU32.toString(16).toUpperCase()})`]
      ]
    };
  }
});