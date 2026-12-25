window.WPP_AI_GUESS.register("V3", "48632", "CMSG", "OP_13963", {
  opcode: "OP_13963",
  guessedName: "CMSG_QUERY_GUILD_INFO",
  parse(bytes) {
    if (bytes.length < 4) return null;
    const { readGuid128 } = window.WPP_AI_GUESS.helpers;
    const g = readGuid128(bytes, 0);
    return {
      title: "CMSG_QUERY_GUILD_INFO [13963 / 0x368B] (V3 Classic / Build 48632)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [["Guild GUID", g ? g.formatted : "Unknown"]]
    };
  }
});