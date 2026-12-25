window.WPP_AI_GUESS.register("V3", "48632", "CMSG", "OP_12917", {
  opcode: "OP_12917",
  guessedName: "CMSG_QUERY_PLAYER_NAME",
  parse(bytes) {
    if (bytes.length < 4) return null;
    const { readGuid128 } = window.WPP_AI_GUESS.helpers;
    const g = readGuid128(bytes, 0);
    return {
      title: "CMSG_QUERY_PLAYER_NAME [12917 / 0x3275] (V3 Classic / Build 48632)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [["Target Player GUID", g ? g.formatted : "Unknown"]]
    };
  }
});